import assert from 'node:assert/strict';
import test from 'node:test';

import {
  fetchJson,
  HttpError,
  NetworkError,
  RequestTimeoutError,
} from '../fetch-json.js';

test('renvoie les données d’une réponse JSON réussie', async () => {
  const result = await fetchJson('https://api.example.test/products', {
    fetchImpl: async () => new Response(JSON.stringify([{ id: 1 }]), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }),
  });
  assert.deepEqual(result, [{ id: 1 }]);
});

test('transforme un statut 404 en HttpError', async () => {
  await assert.rejects(
    fetchJson('https://api.example.test/products/999', {
      fetchImpl: async () => new Response(JSON.stringify({ code: 'not_found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }),
    }),
    (error) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 404);
      assert.deepEqual(error.data, { code: 'not_found' });
      return true;
    },
  );
});

test('conserve le 503 et Retry-After malgré un JSON mal formé', async () => {
  await assert.rejects(
    fetchJson('/api/products', {
      fetchImpl: async () => new Response('{', {
        status: 503,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '4' },
      }),
    }),
    (error) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 503);
      assert.equal(error.retryAfter, '4');
      assert.equal(error.data, null);
      return true;
    },
  );
});

test('rejette un JSON mal formé sur une réponse réussie', async () => {
  await assert.rejects(
    fetchJson('/api/products', {
      fetchImpl: async () => new Response('{', {
        headers: { 'Content-Type': 'application/json' },
      }),
    }),
    SyntaxError,
  );
});

test('renvoie null pour une réponse 204', async () => {
  const result = await fetchJson('https://api.example.test/session', {
    fetchImpl: async () => new Response(null, { status: 204 }),
  });
  assert.equal(result, null);
});

test('refuse une réponse réussie qui n’est pas en JSON', async () => {
  await assert.rejects(
    fetchJson('https://api.example.test/products', {
      fetchImpl: async () => new Response('<html></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    }),
    /doit être au format JSON/,
  );
});

test('ajoute un signal de délai à chaque requête', async () => {
  let receivedSignal;
  await fetchJson('https://api.example.test/products', {
    fetchImpl: async (_url, options) => {
      receivedSignal = options.signal;
      return new Response(null, { status: 204 });
    },
  });
  assert.equal(receivedSignal instanceof AbortSignal, true);
});

test('distingue un dépassement de délai d’une panne réseau', async () => {
  await assert.rejects(
    fetchJson('https://api.example.test/products', {
      timeoutMs: 20,
      fetchImpl: async (_url, { signal }) => new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      }),
    }),
    (error) => error instanceof RequestTimeoutError
      && error.timeoutMs === 20
      && error.cause?.name === 'TimeoutError',
  );
});

test('conserve l’annulation volontaire fournie par l’appelant', async () => {
  const controller = new AbortController();
  const pendingRequest = fetchJson('https://api.example.test/products', {
    signal: controller.signal,
    fetchImpl: async (_url, { signal }) => new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(signal.reason);
        return;
      }
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }),
  });
  const cancellation = new DOMException('annulée', 'AbortError');
  controller.abort(cancellation);

  await assert.rejects(pendingRequest, (error) => error === cancellation);
});

test('refuse un délai invalide avant l’appel réseau', async () => {
  let fetchCalls = 0;

  await assert.rejects(
    fetchJson('https://api.example.test/products', {
      timeoutMs: 0,
      fetchImpl: async () => {
        fetchCalls += 1;
      },
    }),
    /compris entre 1 et 120000/,
  );
  assert.equal(fetchCalls, 0);
});

test('distingue une panne réseau d’une erreur de réponse', async () => {
  const cause = new TypeError('connexion indisponible');
  await assert.rejects(
    fetchJson('https://api.example.test/products', {
      fetchImpl: async () => {
        throw cause;
      },
    }),
    (error) => error instanceof NetworkError && error.cause === cause,
  );
});

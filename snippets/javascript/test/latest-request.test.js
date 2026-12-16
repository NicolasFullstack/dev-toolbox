import assert from 'node:assert/strict';
import test from 'node:test';

import { createLatestRequest } from '../latest-request.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

test('renvoie le résultat courant après validation', async () => {
  const latestRequest = createLatestRequest({
    request: async (query, { signal }) => {
      assert.equal(query, 'clavier');
      assert.equal(signal.aborted, false);
      return { items: [1], internal: true };
    },
    parseResponse: ({ items }) => ({ items }),
  });

  assert.deepEqual(await latestRequest.run('clavier'), { items: [1] });
});

test('annule la requête précédente', async () => {
  const requests = [deferred(), deferred()];
  const signals = [];
  let index = 0;
  const latestRequest = createLatestRequest({
    request: (_query, { signal }) => {
      signals.push(signal);
      return requests[index++].promise;
    },
  });

  const first = latestRequest.run('clavier');
  const second = latestRequest.run('souris');

  assert.equal(signals[0].aborted, true);
  assert.equal(signals[1].aborted, false);

  requests[0].resolve('ancien résultat');
  requests[1].resolve('résultat courant');

  assert.equal(await first, null);
  assert.equal(await second, 'résultat courant');
});

test('ignore une réponse tardive même si la tâche ne respecte pas le signal', async () => {
  const requests = [deferred(), deferred()];
  let index = 0;
  const latestRequest = createLatestRequest({
    request: () => requests[index++].promise,
  });

  const first = latestRequest.run('ancien');
  const second = latestRequest.run('actuel');
  requests[1].resolve('actuel');
  requests[0].resolve('ancien');

  assert.equal(await second, 'actuel');
  assert.equal(await first, null);
});

test('ne journalise pas l’échec d’une requête devenue obsolète', async () => {
  const requests = [deferred(), deferred()];
  const reportedErrors = [];
  let index = 0;
  const latestRequest = createLatestRequest({
    request: () => requests[index++].promise,
    reportError: (error) => reportedErrors.push(error),
  });

  const first = latestRequest.run('ancien');
  const second = latestRequest.run('actuel');
  requests[0].reject(new Error('panne ancienne'));
  requests[1].resolve('actuel');

  assert.equal(await first, null);
  assert.equal(await second, 'actuel');
  assert.deepEqual(reportedErrors, []);
});

test('journalise une réponse courante invalide sans exposer son détail', async () => {
  const reportedErrors = [];
  const latestRequest = createLatestRequest({
    request: async () => ({ items: 'invalide' }),
    parseResponse: () => {
      throw new TypeError('Contrat API invalide');
    },
    reportError: (error) => reportedErrors.push(error),
  });

  assert.equal(await latestRequest.run('clavier'), null);
  assert.match(reportedErrors[0].message, /Contrat API invalide/);
});

test('permet d’annuler la requête active lors du nettoyage', async () => {
  const pending = deferred();
  let receivedSignal;
  const latestRequest = createLatestRequest({
    request: (_input, { signal }) => {
      receivedSignal = signal;
      signal.addEventListener('abort', () => {
        pending.reject(new DOMException('annulée', 'AbortError'));
      }, { once: true });
      return pending.promise;
    },
  });

  const result = latestRequest.run('clavier');
  latestRequest.cancel();

  assert.equal(receivedSignal.aborted, true);
  assert.equal(await result, null);
});

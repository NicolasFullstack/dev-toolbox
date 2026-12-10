import assert from 'node:assert/strict';
import test from 'node:test';

import {
  loadOptionalWidgets,
  loadRequiredDashboard,
} from './promise-groups.js';

test('démarre les ressources obligatoires avant d’attendre leurs résultats', async () => {
  const started = [];
  let resolveSession;
  let resolveProducts;

  const pending = loadRequiredDashboard({
    loadSession: () => {
      started.push('session');
      return new Promise((resolve) => { resolveSession = resolve; });
    },
    loadProducts: () => {
      started.push('products');
      return new Promise((resolve) => { resolveProducts = resolve; });
    },
  });

  await Promise.resolve();
  assert.deepEqual(started, ['session', 'products']);
  resolveProducts([{ id: 1 }]);
  resolveSession({ status: 'authenticated' });

  assert.deepEqual(await pending, {
    session: { status: 'authenticated' },
    products: [{ id: 1 }],
  });
});

test('propage l’échec d’une ressource obligatoire', async () => {
  const failure = new Error('session indisponible');

  await assert.rejects(
    loadRequiredDashboard({
      loadSession: async () => { throw failure; },
      loadProducts: async () => [],
    }),
    (error) => error === failure,
  );
});

test('conserve les widgets réussis et neutralise les widgets en échec', async () => {
  const failure = new Error('recommandations indisponibles');
  const reported = [];

  const widgets = await loadOptionalWidgets([
    async () => ['recherche récente'],
    () => { throw failure; },
    async () => ({ unread: 2 }),
  ], {
    reportError: (error) => reported.push(error),
  });

  assert.deepEqual(widgets, [['recherche récente'], null, { unread: 2 }]);
  assert.deepEqual(reported, [failure]);
});

test('accepte une liste vide de widgets', async () => {
  assert.deepEqual(
    await loadOptionalWidgets([], { reportError: () => {} }),
    [],
  );
});

test('refuse les dépendances invalides avant tout chargement', async () => {
  await assert.rejects(
    loadRequiredDashboard({ loadSession: null, loadProducts: async () => [] }),
    /loadSession doit être une fonction/,
  );
  await assert.rejects(
    loadOptionalWidgets([null], { reportError: () => {} }),
    /tableau de fonctions/,
  );
  await assert.rejects(
    loadOptionalWidgets([], {}),
    /reportError doit être une fonction/,
  );
});

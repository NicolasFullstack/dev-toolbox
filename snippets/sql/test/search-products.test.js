import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';

import { searchProducts, searchProductsPage } from '../search-products.js';

function createDatabase() {
  const database = new DatabaseSync(':memory:');
  database.exec(readFileSync(new URL('../products-schema.sql', import.meta.url), 'utf8'));
  database.exec(`
    INSERT INTO users VALUES (1, 'ada@example.test', 'Ada');
    INSERT INTO categories VALUES (1, 'Claviers'), (2, 'Souris');
    INSERT INTO products (id, owner_id, category_id, name, price_cents, active, created_at) VALUES
      (1, 1, 1, 'Clavier compact', 5900, 1, '2026-01-01'),
      (2, 1, 1, 'Clavier 100% mécanique', 12900, 1, '2026-01-03'),
      (3, 1, 2, 'Souris ergonomique', 7900, 1, '2026-01-02'),
      (4, 1, 2, 'Souris masquée', 3900, 0, '2026-01-04');
  `);
  return database;
}

function addPaginationFixtures(database) {
  database.exec(`
    INSERT INTO products (id, owner_id, category_id, name, price_cents, active, created_at) VALUES
      (5, 1, 1, 'Adaptateur', 5900, 1, '2026-01-04'),
      (6, 1, 2, 'Casque', 7900, 1, '2026-01-02');
  `);
}

function collectIds(database, sort) {
  const ids = [];
  let cursor = null;

  do {
    const page = searchProductsPage(database, { sort, limit: 2, cursor });
    ids.push(...page.items.map(({ id }) => id));
    cursor = page.nextCursor;
  } while (cursor !== null);

  return ids;
}

test('combine recherche, catégorie, prix et tri autorisé', () => {
  const database = createDatabase();
  const products = searchProducts(database, {
    query: 'clavier', categoryId: 1, minPriceCents: 5000,
    maxPriceCents: 15000, sort: 'priceDesc',
  });

  assert.deepEqual(products.map(({ id }) => id), [2, 1]);
  assert.equal(products[0].category_name, 'Claviers');
  database.close();
});

test('traite les jokers LIKE comme du texte utilisateur', () => {
  const database = createDatabase();

  assert.deepEqual(searchProducts(database, { query: '100%' }).map(({ id }) => id), [2]);
  assert.deepEqual(searchProducts(database, { query: '%' }).map(({ id }) => id), [2]);
  assert.deepEqual(searchProducts(database, { query: '_' }), []);
  database.close();
});

test('exclut systématiquement les produits inactifs', () => {
  const database = createDatabase();

  assert.deepEqual(
    searchProducts(database, { query: 'souris', sort: 'name' }).map(({ id }) => id),
    [3],
  );
  database.close();
});

test('parcourt sans doublon chacun des tris autorisés', () => {
  const database = createDatabase();
  addPaginationFixtures(database);

  assert.deepEqual(collectIds(database, 'recent'), [5, 2, 6, 3, 1]);
  assert.deepEqual(collectIds(database, 'name'), [5, 6, 2, 1, 3]);
  assert.deepEqual(collectIds(database, 'priceAsc'), [1, 5, 3, 6, 2]);
  assert.deepEqual(collectIds(database, 'priceDesc'), [2, 3, 6, 1, 5]);
  database.close();
});

test('conserve les filtres pendant la pagination', () => {
  const database = createDatabase();
  const firstPage = searchProductsPage(database, {
    query: 'clavier',
    categoryId: 1,
    sort: 'priceAsc',
    limit: 1,
  });
  const secondPage = searchProductsPage(database, {
    query: 'clavier',
    categoryId: 1,
    sort: 'priceAsc',
    limit: 1,
    cursor: firstPage.nextCursor,
  });

  assert.deepEqual(firstPage.items.map(({ id }) => id), [1]);
  assert.deepEqual(secondPage.items.map(({ id }) => id), [2]);
  assert.equal(secondPage.nextCursor, null);
  database.close();
});

test('ne décale pas la suite si un produit plus récent est ajouté', () => {
  const database = createDatabase();
  const firstPage = searchProductsPage(database, { sort: 'recent', limit: 2 });

  database.exec(`
    INSERT INTO products (id, owner_id, category_id, name, price_cents, active, created_at)
    VALUES (5, 1, 1, 'Nouveau', 4900, 1, '2026-01-05');
  `);
  const secondPage = searchProductsPage(database, {
    sort: 'recent',
    limit: 2,
    cursor: firstPage.nextCursor,
  });

  assert.deepEqual(firstPage.items.map(({ id }) => id), [2, 3]);
  assert.deepEqual(secondPage.items.map(({ id }) => id), [1]);
  database.close();
});

test('un prix modifié peut faire réapparaître ou sauter un produit', (t) => {
  const database = createDatabase();
  t.after(() => database.close());
  const first = searchProductsPage(database, { sort: 'priceAsc', limit: 1 });
  assert.deepEqual(first.items.map(({ id }) => id), [1]);
  assert.deepEqual(first.nextCursor, { sort: 'priceAsc', value: 5900, id: 1 });

  database.exec(`
    UPDATE products SET price_cents = 10000 WHERE id = 1;
    UPDATE products SET price_cents = 4900 WHERE id = 3;
  `);
  const next = searchProductsPage(database, {
    sort: 'priceAsc', limit: 2, cursor: first.nextCursor,
  });

  assert.deepEqual(next.items.map(({ id }) => id), [1, 2]);
  assert.equal(next.nextCursor, null);
});

test('refuse un curseur incompatible avec le tri', () => {
  const database = createDatabase();

  assert.throws(
    () => searchProductsPage(database, {
      sort: 'name',
      cursor: { sort: 'recent', value: '2026-01-01', id: 1 },
    }),
    /curseur de recherche est invalide/,
  );
  assert.throws(
    () => searchProductsPage(database, {
      sort: 'priceAsc',
      cursor: { sort: 'priceAsc', value: -1, id: 1 },
    }),
    /curseur de recherche est invalide/,
  );
  database.close();
});

test('refuse un tri injecté avant de préparer la requête', () => {
  let prepareCalls = 0;
  const database = { prepare() { prepareCalls += 1; } };

  assert.throws(
    () => searchProducts(database, { sort: 'price_cents; DROP TABLE products' }),
    /tri demandé n’est pas autorisé/,
  );
  assert.equal(prepareCalls, 0);
});

test('valide les bornes numériques et la limite', () => {
  const database = createDatabase();

  for (const filters of [
    { categoryId: 0 }, { minPriceCents: -1 },
    { minPriceCents: 500, maxPriceCents: 100 }, { limit: 101 },
  ]) {
    assert.throws(() => searchProducts(database, filters));
  }
  database.close();
});

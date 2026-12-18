const SORTS = Object.freeze({
  recent: {
    orderBy: 'p.created_at DESC, p.id DESC',
    cursorColumn: 'created_at',
    cursorCondition: `(
      p.created_at < :cursorValue
      OR (p.created_at = :cursorValue AND p.id < :cursorId)
    )`,
    validateValue(value) {
      return typeof value === 'string'
        && value.length > 0
        && value.length <= 64
        && !/[\u0000-\u001f\u007f]/u.test(value);
    },
  },
  name: {
    orderBy: 'p.name COLLATE NOCASE ASC, p.id ASC',
    cursorColumn: 'name',
    cursorCondition: `(
      p.name COLLATE NOCASE > :cursorValue
      OR (p.name COLLATE NOCASE = :cursorValue AND p.id > :cursorId)
    )`,
    validateValue(value) {
      return typeof value === 'string'
        && value.length >= 2
        && value.length <= 120
        && value.trim() === value;
    },
  },
  priceAsc: {
    orderBy: 'p.price_cents ASC, p.id ASC',
    cursorColumn: 'price_cents',
    cursorCondition: `(
      p.price_cents > :cursorValue
      OR (p.price_cents = :cursorValue AND p.id > :cursorId)
    )`,
    validateValue: isValidPrice,
  },
  priceDesc: {
    orderBy: 'p.price_cents DESC, p.id ASC',
    cursorColumn: 'price_cents',
    cursorCondition: `(
      p.price_cents < :cursorValue
      OR (p.price_cents = :cursorValue AND p.id > :cursorId)
    )`,
    validateValue: isValidPrice,
  },
});

function isValidPrice(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function optionalPositiveId(value, label) {
  if (value === undefined) return null;
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new TypeError(`${label} doit être un entier strictement positif.`);
  }
  return value;
}

function optionalPrice(value, label) {
  if (value === undefined) return null;
  if (!isValidPrice(value)) {
    throw new TypeError(`${label} doit être un entier positif ou nul.`);
  }
  return value;
}

function parseCursor(cursor, sort, sortConfig) {
  if (cursor === undefined || cursor === null) return null;
  if (
    typeof cursor !== 'object'
    || Array.isArray(cursor)
    || cursor.sort !== sort
    || !Number.isSafeInteger(cursor.id)
    || cursor.id <= 0
    || !sortConfig.validateValue(cursor.value)
  ) {
    throw new TypeError('Le curseur de recherche est invalide pour le tri demandé.');
  }

  return { value: cursor.value, id: cursor.id };
}

function escapeLike(value) {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

function normalizeSearch(filters) {
  if (filters === null || typeof filters !== 'object' || Array.isArray(filters)) {
    throw new TypeError('Les filtres doivent être un objet.');
  }

  const query = filters.query === undefined ? '' : filters.query;
  if (typeof query !== 'string' || query.trim().length > 80) {
    throw new TypeError('La recherche doit être un texte de 80 caractères maximum.');
  }
  const categoryId = optionalPositiveId(filters.categoryId, 'categoryId');
  const minPriceCents = optionalPrice(filters.minPriceCents, 'minPriceCents');
  const maxPriceCents = optionalPrice(filters.maxPriceCents, 'maxPriceCents');
  if (minPriceCents !== null && maxPriceCents !== null && minPriceCents > maxPriceCents) {
    throw new RangeError('Le prix minimum ne peut pas dépasser le prix maximum.');
  }
  const sort = filters.sort ?? 'recent';
  if (!Object.hasOwn(SORTS, sort)) {
    throw new TypeError('Le tri demandé n’est pas autorisé.');
  }
  const limit = filters.limit ?? 20;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError('limit doit être un entier compris entre 1 et 100.');
  }

  const sortConfig = SORTS[sort];
  return {
    query: query.trim(),
    categoryId,
    minPriceCents,
    maxPriceCents,
    sort,
    sortConfig,
    limit,
    cursor: parseCursor(filters.cursor, sort, sortConfig),
  };
}

export function searchProductsPage(database, filters = {}) {
  if (!database || typeof database.prepare !== 'function') {
    throw new TypeError('Une connexion SQLite valide est nécessaire.');
  }

  const search = normalizeSearch(filters);
  const conditions = ['p.active = 1'];
  const parameters = {};

  if (search.query !== '') {
    conditions.push("p.name LIKE :query ESCAPE '\\' COLLATE NOCASE");
    parameters.query = `%${escapeLike(search.query)}%`;
  }
  if (search.categoryId !== null) {
    conditions.push('p.category_id = :categoryId');
    parameters.categoryId = search.categoryId;
  }
  if (search.minPriceCents !== null) {
    conditions.push('p.price_cents >= :minPriceCents');
    parameters.minPriceCents = search.minPriceCents;
  }
  if (search.maxPriceCents !== null) {
    conditions.push('p.price_cents <= :maxPriceCents');
    parameters.maxPriceCents = search.maxPriceCents;
  }
  if (search.cursor !== null) {
    conditions.push(search.sortConfig.cursorCondition);
    parameters.cursorValue = search.cursor.value;
    parameters.cursorId = search.cursor.id;
  }

  const rows = database.prepare(`
    SELECT p.id, p.name, p.price_cents, p.created_at,
      c.name AS category_name
    FROM products AS p
    JOIN categories AS c ON c.id = p.category_id
    WHERE ${conditions.join('\n      AND ')}
    ORDER BY ${search.sortConfig.orderBy}
    LIMIT :limitPlusOne
  `).all({ ...parameters, limitPlusOne: search.limit + 1 });

  const hasMore = rows.length > search.limit;
  const pageRows = rows.slice(0, search.limit);
  const lastRow = pageRows.at(-1);
  const items = pageRows.map(({ created_at: _createdAt, ...row }) => ({ ...row }));

  return {
    items,
    nextCursor: hasMore
      ? {
          sort: search.sort,
          value: lastRow[search.sortConfig.cursorColumn],
          id: lastRow.id,
        }
      : null,
  };
}

export function searchProducts(database, filters = {}) {
  return searchProductsPage(database, filters).items;
}

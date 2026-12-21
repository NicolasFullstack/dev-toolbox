export class ApiDataError extends TypeError {
  constructor(message, { index = null } = {}) {
    super(message);
    this.name = 'ApiDataError';
    this.index = index;
  }
}

function invalidProduct(index, detail) {
  const location = index === null ? '' : ' ' + index;
  return new ApiDataError('Produit' + location + ' invalide : ' + detail, { index });
}

function parseProduct(value, index) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidProduct(index, 'un objet est attendu.');
  }

  if (!Number.isSafeInteger(value.id) || value.id <= 0) {
    throw invalidProduct(index, 'id doit être un entier strictement positif.');
  }

  if (typeof value.name !== 'string') {
    throw invalidProduct(index, 'name doit être une chaîne de caractères.');
  }

  const name = value.name.trim();

  if (name.length < 2 || name.length > 120) {
    throw invalidProduct(index, 'name doit contenir entre 2 et 120 caractères.');
  }

  if (!Number.isSafeInteger(value.priceCents) || value.priceCents < 0) {
    throw invalidProduct(index, 'priceCents doit être un entier positif ou nul.');
  }

  if (typeof value.active !== 'boolean') {
    throw invalidProduct(index, 'active doit être un booléen.');
  }

  return {
    id: value.id,
    name,
    priceCents: value.priceCents,
    active: value.active,
  };
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function parseCursor(value) {
  if (value === null) return null;
  if (
    typeof value !== 'string'
    || value.length === 0
    || value.length > 2048
    || value.trim() !== value
    || /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    throw new ApiDataError('Le curseur de pagination est invalide.');
  }

  return value;
}

function assertUniqueProductIds(products) {
  const ids = new Set();

  products.forEach((product, index) => {
    if (ids.has(product.id)) {
      throw new ApiDataError('La page contient un identifiant de produit dupliqué.', { index });
    }
    ids.add(product.id);
  });
}

export function parseProductList(value) {
  if (!Array.isArray(value)) {
    throw new ApiDataError('La réponse doit être un tableau de produits.');
  }

  return value.map(parseProduct);
}

export function parseProductResponse(value) {
  return parseProduct(value, null);
}

export function parseProductPage(value) {
  if (!isPlainObject(value)) {
    throw new ApiDataError('La page de produits doit être un objet.');
  }

  const items = parseProductList(value.items);
  assertUniqueProductIds(items);

  return {
    items,
    nextCursor: parseCursor(value.nextCursor),
  };
}

export function appendProductPage(currentValue, pageValue) {
  const currentItems = parseProductList(currentValue);
  assertUniqueProductIds(currentItems);
  const page = parseProductPage(pageValue);
  const knownIds = new Set(currentItems.map(({ id }) => id));
  const items = [...currentItems];

  for (const product of page.items) {
    if (!knownIds.has(product.id)) {
      knownIds.add(product.id);
      items.push(product);
    }
  }

  return { items, nextCursor: page.nextCursor };
}

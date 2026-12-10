function assertFunction(value, name) {
  if (typeof value !== 'function') {
    throw new TypeError(`${name} doit être une fonction.`);
  }
}

export async function loadRequiredDashboard({ loadSession, loadProducts }) {
  assertFunction(loadSession, 'loadSession');
  assertFunction(loadProducts, 'loadProducts');

  const [session, products] = await Promise.all([
    Promise.resolve().then(loadSession),
    Promise.resolve().then(loadProducts),
  ]);

  return { session, products };
}

export async function loadOptionalWidgets(loaders, { reportError } = {}) {
  if (!Array.isArray(loaders) || loaders.some((loader) => typeof loader !== 'function')) {
    throw new TypeError('loaders doit être un tableau de fonctions.');
  }
  assertFunction(reportError, 'reportError');

  const results = await Promise.allSettled(
    loaders.map((loader) => Promise.resolve().then(loader)),
  );

  return results.map((result) => {
    if (result.status === 'fulfilled') {
      return result.value;
    }

    reportError(result.reason);
    return null;
  });
}

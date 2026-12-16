function isAbortError(error) {
  return error instanceof Error && error.name === 'AbortError';
}

export function createLatestRequest({
  request,
  parseResponse = (value) => value,
  createAbortController = () => new AbortController(),
  reportError = () => {},
}) {
  if (
    typeof request !== 'function'
    || typeof parseResponse !== 'function'
    || typeof createAbortController !== 'function'
    || typeof reportError !== 'function'
  ) {
    throw new TypeError('Les dépendances de la requête doivent être des fonctions.');
  }

  let activeController = null;

  return {
    async run(input) {
      activeController?.abort();
      const controller = createAbortController();
      activeController = controller;

      try {
        const response = await request(input, { signal: controller.signal });

        if (activeController !== controller) return null;
        return parseResponse(response);
      } catch (error) {
        if (activeController !== controller || isAbortError(error)) return null;
        reportError(error);
        return null;
      } finally {
        if (activeController === controller) activeController = null;
      }
    },

    cancel() {
      activeController?.abort();
      activeController = null;
    },
  };
}

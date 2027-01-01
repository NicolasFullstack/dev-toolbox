export class HttpError extends Error {
  constructor(status, data = null, { retryAfter = null } = {}) {
    super(`La requête a échoué avec le statut ${status}.`);
    this.name = 'HttpError';
    this.status = status;
    this.data = data;
    this.retryAfter = retryAfter;
  }
}

export class NetworkError extends Error {
  constructor(cause) {
    super('La requête réseau a échoué.', { cause });
    this.name = 'NetworkError';
  }
}

export class RequestTimeoutError extends Error {
  constructor(timeoutMs, cause) {
    super('La requête a dépassé le délai autorisé.', { cause });
    this.name = 'RequestTimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

function normalizeTimeout(timeoutMs) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120_000) {
    throw new TypeError('timeoutMs doit être un entier compris entre 1 et 120000.');
  }

  return timeoutMs;
}

function createRequestSignal(signal, timeoutMs) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return signal === undefined
    ? timeoutSignal
    : AbortSignal.any([signal, timeoutSignal]);
}

export async function fetchJson(
  url,
  {
    fetchImpl = globalThis.fetch,
    signal,
    timeoutMs = 10_000,
  } = {},
) {
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('Une implémentation de fetch est nécessaire.');
  }

  const normalizedTimeoutMs = normalizeTimeout(timeoutMs);
  const requestSignal = createRequestSignal(signal, normalizedTimeoutMs);
  let response;

  try {
    response = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: requestSignal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }

    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new RequestTimeoutError(normalizedTimeoutMs, error);
    }

    throw new NetworkError(error);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const mediaType = contentType.split(';', 1)[0].trim().toLowerCase();
  const isJson = mediaType === 'application/json' || mediaType.endsWith('+json');
  if (!response.ok) {
    let data = null;
    if (isJson) {
      try {
        data = await response.json();
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        // Un JSON mal formé ne masque pas le statut HTTP.
      }
    }

    throw new HttpError(response.status, data, {
      retryAfter: response.headers.get('retry-after'),
    });
  }

  if (!isJson) {
    throw new TypeError('La réponse attendue doit être au format JSON.');
  }

  return response.json();
}

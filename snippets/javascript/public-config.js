const MODES = new Set(['development', 'test', 'production']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function parseMode(value) {
  if (typeof value !== 'string' || !MODES.has(value)) {
    throw new TypeError('MODE doit valoir development, test ou production.');
  }
  return value;
}

function parseApiUrl(value, mode) {
  if (typeof value !== 'string' || value.length === 0 || value.trim() !== value) {
    throw new TypeError('VITE_API_BASE_URL doit être une URL non vide.');
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError('VITE_API_BASE_URL doit être une URL absolue valide.');
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new TypeError('Seuls HTTP et HTTPS sont autorisés.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new TypeError('L’URL de l’API ne doit contenir ni identifiant, ni paramètre, ni fragment.');
  }
  if (mode === 'production' && url.protocol !== 'https:') {
    throw new TypeError('HTTPS est obligatoire en production.');
  }
  if (mode !== 'production' && url.protocol === 'http:' && !LOCAL_HOSTS.has(url.hostname)) {
    throw new TypeError('HTTP est réservé à une API locale hors production.');
  }

  url.pathname = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  return url.href;
}

export function readPublicConfig(environment) {
  if (environment === null || typeof environment !== 'object' || Array.isArray(environment)) {
    throw new TypeError('Les variables d’environnement doivent former un objet.');
  }

  const mode = parseMode(environment.MODE);
  return Object.freeze({
    mode,
    apiBaseUrl: parseApiUrl(environment.VITE_API_BASE_URL, mode),
  });
}

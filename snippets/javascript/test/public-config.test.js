import assert from 'node:assert/strict';
import test from 'node:test';

import { readPublicConfig } from '../public-config.js';

test('normalise l’URL d’une API locale', () => {
  assert.deepEqual(readPublicConfig({
    MODE: 'development',
    VITE_API_BASE_URL: 'http://localhost:8080/api',
  }), {
    mode: 'development',
    apiBaseUrl: 'http://localhost:8080/api/',
  });
});

test('accepte uniquement HTTPS en production', () => {
  assert.throws(() => readPublicConfig({
    MODE: 'production',
    VITE_API_BASE_URL: 'http://api.example.test/',
  }), /HTTPS est obligatoire/);

  assert.equal(readPublicConfig({
    MODE: 'production',
    VITE_API_BASE_URL: 'https://api.example.test/',
  }).apiBaseUrl, 'https://api.example.test/');
});

test('réserve HTTP aux hôtes locaux hors production', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.doesNotThrow(() => readPublicConfig({
      MODE: 'test',
      VITE_API_BASE_URL: `http://${host}/api`,
    }));
  }

  assert.throws(() => readPublicConfig({
    MODE: 'development',
    VITE_API_BASE_URL: 'http://api.example.test/',
  }), /API locale/);
});

test('refuse les données sensibles placées dans l’URL', () => {
  for (const apiBaseUrl of [
    'https://user:pass@api.example.test/',
    'https://api.example.test/?token=secret',
    'https://api.example.test/#secret',
  ]) {
    assert.throws(() => readPublicConfig({
      MODE: 'production',
      VITE_API_BASE_URL: apiBaseUrl,
    }));
  }
});

test('ne restitue que les valeurs publiques attendues', () => {
  const config = readPublicConfig({
    MODE: 'production',
    VITE_API_BASE_URL: 'https://api.example.test/',
    VITE_FAUX_SECRET: 'visible-dans-le-bundle',
    DATABASE_PASSWORD: 'secret-serveur',
  });

  assert.deepEqual(Object.keys(config), ['mode', 'apiBaseUrl']);
  assert.equal(JSON.stringify(config).includes('secret'), false);
  assert.equal(Object.isFrozen(config), true);
});

test('refuse une configuration ou un mode inconnus', () => {
  assert.throws(() => readPublicConfig(null), /doivent former un objet/);
  assert.throws(() => readPublicConfig({
    MODE: 'staging',
    VITE_API_BASE_URL: 'https://api.example.test/',
  }), /MODE doit valoir/);
});

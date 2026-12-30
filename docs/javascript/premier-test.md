# Écrire un premier test JavaScript

Un test décrit un comportement attendu. Ici, on vérifie que le tri d’un
catalogue garde seulement les produits actifs et laisse le tableau d’origine
intact. La fonction testée est un [export nommé](modules-es.md) : aucun
navigateur ni serveur n’est nécessaire.

Crée `snippets/javascript/test/premier-test.test.js` avec ce contenu :

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { getActiveProductsByPrice } from '../products.js';

test('renvoie les produits actifs du moins cher au plus cher', () => {
  const catalog = [
    { id: 1, name: 'Clavier', price: 90, active: true },
    { id: 2, name: 'Souris', price: 5, active: false },
    { id: 3, name: 'Câble', price: 10, active: true },
  ];
  const before = structuredClone(catalog);

  const result = getActiveProductsByPrice(catalog);

  assert.deepEqual(result.map(({ id }) => id), [3, 1]);
  assert.deepEqual(catalog, before);
});
```

Depuis `snippets/javascript`, lance
`node --test test/premier-test.test.js`. Pour retrouver les tests déjà
présents, lance `node --test test/products.test.js`.

## Lire et enrichir le test

1. **Préparer** une entrée dont on connaît déjà le résultat. La souris coûte
   moins cher que le câble, mais doit être exclue car elle est inactive.
2. **Exécuter** la fonction une seule fois.
3. **Vérifier** le résultat observable. `deepEqual` compare les valeurs et
   l’ordre des éléments ; le second contrôle vérifie que l’entrée n’a pas changé.

Exercice : ajoute deux cas. Un catalogue vide doit donner `[]`. Un produit
actif à prix zéro doit apparaître dans le résultat. Écris les attentes
avant de lancer le test, sans les calculer avec la fonction testée.

Pour les erreurs attendues, regarde l’exemple `assert.throws` dans
[la suite du catalogue](../../snippets/javascript/test/products.test.js).

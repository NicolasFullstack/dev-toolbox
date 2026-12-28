# Distinguer une valeur absente, zéro et une chaîne vide

Un champ de formulaire fournit du texte, alors qu’une API JSON peut fournir
directement un nombre, un booléen ou `null`. Avant un calcul, il faut décider
quel type et quelles valeurs le code accepte, puis convertir explicitement.

## Lire les valeurs sans conversion implicite

```js
import assert from 'node:assert/strict';

assert.equal('2' + 1, '21');
assert.equal(Number('2') + 1, 3);
assert.equal(Number(''), 0);
assert.equal(Boolean('false'), true);

assert.equal(0 || 10, 10);
assert.equal(0 ?? 10, 0);
assert.equal('' ?? 'défaut', '');
assert.equal(false ?? true, false);
assert.equal(null ?? 10, 10);
assert.equal(undefined ?? 10, 10);
assert.equal('0' === 0, false);
```

`||` utilise son opérande droit si celui de gauche est *falsy*, notamment pour
`0`, `false` ou `''`. `??` le fait seulement pour `null` et `undefined`.
Aucun des deux n’est un validateur : `??` conserve par exemple `NaN`. Et une
chaîne non vide comme `'false'` est vraie en contexte booléen. Si une API
annonce un booléen, vérifie son type au lieu d’appeler `Boolean()` dessus.

## Appliquer une règle de formulaire

Pour une quantité, choisissons une règle simple : un champ absent est une
erreur, et seul un entier décimal de 0 à 99 est accepté. Une valeur vide
n’est donc pas du stock à zéro. On vérifie la forme avant d’appeler `Number`.

```js
function parseQuantity(value) {
  if (typeof value !== 'string') return null;

  const digits = value.trim();
  if (!/^[0-9]{1,2}$/.test(digits)) return null;

  return Number(digits);
}

assert.equal(parseQuantity('0'), 0);
assert.equal(parseQuantity(' 7 '), 7);
assert.equal(parseQuantity('99'), 99);

for (const invalid of [null, undefined, '', ' ', '100', '1e1', '-1', '2.5', false]) {
  assert.equal(parseQuantity(invalid), null);
}
```

Copie les deux blocs, dans l’ordre, dans un même fichier `quantite.mjs` et
exécute `node quantite.mjs`. L’absence de sortie signifie que les assertions
passent. Exercice : ajoute `'0x10'` aux entrées refusées. Ce texte ne respecte
pas la règle, même si `Number('0x10')` renvoie 16.

Avec `FormData.get('quantity')`, le validateur reçoit `null` si le champ est
absent et `''` si sa valeur est vide. Pour afficher une erreur, compare le
résultat à `null` avec `===` : `if (!quantity)` rejetterait aussi zéro.

Ce contrôle améliore le retour du [formulaire](dom-evenements-formulaires.md).
Le serveur doit toujours appliquer ses propres règles avant d’enregistrer la
quantité.

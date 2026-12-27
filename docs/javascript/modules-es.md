# Séparer son code avec les modules ES

Un module permet de réutiliser une fonction sans la rendre globale.
Dans [`products.js`](../../snippets/javascript/products.js), les mots-clés
`export function` déclarent des exports nommés. Le fichier appelant choisit
les fonctions qu’il importe ; il n’a pas besoin de connaître leur implémentation.

## Importer et renommer

Crée un fichier `demo-modules.js` à côté de `products.js`, dans
`snippets/javascript`. Depuis ce dossier, exécute `node demo-modules.js` :
le `package.json` du dossier déclare déjà `"type": "module"`.

```js
import { getActiveProductsByPrice, getTotalPrice as total } from './products.js';

const products = [
  { id: 1, name: 'Clavier', price: 90, active: true },
  { id: 2, name: 'Souris', price: 35, active: false },
  { id: 3, name: 'Câble', price: 10, active: true },
];

const active = getActiveProductsByPrice(products);
console.log(active.map(({ name }) => name).join(', ')); // Câble, Clavier
console.log(total(active)); // 100
```

- Les accolades sélectionnent des exports nommés. `as total` change uniquement
  le nom utilisé dans le fichier appelant.
- `./products.js` est un chemin relatif au fichier qui importe, pas au dossier
  depuis lequel tu lances la commande. Conserve l’extension `.js`.
- Un export par défaut, déclaré avec `export default`, s’importe sans accolades.
  Ici, aucun export par défaut n’existe : garde l’import nommé.

## Passer au navigateur

Dans une page HTML placée à côté de la démo, charge le point d’entrée avec
`<script type="module" src="./demo-modules.js"></script>`. Sers le dossier via
HTTP en local plutôt que d’ouvrir directement le fichier HTML avec `file://`.
Les résultats s’affichent dans la console du navigateur.

Garde les calculs dans le module métier et réserve les appels à `console.log`
ou la manipulation du DOM au point d’entrée. Ainsi, les
[tests existants](../../snippets/javascript/test/products.test.js) peuvent
importer les mêmes fonctions sans page HTML.

Exercice : change l’alias `total` en `prixTotal` aux deux endroits. Le résultat
doit rester identique, sans modifier `products.js`.

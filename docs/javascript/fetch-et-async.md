# `fetch`, promesses et `async`/`await`

Une promesse représente un résultat qui sera disponible plus tard. Une fonction déclarée avec `async` renvoie toujours une promesse et `await` permet d'attendre son résultat sans enchaîner plusieurs appels à `.then()`.

```js
async function loadProducts() {
  const response = await fetch('/api/products');
  const products = await response.json();
  return products;
}
```

## Le piège principal de `fetch`

`fetch` rejette sa promesse lorsqu'il ne peut pas obtenir de réponse, par exemple après une coupure réseau. En revanche, une réponse HTTP `404` ou `500` résout normalement la promesse.

Il faut donc contrôler `response.ok` :

```js
const response = await fetch('/api/products');

if (!response.ok) {
  throw new Error(`Erreur HTTP ${response.status}`);
}
```

### Le statut et le corps sont deux choses différentes

Une passerelle peut répondre `503` avec un corps HTML ou avec du JSON mal
formé. L’exemple conserve le statut et l’éventuel en-tête `Retry-After`
dans `HttpError`. Le corps est facultatif : si son format n’est pas JSON ou
si sa syntaxe est invalide, `error.data` vaut `null`. Une annulation pendant
la lecture du corps n’est pas traitée comme une simple erreur de syntaxe.

À l’inverse, un `200` ne suffit pas : si le corps annoncé en JSON est mal
formé, la lecture échoue. Le `204`, prévu sans corps, renvoie `null`.

## Borner l'attente et conserver l'annulation

`fetch` n'impose pas lui-même un délai maximal. `AbortSignal.timeout` permet de
borner l'attente et `AbortSignal.any` de le combiner avec le signal d'un
composant ou d'une action utilisateur :

```js
const signal = AbortSignal.any([
  componentController.signal,
  AbortSignal.timeout(10_000),
]);

const response = await fetch('/api/products', { signal });
```

`AbortSignal.any` est disponible dans Node.js à partir de la version 20.3.
Le paquet d'exemples déclare donc explicitement cette version minimale.

Une annulation volontaire produit une erreur `AbortError`. Le signal de délai
produit une erreur `TimeoutError`. Les distinguer d'une panne réseau permet de
ne pas afficher une fausse erreur lorsqu'un composant est démonté, tout en
proposant une nouvelle tentative si le serveur répond trop lentement.

Le délai doit rester borné et adapté à l'opération. Il ne faut pas relancer
automatiquement une écriture : répéter un `POST` sans contrat d'idempotence peut
créer une opération en double.

## Gérer l'erreur au bon niveau

La fonction qui dialogue avec l'API détecte et décrit l'erreur. Le composant ou le gestionnaire d'événement décide ensuite de ce qui doit être affiché.

```js
try {
  const products = await fetchJson('/api/products');
  renderProducts(products);
} catch (error) {
  showError('Impossible de charger les produits.');
  console.error(error);
}
```

Ne pas afficher directement au visiteur un message technique reçu du serveur : il peut révéler des détails internes. Une validation effectuée dans le navigateur améliore l'expérience, mais l'API doit toujours valider elle-même les données.

## À retenir

- `await` suspend seulement la fonction `async` courante, pas toute l'application ;
- vérifier `response.ok` avant de considérer la requête comme réussie ;
- prévoir les réponses sans contenu, notamment le statut `204` ;
- borner l'attente et distinguer délai, annulation et panne réseau ;
- distinguer l'erreur destinée aux journaux du message compréhensible affiché à l'utilisateur ;
- utiliser `try`/`catch` là où une réaction utile est possible ;
- ne jamais placer de secret dans le code JavaScript envoyé au navigateur.

L'exemple [`fetch-json.js`](../../snippets/javascript/fetch-json.js) applique ces règles et accepte une fonction `fetch` injectée afin d'être testé sans réseau.

# Annuler les requêtes obsolètes

Une recherche déclenchée à chaque changement de filtre peut créer une course : la requête
pour « clavier » part, celle pour « souris » part ensuite, mais la première répond en dernier.
Sans protection, cet ancien résultat remplace le plus récent dans l’interface.

## Deux protections complémentaires

`AbortController` permet d’interrompre le travail devenu inutile :

```js
let controller;

async function searchProducts(query) {
  controller?.abort();
  controller = new AbortController();

  return fetch(`/api/products?query=${encodeURIComponent(query)}`, {
    signal: controller.signal,
  });
}
```

L’annulation réduit le travail du navigateur et du serveur, mais elle ne suffit pas toujours.
Une couche intermédiaire peut ignorer le signal ou la réponse peut déjà être disponible. Il
faut donc aussi vérifier que le résultat appartient encore à la requête courante avant de
modifier l’état affiché.

L’exemple [`latest-request.js`](../../snippets/javascript/latest-request.js) applique les deux
règles. Il annule la requête précédente et compare son contrôleur à celui qui est encore actif :

```js
import { createLatestRequest } from '../../snippets/javascript/latest-request.js';

const productSearch = createLatestRequest({
  request: (query, { signal }) => fetchJson(
    `/api/products?query=${encodeURIComponent(query)}`,
    { signal },
  ),
  parseResponse: parseProductsPage,
  reportError: (error) => reportTechnicalError(error),
});

const page = await productSearch.run('clavier');
```

`parseResponse` valide les données avant leur utilisation. Une erreur technique courante est
transmise à `reportError`, puis `run` renvoie `null` pour laisser l’interface afficher un
message neutre. Une annulation ou l’échec d’une ancienne requête ne doit pas devenir une fausse
erreur de la recherche actuelle.

## Dans une interface React

Créer le contrôleur une seule fois pour l’écran, puis appeler `cancel()` dans le nettoyage de
l’effet. Un délai après la frappe peut réduire le nombre de recherches, mais il ne remplace pas
l’annulation ni la vérification de la requête courante.

Le serveur doit toujours valider les filtres et appliquer les autorisations. Empêcher une
ancienne réponse de modifier l’interface ne rend pas les données fiables et ne constitue pas
un contrôle d’accès.

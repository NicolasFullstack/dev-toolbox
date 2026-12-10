# Orchestrer plusieurs promesses

Deux lectures indépendantes ne doivent pas forcément s’attendre l’une l’autre.
Les démarrer ensemble réduit le temps total sans ajouter de concurrence dans le
code métier.

## Ressources toutes obligatoires

`Promise.all` convient lorsque l’écran a besoin de tous les résultats :

```js
const [session, products] = await Promise.all([
  loadSession(),
  loadProducts(),
]);
```

Les deux fonctions sont appelées immédiatement. La promesse renvoyée échoue dès
qu’une tâche échoue. Les autres tâches ne sont toutefois pas annulées : pour des
requêtes `fetch`, il faut transmettre un `AbortSignal` commun si l’interface doit
pouvoir les interrompre.

## Ressources facultatives

`Promise.allSettled` attend chaque tâche et décrit séparément sa réussite ou son
échec. Il est adapté à des widgets facultatifs, par exemple des recommandations,
mais pas pour masquer silencieusement la panne d’une ressource indispensable.

```js
const results = await Promise.allSettled([
  loadRecommendations(),
  loadRecentSearches(),
]);
```

Une erreur technique peut être journalisée, tandis que l’interface remplace le
widget concerné par une valeur neutre. Il ne faut pas afficher directement le
message interne à l’utilisateur.

## Pièges fréquents

- `await` dans une boucle rend souvent les opérations séquentielles ;
- `array.forEach(async () => ...)` n’attend pas les promesses créées ;
- lancer des centaines de requêtes en parallèle peut saturer le navigateur ou
  l’API ;
- `Promise.all` ne transforme pas une écriture en opération sûre à rejouer ;
- toute donnée reçue doit encore être validée avant d’entrer dans l’état React.

L’exemple [`promise-groups.js`](../../snippets/javascript/promise-groups.js)
sépare les ressources obligatoires des widgets facultatifs et conserve les
erreurs techniques pour la journalisation. Ses tests n’effectuent aucun appel
réseau.

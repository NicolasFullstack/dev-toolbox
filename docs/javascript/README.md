# JavaScript natif

Cette rubrique commence par les bases du langage avant d'aborder le DOM, `fetch` ou React.

## Première étape : tableaux, objets et fonctions

Un tableau regroupe plusieurs valeurs ordonnées. Un objet décrit une entité avec des propriétés nommées.

```js
const products = [
  { id: 1, name: 'Clavier MIDI', price: 99.9, active: true },
  { id: 2, name: 'Casque', price: 59.9, active: false },
];
```

Préférer `const` tant que la variable n'est pas réassignée. L'objet ou le tableau peut néanmoins rester modifiable : `const` protège la référence, pas son contenu.

Les méthodes de tableau les plus utiles sont :

- `filter` pour conserver certains éléments ;
- `map` pour transformer chaque élément ;
- `find` pour récupérer le premier élément correspondant ;
- `reduce` pour ramener une liste à une seule valeur.

Une fonction pure ne modifie pas les données reçues et renvoie toujours le même résultat pour les mêmes arguments. Elle est plus simple à comprendre et à tester.

```js
export function getActiveProductNames(products) {
  return products
    .filter((product) => product.active)
    .map((product) => product.name);
}
```

## Points d'attention

- `map` renvoie un nouveau tableau ; ne pas l'utiliser uniquement pour ses effets de bord.
- `find` peut renvoyer `undefined` : prévoir ce cas.
- Les données reçues d'un formulaire ou d'une API doivent être validées.
- Une validation JavaScript améliore l'expérience utilisateur, mais ne remplace jamais la validation côté serveur.
- Éviter `innerHTML` avec une valeur non fiable : ce point sera détaillé dans la fiche consacrée au DOM et à la sécurité côté client.

L'exemple exécutable se trouve dans [`snippets/javascript/products.js`](../../snippets/javascript/products.js), avec des tests automatisés sans dépendance externe.

## Suite du parcours

- [Types et conversions : ne pas confondre zéro et absence](types-et-conversions.md)
- [Séparer son code avec les modules ES](modules-es.md)
- [Écrire un premier test JavaScript](premier-test.md)
- [DOM, événements et formulaires](dom-evenements-formulaires.md)
- [Relier un formulaire à une API](creer-produit-api.md)
- [Éviter l’écrasement d’une modification avec ETag](modification-concurrente-etag.md)
- [Supprimer un produit avec ETag, CSRF et autorisation](supprimer-produit-etag-csrf.md)
- [`fetch`, promesses et `async`/`await`](fetch-et-async.md)
- [Annuler les requêtes obsolètes](annuler-requetes-obsoletes.md)
- [Orchestrer plusieurs promesses](orchestrer-plusieurs-promesses.md)
- [Retenter une lecture après une panne temporaire](reprises-reseau.md)
- [Validation des données reçues d’une API](valider-donnees-api.md)
- [Stockage navigateur et sécurité](stockage-navigateur-securite.md)
- [Distinguer configuration publique et secrets serveur](configuration-publique-et-secrets.md)
- [Authentification par cookie et protection CSRF](authentification-cookie-csrf.md)
- [Réagir à une session expirée : `401` ou `403` ?](session-expiree-401-403.md)
- [Déconnecter une session sans faux sentiment de sécurité](deconnexion-securisee.md)
- [Connecter une session sans exposer les identifiants](connexion-securisee.md)
- [Restaurer une session au démarrage sans créer de course](restaurer-session-demarrage.md)
- [Autorisations côté client : rôles, permissions et propriété](autorisations-cote-client.md)
- [Protéger une route après la restauration de session](proteger-route-session-permissions.md)

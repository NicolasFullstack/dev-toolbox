# Exemples JavaScript

Exemples courts en JavaScript natif, exécutables avec Node.js 20 ou une version ultérieure.

```bash
cd snippets/javascript
npm test
```

La commande utilise le module de test intégré à Node.js : aucune dépendance n'est installée.

## Exemples disponibles

- `products.js` : tableaux, objets, fonctions et absence de mutation ;
- `product-form.js` : DOM, validation de formulaire et conversion exacte en centimes ;
- `submit-product.js` : validation, mutation API et contrôle de la réponse ;
- `update-product-with-etag.js` : modification conditionnelle et conflit `412` ;
- `delete-product-with-etag.js` : suppression conditionnelle, CSRF et réponse `204` ;
- `fetch-json.js` : promesses, `async`/`await`, statuts HTTP et erreurs ;
- `latest-request.js` : annulation et rejet des réponses asynchrones obsolètes ;
- `fetch-json-with-retry.js` : reprises bornées des lectures après une panne temporaire ;
- `product-api-schema.js` : validation, pagination et agrégation des données d’une API ;
- `preferences-storage.js` : stockage navigateur, validation et liste blanche.
- `authorization-ui.js` : permissions, propriété d’une ressource et adaptation de l’interface.
- `session-request.js` : cookie de session, méthodes sûres et en-tête CSRF contrôlé.
- `session-guard.js` : expiration de session, distinction `401`/`403` et notification unique.
- `logout.js` : révocation de session protégée, double clic et erreurs non masquées.
- `login.js` : validation des identifiants, CSRF de pré-authentification et réponse contrôlée.
- `session-bootstrap.js` : restauration au démarrage, requête partagée et réponse tardive ignorée.
- `route-access.js` : attente de la session, connexion requise et permissions de route.

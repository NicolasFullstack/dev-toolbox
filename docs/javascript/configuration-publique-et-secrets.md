# Distinguer configuration publique et secrets serveur

Un outil de build peut remplacer des variables d’environnement dans le JavaScript envoyé au
navigateur. Avec Vite, toutes les variables préfixées par `VITE_` sont exposées au code client :
elles peuvent être lues dans les fichiers téléchargés ou dans les outils du navigateur.

Une URL d’API publique peut donc utiliser `VITE_API_BASE_URL`. En revanche, un mot de passe de
base de données, une clé privée, un secret de signature ou un jeton d’administration doit rester
exclusivement dans l’environnement du serveur. L’appeler `VITE_SECRET` ne le rend pas secret.

## Valider avant de démarrer

L’exemple [`public-config.js`](../../snippets/javascript/public-config.js) transforme les
variables brutes en un petit objet en liste blanche :

```js
const config = readPublicConfig(import.meta.env);
const request = createHttpClient({ baseUrl: config.apiBaseUrl });
```

Il vérifie le mode, normalise la barre finale de l’URL et interdit :

- un protocole autre que HTTP ou HTTPS ;
- des identifiants, paramètres ou fragments dans l’URL de base ;
- HTTP en production ;
- HTTP vers un serveur distant pendant le développement ou les tests.

Les valeurs inattendues ne sont pas recopiées dans la configuration utilisée par l’application.
Cette liste blanche limite les erreurs, mais elle ne retire pas du bundle une variable déjà
exposée par le système de build.

## Les fichiers `.env`

Un dépôt peut fournir un `.env.example` avec des valeurs factices et documentées. Les fichiers
réels comme `.env`, `.env.local` ou `.env.production.local` doivent être ignorés par Git.
Il faut aussi vérifier l’historique avant de considérer qu’un secret supprimé du dernier commit
n’a jamais été publié : un secret exposé doit être révoqué et remplacé.

HTTPS côté client ne suffit pas à valider un déploiement. Le serveur doit encore être configuré,
les certificats contrôlés, les en-têtes de sécurité adaptés et les secrets fournis avec des droits
minimaux.

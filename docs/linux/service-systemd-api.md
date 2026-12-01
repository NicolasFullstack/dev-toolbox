# Encadrer une API avec `systemd`

Une API ne devrait pas être lancée manuellement dans un terminal sur un serveur. Une unité
`systemd` décrit son utilisateur, sa commande, son redémarrage et les ressources auxquelles
elle peut accéder.

Le modèle [`example-api.service`](../../templates/systemd/example-api.service) montre une
base pour une application Node.js générique. Les chemins, le compte système et la commande
doivent être adaptés à l’application réellement déployée.

## Séparer le code, l’état et les secrets

- `/srv/example-api/current` contient une version déployée du code, non modifiable par le service ;
- `/var/lib/example-api` contient uniquement l’état que l’application doit écrire ;
- `/etc/example-api/example-api.env` contient la configuration serveur et les secrets ;
- le compte `example-api` ne possède ni shell interactif ni droits d’administration.

Le fichier d’environnement n’est pas versionné. Il doit appartenir à `root`, être lisible par
le groupe strictement nécessaire et ne jamais contenir de substitution shell : `systemd` ne
l’interprète pas comme un script Bash.

## Protections du modèle

`ProtectSystem=strict` rend le système de fichiers essentiellement accessible en lecture seule.
`ReadWritePaths` ouvre seulement le répertoire d’état. `NoNewPrivileges`, la suppression des
capabilities et les protections du noyau réduisent les possibilités du processus compromis.

Le service reste autorisé à utiliser les sockets Unix, IPv4 et IPv6. Retirer une famille
d’adresses inutilisée réduit encore sa surface. Certaines applications ou bibliothèques peuvent
nécessiter d’assouplir une protection : il faut le faire une règle à la fois et documenter la
raison.

## Vérifier avant d’activer

La syntaxe du modèle peut être contrôlée sans démarrer le service :

```bash
systemd-analyze verify templates/systemd/example-api.service
```

Sur le serveur, après avoir créé le compte, les répertoires et le fichier d’environnement :

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now example-api.service
sudo systemctl status example-api.service
sudo journalctl -u example-api.service --since today
```

`Restart=on-failure` aide à récupérer d’une erreur ponctuelle, mais les limites de démarrage
évitent une boucle trop agressive. Les journaux doivent être observés et leur rétention définie.

Ce modèle ne configure ni reverse proxy, ni TLS, ni pare-feu, ni sauvegardes. Un déploiement ne
doit être qualifié de prêt pour la production qu’après tests fonctionnels, restauration testée,
supervision et revue des droits sur le serveur cible.

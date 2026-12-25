# Rechercher, filtrer et paginer sans SQL dangereux

Les valeurs fournies par un formulaire ou une URL ne doivent jamais être concaténées dans
une requête SQL. Les paramètres nommés protègent les textes et les nombres, mais ils ne
peuvent pas remplacer un identifiant, une direction de tri ou un fragment de condition.

L’exemple [`search-products.js`](../../snippets/sql/search-products.js) sépare donc les
responsabilités :

- la recherche, la catégorie, les prix, la limite et le curseur sont validés puis liés ;
- le tri et la condition de pagination viennent d’une liste blanche écrite par l’application ;
- `limit + 1` permet de savoir si une page suivante existe ;
- le dernier couple de valeurs produit le curseur de la page suivante.

## Un curseur par ordre de tri

Un curseur n’est pas seulement un identifiant. Il doit reprendre la position correspondant au
tri demandé : date de création, nom ou prix, puis `id` pour obtenir un ordre total en cas
d’égalité. Les comparateurs suivent aussi la direction du tri.

Pour `priceDesc`, par exemple :

```sql
AND (
  p.price_cents < :cursorValue
  OR (p.price_cents = :cursorValue AND p.id > :cursorId)
)
ORDER BY p.price_cents DESC, p.id ASC
```

Le curseur transporte le nom du tri. Un curseur créé pour `recent` est refusé si la requête
suivante demande `name`. L’API doit en plus associer le curseur à l’ensemble des filtres,
l’encoder comme une valeur opaque et idéalement le signer : le navigateur ne doit pas pouvoir
modifier librement sa position ou réutiliser un curseur avec une autre recherche.

## Un ordre stable ne fige pas les résultats

Le curseur mémorise une position, pas une copie du catalogue. Avec `priceAsc`, si un
produit déjà affiché passe à un prix supérieur à celui du curseur, il peut réapparaître.
À l’inverse, un produit pas encore lu qui passe sous ce prix peut être sauté. Le test
SQLite de recherche reproduit ces deux effets après la première page.

Pour un catalogue en direct, dédupliquer par `id` évite de rendre deux fois un produit,
mais ne récupère pas un produit sauté. Si le parcours doit être exhaustif et figé, par
exemple pour un export, le serveur doit parcourir un instantané cohérent, ou matérialiser
le résultat de l’export. Garder une transaction ouverte entre des clics utilisateur n’est
pas l’équivalent d’un instantané géré côté serveur : sa durée dépendrait du navigateur.

## Les jokers de `LIKE`

Même paramétrée, une recherche `LIKE` donne un sens spécial à `%` et `_`. Pour une recherche
littérale, l’exemple échappe ces caractères et le caractère d’échappement, puis déclare
`ESCAPE '\\'`. Une saisie `%` cherche ainsi le signe pourcentage au lieu de retourner tout le
catalogue.

Les produits inactifs restent exclus par la requête, indépendamment des filtres envoyés. Pour
un gros catalogue, `LIKE '%texte%'` ne profite généralement pas d’un index B-tree classique :
il faut mesurer avec des données réalistes et envisager la recherche plein texte du moteur
choisi. L’exemple vérifie le comportement avec SQLite ; la syntaxe, les collations et le plan
d’exécution doivent être revalidés avant une adaptation à MySQL ou PostgreSQL.

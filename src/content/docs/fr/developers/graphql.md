---
title: API GraphQL
description: Interrogez les blocs, les transferts, les comptes et l'ensemble des données indexées par l'explorateur.
sidebar:
  order: 2
---

L'explorateur indexe la chaîne dans une base de données et l'expose via GraphQL. Le point de terminaison est ouvert à tous sans clé d'API, vous n'avez donc pas besoin de faire tourner votre propre indexeur. Il couvre les blocs, les extrinsics, les événements, les transferts, les comptes, les identités, les transactions EVM, les jetons, la gouvernance et le minage.

## Points de terminaison

| Réseau | Point de terminaison |
| ------- | --------------------------------------------------- |
| Mainnet | `https://graphql.numen-network.org/graphql` |
| Testnet | `https://testnet.graphql.numen-network.org/graphql` |

Ouvrez un point de terminaison dans un navigateur pour accéder à GraphiQL. Le panneau Docs répertorie chaque requête, champ et filtre. Le panneau Explorer construit une requête à partir des champs que vous cochez.

Le CORS est ouvert, ce qui permet aux pages web d'interroger l'API directement depuis le navigateur.

## Première requête

Commencez par vérifier jusqu'à quel bloc l'index est synchronisé.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Chaque entité dispose de trois requêtes, illustrées ici avec les blocs. `blocks` renvoie une liste et accepte `where`, `orderBy`, `limit` et `offset`. `blockById` renvoie une seule entrée. `blocksConnection` pagine avec `first` et `after` et exige `orderBy`.

Il n'y a pas d'abonnements. Pour détecter les nouveaux blocs, interrogez régulièrement `squidStatus`.

## Rechercher un compte

Les identifiants de compte sont des clés publiques de 32 octets en hexadécimal, et non des adresses SS58. Convertissez l'adresse avec [Polkadot-API](/fr/developers/polkadot-api/) avant d'envoyer votre requête.

```ts
import { AccountId } from "polkadot-api";
import { toHex } from "polkadot-api/utils";

const address = "nu3oNksEGXV3Tsr4sBeRUpcfA5zYp4VvZ7t9uKVPMAe2UCo98";
const account = toHex(AccountId().enc(address));

const query = `query ($account: String!) {
  transfers(
    limit: 20
    orderBy: timestamp_DESC
    where: {
      OR: [{ from: { id_eq: $account } }, { to: { id_eq: $account } }]
    }
  ) {
    timestamp
    amount
    from { id }
    to { id }
    block { height finalized }
  }
}`;

const res = await fetch("https://graphql.numen-network.org/graphql", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ query, variables: { account } }),
});
const { data, errors } = await res.json();
```

`amount` est renvoyé sous forme de chaîne exprimée dans la plus petite unité. Le NUMN possède 18 décimales.

## Limites

| Limite | Valeur | En cas de dépassement |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Requêtes | 30 par minute et par adresse IP, par bloc /64 en IPv6 | HTTP 429 avec `Retry-After` |
| Corps de requête | 8 Ko | HTTP 413 |
| Champs racines | 10 par requête | HTTP 400 |
| Taille de réponse | 10 000 nœuds par requête, estimée avant l'exécution | `response might exceed the size limit` |
| Temps base de données | 3 secondes par requête SQL | `canceling statement due to statement timeout` |

L'estimation de taille correspond au nombre de lignes multiplié par le nombre de champs. Chaque objet imbriqué ajoute une unité. `blocks(limit: 1000) { height hash timestamp }` pèse environ 3 000. Une liste sans `limit` est considérée comme infinie et refusée, sauf si sa clause `where` filtre sur `id_eq` ou `id_in`. Une requête de connexion sans `first` compte pour 100 lignes. La géométrie des maillages 3D est lourde. `MinedObject.vertices` compte pour 1 000 et `MeshTopology.faces` pour 400, de sorte qu'une seule requête peut récupérer au maximum les sommets de neuf objets minés.

Les requêtes identiques partagent un cache de courte durée, une réponse peut donc dater de 5 secondes au maximum.

## Finalité

L'index suit les blocs les plus récents, y compris ceux que GRANDPA n'a pas encore finalisés. Les entrées issues de ces blocs peuvent encore changer ou disparaître lors d'une réorganisation de chaîne. `squidStatus` indique `height`, le dernier bloc indexé, ainsi que `finalizedHeight`, le dernier bloc finalisé. Chaque bloc porte également un indicateur `finalized`. Demandez `block { finalized }` et n'agissez sur une entrée qu'une fois sa valeur passée à `true`.

## Paginer dans l'historique

`offset` ralentit à mesure qu'il s'enfonce dans l'historique. Pour parcourir une longue liste, triez sur un champ et repartez de la dernière valeur reçue. La requête ci-dessous récupère les 100 blocs situés sous la hauteur 340 000. Pour la page suivante, passez la hauteur la plus basse de cette page dans `height_lt`.

```graphql
{
  blocks(
    limit: 100
    orderBy: height_DESC
    where: { height_lt: 340000 }
  ) {
    height
    hash
  }
}
```

Demander `totalCount` sur un vaste ensemble filtré peut dépasser la limite de 3 secondes et échouer.

## Évolutions du schéma

Les champs et entités sont uniquement ajoutés. La suppression ou le renommage d'un champ casserait les requêtes existantes, toute modification de ce type est donc annoncée sur cette page avant sa mise en ligne. Le schéma est défini dans [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) au sein du dépôt de l'explorateur.

## Héberger votre propre instance

Le point de terminaison public est partagé. Pour des requêtes intensives ou continues, déployez la [pile de l'explorateur](https://github.com/numen-network/explorer) sur votre propre nœud d'archive et définissez vos propres limites.

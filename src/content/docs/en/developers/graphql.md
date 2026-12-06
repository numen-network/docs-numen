---
title: GraphQL API
description: Query blocks, transfers, accounts and the rest of the explorer's index.
sidebar:
  order: 2
---

The explorer indexes the chain into a database and serves it over GraphQL. The endpoint is open to everyone with no key, so you don't need an indexer of your own. It covers blocks, extrinsics, events, transfers, accounts, identities, EVM transactions, tokens, governance and mining.

## Endpoints

| Network | Endpoint                                            |
| ------- | --------------------------------------------------- |
| Mainnet | `https://graphql.numen-network.org/graphql`         |
| Testnet | `https://testnet.graphql.numen-network.org/graphql` |

Open an endpoint in a browser to get GraphiQL. The Docs panel lists every query, field and filter. The Explorer panel builds a query from the fields you tick.

CORS is open, so web pages can call it straight from the browser.

## First query

Start by asking how far the index has synced.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Every entity gets three queries, shown here for blocks. `blocks` returns a list and takes `where`, `orderBy`, `limit` and `offset`. `blockById` returns a single row. `blocksConnection` pages with `first` and `after` and requires `orderBy`.

There are no subscriptions. To see new blocks, poll `squidStatus`.

## Look up an account

Account IDs are 32-byte public keys in hex, not SS58 addresses. Convert the address with [Polkadot-API](/en/developers/polkadot-api/) before you query.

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

`amount` comes back as a string in the smallest unit. NUMN has 18 decimals.

## Limits

| Limit         | Value                                                     | Over the limit                                 |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Requests      | 30 a minute per IP address, per /64 on IPv6               | HTTP 429 with `Retry-After`                    |
| Request body  | 8 KB                                                      | HTTP 413                                       |
| Root fields   | 10 per request                                            | HTTP 400                                       |
| Response size | 10,000 nodes per request, estimated before the query runs | `response might exceed the size limit`         |
| Database time | 3 seconds per SQL statement                               | `canceling statement due to statement timeout` |

The size estimate is rows times fields. Each nested object adds one more. `blocks(limit: 1000) { height hash timestamp }` costs about 3,000. A list without `limit` counts as endless and is refused, unless its `where` filters on `id_eq` or `id_in`. A connection without `first` counts as 100 rows. Mesh geometry is heavy. `MinedObject.vertices` counts as 1,000 and `MeshTopology.faces` as 400, so one request can fetch the vertices of nine mined objects at most.

Identical requests share a short cache, so a response can be up to 5 seconds old.

## Finality

The index follows the newest blocks, including ones GRANDPA hasn't finalized yet. Rows from those blocks can still change or vanish in a reorg. `squidStatus` reports `height`, the last block indexed, and `finalizedHeight`, the last finalized one. Every block also carries a `finalized` flag. Ask for `block { finalized }` and act on a row only once it reads `true`.

## Paging through history

`offset` slows down the deeper it goes. To walk a long list, order by a field and carry on from the last value you got. The query below fetches the 100 blocks under height 340,000. For the next page, pass the lowest height on this page as `height_lt`.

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

`totalCount` on a large filtered set can run past 3 seconds and fail.

## Schema changes

The schema has no compatibility guarantee. Fields and entities can be changed, renamed, or removed without notice, and existing queries may break. Check [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) in the explorer repo for the current schema.

## Running your own

The public endpoint is shared. For heavy or nonstop querying, run the [explorer stack](https://github.com/numen-network/explorer) on your own archive node and set your own limits.

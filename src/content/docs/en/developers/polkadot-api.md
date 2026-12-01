---
title: Polkadot API
description: Typed access to every pallet, call and constant from TypeScript.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) generates TypeScript descriptors from the chain's live metadata. Your code gets full types for every pallet, storage item, call and constant. Spend caps, deposits, the PoScan protocol string and the ERC20 precompile address come straight from the chain instead of being hardcoded.

## Generate descriptors

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` records the chain under the key `numen` in `.papi/polkadot-api.json` and generates the `@polkadot-api/descriptors` package from it. Run `npx papi` again after a runtime upgrade to refresh them.

## Connect

```ts
import { createClient } from "polkadot-api";
import { getWsProvider } from "polkadot-api/ws";
import { numen } from "@polkadot-api/descriptors";

const client = createClient(getWsProvider("wss://rpc.numen-network.org"));
const api = client.getTypedApi(numen);

const { data } = await api.query.System.Account.getValue(address);
console.log(data.free);

const protocol = await api.constants.Poscan.Protocol();
const caps = await api.constants.Origins.SpendCaps();
```

Storage reads take `getValue` for one read, `watchValue` for a live stream and `getEntries` for a whole map. Calls are built with `api.tx.Balances.transfer_keep_alive({ dest, value })` and signed with any PAPI signer, including a polkadot-js style extension through `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) connects to the public RPC with no setup and exposes every extrinsic and storage item under Developer.

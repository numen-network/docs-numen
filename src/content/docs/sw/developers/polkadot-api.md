---
title: "Polkadot API"
description: "Tumia TypeScript kufikia kila pallet, mwito na thamani isiyobadilika kwa ukaguzi wa aina za data."
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) hutengeneza vifafanuzi vya TypeScript kutokana na metadata ya sasa ya mnyororo. Msimbo wako hupata taarifa kamili za aina za data za kila pallet, kipengele cha hifadhi, mwito na thamani isiyobadilika. Vikomo vya matumizi, kiasi cha amana, mfuatano wa herufi wa itifaki ya PoScan na anwani ya mkataba wa ERC20 uliokusanywa mapema husomwa moja kwa moja kutoka kwenye mnyororo. Huhitaji kuandika thamani hizo kwenye msimbo.

## Kutengeneza vifafanuzi

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

Amri ya `papi add` huhifadhi mnyororo kwa jina `numen` katika `.papi/polkadot-api.json` na kutengeneza kifurushi cha `@polkadot-api/descriptors`. Baada ya kuboresha runtime, endesha `npx papi` tena ili kusasisha vifafanuzi.

## Kuunganisha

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

Unaposoma data kutoka hifadhini, tumia `getValue` kwa usomaji wa mara moja, `watchValue` kufuatilia mabadiliko yanapotokea na `getEntries` kupata ramani nzima. Tengeneza mwito kwa `api.tx.Balances.transfer_keep_alive({ dest, value })` na uusaini kwa zana yoyote ya kusaini inayotumia PAPI. Unaweza pia kutumia kiendelezi kinachoendana na polkadot-js kupitia `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) huunganishwa na RPC ya umma bila usanidi. Kwenye Developer utapata extrinsics zote na vipengele vyote vya hifadhi.

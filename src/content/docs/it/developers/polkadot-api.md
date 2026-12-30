---
title: "Polkadot API"
description: "Accedi a pallet, chiamate e costanti con i tipi di TypeScript."
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) genera i descrittori TypeScript a partire dai metadati correnti della blockchain. Nel codice hai così i tipi completi di ogni pallet, voce di storage, chiamata e costante. Puoi leggere direttamente dalla blockchain i limiti di spesa, gli importi dei depositi, la stringa del protocollo PoScan e l’indirizzo del contratto precompilato ERC20 senza fissarli nel codice.

## Generare i descrittori

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

Il comando `papi add` registra la blockchain con la chiave `numen` in `.papi/polkadot-api.json` e genera il pacchetto `@polkadot-api/descriptors`. Dopo un aggiornamento del runtime, esegui di nuovo `npx papi` per aggiornare i descrittori.

## Connessione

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

Per leggere un valore dallo storage una sola volta usa `getValue`. Per seguire gli aggiornamenti in tempo reale usa `watchValue` e per ottenere l’intera mappa usa `getEntries`. Crea la chiamata con `api.tx.Balances.transfer_keep_alive({ dest, value })` e firmala con un firmatario PAPI a tua scelta. Puoi usare anche un’estensione compatibile con polkadot-js tramite `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) si collega all’RPC pubblico senza configurazione. Nella sezione Developer trovi tutti gli extrinsic e tutte le voci di storage.

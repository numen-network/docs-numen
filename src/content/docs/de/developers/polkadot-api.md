---
title: Polkadot API
description: Typisierter Zugriff auf alle Pallets, Aufrufe und Konstanten aus TypeScript.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) erzeugt TypeScript-Deskriptoren direkt aus den Live-Metadaten der Blockchain. Dein Code erhält damit vollständige Typdefinitionen für sämtliche Pallets, Storage-Einträge, Aufrufe und Konstanten. Ausgabenobergrenzen, Kautionen, der PoScan-Protokollstring und die ERC20-Precompile-Adresse werden direkt von der Chain gelesen und müssen nicht hartcodiert werden.

## Deskriptoren generieren

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` trägt die Chain unter dem Schlüssel `numen` in `.papi/polkadot-api.json` ein und generiert daraus das Paket `@polkadot-api/descriptors`. Führe nach einem Runtime-Upgrade erneut `npx papi` aus, um die Typen zu aktualisieren.

## Verbinden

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

Für Storage-Abfragen stehen `getValue` zum einmaligen Lesen, `watchValue` für einen Live-Stream und `getEntries` zum Auslesen einer gesamten Map bereit. Transaktionen werden über `api.tx.Balances.transfer_keep_alive({ dest, value })` erstellt und lassen sich mit jedem PAPI-Signer signieren, einschließlich Browser-Erweiterungen im polkadot-js-Stil über `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) verbindet sich ohne weitere Einrichtung direkt mit dem öffentlichen RPC und stellt unter Developer sämtliche Extrinsics und Storage-Einträge bereit.

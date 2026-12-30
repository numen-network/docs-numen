---
title: "Polkadot API"
description: "Přístup ke všem paletám, voláním a konstantám s typovou kontrolou v TypeScriptu."
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) generuje z aktuálních metadat řetězce deskriptory pro TypeScript. V kódu tak máte k dispozici typy všech palet, položek úložiště, volání i konstant. Limity výdajů, výše kaucí, řetězec označující protokol PoScan i adresa předkompilovaného kontraktu ERC20 se načtou přímo z řetězce. Nemusíte je zapisovat do kódu napevno.

## Generování deskriptorů

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

Příkaz `papi add` uloží síť pod klíčem `numen` do souboru `.papi/polkadot-api.json` a vygeneruje balíček `@polkadot-api/descriptors`. Po aktualizaci runtime spusťte znovu `npx papi`, aby se deskriptory obnovily.

## Připojení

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

Pro jednorázové čtení z úložiště použijte `getValue`, pro průběžné sledování změn `watchValue` a pro načtení celé mapy `getEntries`. Volání vytvoříte pomocí `api.tx.Balances.transfer_keep_alive({ dest, value })` a podepíšete libovolným podepisovacím nástrojem PAPI. Přes `polkadot-api/pjs-signer` můžete použít i rozšíření kompatibilní s polkadot-js.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) se k veřejnému RPC připojí bez nastavování. V části Developer najdete všechny extrinsiky a položky úložiště.

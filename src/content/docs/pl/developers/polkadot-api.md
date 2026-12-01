---
title: Polkadot API
description: Typowany dostęp do każdego modułu pallet, wywołania i stałej z poziomu TypeScriptu.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) generuje deskryptory TypeScript na podstawie aktualnych metadanych łańcucha. Twój kod otrzymuje pełne typowanie dla każdego modułu pallet, elementu stanu (storage), wywołania oraz stałej. Limity wydatków, depozyty, ciąg identyfikujący protokół PoScan czy adres prekompilatu ERC20 pochodzą bezpośrednio z łańcucha zamiast być wpisanymi na sztywno w kodzie.

## Generowanie deskryptorów

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

Polecenie `papi add` zapisuje łańcuch pod kluczem `numen` w pliku `.papi/polkadot-api.json` i generuje na jego podstawie pakiet `@polkadot-api/descriptors`. Po aktualizacji runtime uruchom `npx papi` ponownie, aby odświeżyć typy.

## Połączenie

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

Odczyty stanu używają metody `getValue` dla pojedynczego pobrania, `watchValue` dla strumienia zmian na żywo oraz `getEntries` dla całej mapy. Wywołania buduje się przez `api.tx.Balances.transfer_keep_alive({ dest, value })` i podpisuje dowolnym obiektem podpisującym PAPI, w tym rozszerzeniem przeglądarkowym w stylu polkadot-js za pomocą modułu `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) łączy się z publicznym punktem RPC bez żadnej konfiguracji i udostępnia każdą transakcję extrinsic oraz każdy element stanu w sekcji Developer.

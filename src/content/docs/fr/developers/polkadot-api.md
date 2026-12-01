---
title: Polkadot API
description: Accès typé à chaque pallet, appel et constante depuis TypeScript.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) génère des descripteurs TypeScript directement à partir des métadonnées en direct de la chaîne. Votre code bénéficie ainsi d'un typage complet pour chaque pallet, entrée de stockage, appel et constante. Les plafonds de dépense, les cautions, la chaîne de protocole PoScan et l'adresse du précompilé ERC20 sont lus directement sur la chaîne au lieu d'être codés en dur.

## Générer les descripteurs

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

La commande `papi add` enregistre la chaîne sous la clé `numen` dans `.papi/polkadot-api.json` et génère le paquet `@polkadot-api/descriptors` correspondant. Relancez `npx papi` après une mise à niveau du runtime pour les actualiser.

## Se connecter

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

Les lectures de stockage utilisent `getValue` pour une lecture ponctuelle, `watchValue` pour un flux en temps réel et `getEntries` pour parcourir toute une table. Les transactions se construisent avec `api.tx.Balances.transfer_keep_alive({ dest, value })` et se signent avec n'importe quel signataire PAPI, y compris une extension de navigateur de type polkadot-js via `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) se connecte au RPC public sans configuration préalable et expose chaque extrinsic et chaque entrée de stockage sous le menu Developer.

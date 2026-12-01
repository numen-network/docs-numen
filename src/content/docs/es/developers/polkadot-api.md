---
title: Polkadot API
description: Acceso tipado a cada pallet, llamada y constante desde TypeScript.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) genera descriptores de TypeScript a partir de los metadatos en vivo de la cadena. Tu código obtiene tipos completos para cada pallet, elemento de almacenamiento, llamada y constante. Los límites de gasto, los depósitos, la cadena de protocolo de PoScan y la dirección del precompilado ERC20 se leen directamente de la cadena en lugar de codificarse de forma fija.

## Generar descriptores

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` registra la cadena bajo la clave `numen` en `.papi/polkadot-api.json` y genera el paquete `@polkadot-api/descriptors` a partir de ella. Ejecuta `npx papi` de nuevo tras una actualización del runtime para actualizarlos.

## Conectar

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

Las lecturas de almacenamiento usan `getValue` para una consulta puntual, `watchValue` para una suscripción en tiempo real y `getEntries` para recorrer un mapa completo. Las llamadas se construyen con `api.tx.Balances.transfer_keep_alive({ dest, value })` y se firman con cualquier firmante de PAPI, incluidas las extensiones compatibles con polkadot-js mediante `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) se conecta al RPC público sin configuración previa y expone cada extrínseco y elemento de almacenamiento bajo el menú Developer.

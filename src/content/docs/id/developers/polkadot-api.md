---
title: Polkadot API
description: Akses bertipe ke setiap pallet, call, dan konstanta dari TypeScript.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) menghasilkan deskriptor TypeScript dari metadata live chain. Kode Anda mendapatkan tipe lengkap untuk setiap pallet, storage item, call, dan konstanta. Batas spend (spend caps), deposit, string protokol PoScan, dan alamat precompile ERC20 berasal langsung dari chain, bukan di-hardcode.

## Membuat deskriptor

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` mencatat chain dengan key `numen` di `.papi/polkadot-api.json` dan menghasilkan package `@polkadot-api/descriptors` dari sana. Jalankan `npx papi` lagi setelah runtime upgrade untuk menyegarkannya.

## Menghubungkan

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

Pembacaan storage menggunakan `getValue` untuk satu pembacaan, `watchValue` untuk stream live, dan `getEntries` untuk seluruh map. Call dibangun dengan `api.tx.Balances.transfer_keep_alive({ dest, value })` dan ditandatangani dengan signer PAPI apa pun, termasuk ekstensi bergaya polkadot-js melalui `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) terhubung ke RPC publik tanpa setup dan mengekspos setiap extrinsic dan storage item di bawah Developer.

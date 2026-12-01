---
title: Polkadot API
description: 在 TypeScript 中帶完整型別存取各 pallet、呼叫與常數。
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) 根據鏈上即時中繼資料產生 TypeScript 描述符，為所有 pallet、儲存項、呼叫和常數提供完整型別。支出上限、押金、PoScan 協定字串和 ERC20 預編譯地址等數值直接從鏈上讀取，無需手寫寫死。

## 產生描述符

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` 把這條鏈以 `numen` 為鍵記進 `.papi/polkadot-api.json`，並據此產生 `@polkadot-api/descriptors` 套件。執行環境升級後再跑一次 `npx papi` 重新整理。

## 連線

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

儲存讀取用 `getValue` 讀一次，`watchValue` 訂閱即時串流，`getEntries` 讀整個 map。呼叫用 `api.tx.Balances.transfer_keep_alive({ dest, value })` 建構，任何 PAPI signer 都能簽，包括透過 `polkadot-api/pjs-signer` 接入的 polkadot-js 風格擴充功能。

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) 無需設定就能連上公共 RPC，Developer 下能看到每個 extrinsic 和儲存項。

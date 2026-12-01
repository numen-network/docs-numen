---
title: Polkadot API
description: 在 TypeScript 中带完整类型访问各 pallet、调用与常量。
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) 根据链上实时元数据生成 TypeScript 描述符，为所有 pallet、存储项、调用和常量提供完整类型。支出上限、押金、PoScan 协议字符串和 ERC20 预编译地址等数值直接从链上读取，无需手写硬编码。

## 生成描述符

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` 把这条链以 `numen` 为键记进 `.papi/polkadot-api.json`，并据此生成 `@polkadot-api/descriptors` 包。运行时升级后再跑一次 `npx papi` 刷新。

## 连接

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

存储读取用 `getValue` 读一次，`watchValue` 订阅实时流，`getEntries` 读整个 map。调用用 `api.tx.Balances.transfer_keep_alive({ dest, value })` 构造，任何 PAPI signer 都能签，包括通过 `polkadot-api/pjs-signer` 接入的 polkadot-js 风格扩展。

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) 无需配置就能连上公共 RPC，Developer 下能看到每个 extrinsic 和存储项。

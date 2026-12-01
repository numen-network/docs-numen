---
title: Polkadot API
description: TypeScript からすべてのパレット、呼び出し、定数へ型安全にアクセスする方法。
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) はチェーンのライブメタデータから TypeScript のディスクリプタを生成します。あらゆるパレット、ストレージ項目、呼び出し、定数に対して完全な型定義が付与されるため、支出上限やデポジット額、PoScan プロトコル文字列、ERC20 プリコンパイルアドレスなどをハードコードせずにチェーンから直接取得できます。

## ディスクリプタの生成

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` は `.papi/polkadot-api.json` に `numen` というキーでチェーン情報を記録し、それをもとに `@polkadot-api/descriptors` パッケージを生成します。ランタイムアップグレードが行われた後は、再度 `npx papi` を実行して型定義を更新してください。

## 接続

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

ストレージの読み取りには、単発取得の `getValue`、リアルタイム購読の `watchValue`、マップ全体を取得する `getEntries` を使用します。トランザクションは `api.tx.Balances.transfer_keep_alive({ dest, value })` のように構築し、`polkadot-api/pjs-signer` 経由で接続した polkadot-js 互換のブラウザ拡張機能など、任意の PAPI サイナーで署名できます。

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) は追加設定なしで公開 RPC にそのまま接続でき、Developer メニューからすべてのエクストリンシックとストレージ項目を操作できます。

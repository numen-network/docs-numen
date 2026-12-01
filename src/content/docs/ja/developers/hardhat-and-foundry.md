---
title: Hardhat と Foundry
description: Ethereum ツールチェーンを Numen に接続し、Sourcify でコントラクトを検証し、ネイティブ NUMN を ERC20 として扱う方法。
sidebar:
  order: 3
---

Numen は `pallet-revive` 上で完全な EVM を稼働させています。公開 RPC は Substrate と同じ URL で Ethereum 名前空間も提供しているため、Ethereum 向けツールにはネットワーク設定を 1 つ追加するだけでそのまま利用できます。メインネットとテストネットのチェーン ID およびエンドポイントは[リソース](/ja/start/resources/)ページを参照してください。

## Hardhat

```js
// hardhat.config.js
networks: {
  numen: {
    type: "http",
    url: "https://rpc.numen-network.org",
    chainId: 32026,
  },
},
```

```bash
npx hardhat run scripts/deploy.js --network numen
```

## Foundry

```bash
cast chain-id --rpc-url https://rpc.numen-network.org
forge create --rpc-url https://rpc.numen-network.org --private-key $KEY --broadcast src/Token.sol:Token
```

## コントラクトソースコードの検証

Numen のメインネット（`32026`）とテストネット（`320261`）はいずれも [Sourcify](https://sourcify.dev) に登録されています。[Sourcify 検証ガイド](https://docs.sourcify.dev/docs/how-to-verify/)に従って Hardhat、Foundry、または Web UI からソースコードを検証すると、[エクスプローラー](https://explorer.numen-network.org)のコントラクトページやトークンページにある **Contract** タブにシンタックスハイライトされたソースコードが自動的に表示されます。

## ERC20 としてのネイティブ NUMN

ネイティブ通貨 NUMN は `0x0000000000000000000000000000000000000802` で標準 ERC20 インターフェース（`name`、`symbol`、`decimals`、`totalSupply`、`balanceOf`、`transfer`、`transferFrom`、`approve`、`allowance`）を公開しており、内部で balances パレットへ直結しています。コントラクトはラップドトークンを介さずに、このアドレスを通じてネイティブ NUMN を直接送金・操作できます。`balanceOf` は同じアカウントの `eth_getBalance` と一致し、`totalSupply` はネイティブ総発行量と一致します。

同じコントラクトには WETH9 互換の `deposit()`（`msg.value` をそのまま返金するため純残高を変えずに `Deposit` イベントを発行）、EIP-2612 の `permit`（`permit`、`nonces`、`DOMAIN_SEPARATOR`）、および[NUMN を Substrate アカウントへ送金](/ja/wallet/transfer/#evm-拡張機能アカウントからの-numn-送金)するための `withdraw(bytes32 dest, uint256 amount)` も備わっています。

標準の Ethereum プリコンパイルコントラクトも `0x1` から `0x8` に配置されているため、Ethereum 向けにコンパイルされたバイトコードは変更なしでそのまま動作します。

## ガス、手数料、およびストレージデポジット

EVM トランザクションと Substrate トランザクションは同一の混雑手数料乗数を共有しています。手数料は 1000 gwei を基準値としてスケーリングされており、ネイティブ送金が 21,000 gas 以内に収まるよう設計されています。1 トランザクションあたりのガス上限は 16,777,216 gas（EIP-7825）です。

バイトコードのデプロイや新しいコントラクトストレージへの書き込み時には、バイト数とトライ項目数に応じた返金可能な NUMN のストレージデポジットがロックされます。まだオンチェーンに存在しない大きめの新規コントラクト（16〜24 KB）をデプロイする場合は約 4.4〜6.2 NUMN が必要になりますが、既存のコードを再利用する場合は大幅に少なくて済みます。コントラクト呼び出しによってストレージが解放され、返金されるデポジット額が実行手数料を上回った場合、トランザクションレシートの `gasUsed` は `0` として記録されます。

## RPC と実行時の注意事項

| 項目 | Numen での挙動 |
| --- | --- |
| `eth_getLogs` | 1 回の呼び出しでスキャンできるのは最大 1,024 ブロック、返却されるログは最大 10,000 件です。10,000 件を超えた分はエラーを出さずに切り捨てられるため、イベントが多い区間ではブロック範囲を小さく区切ってページング取得してください |
| `eth_subscribe` | `newHeads` と `logs`（`logs` は GRANDPA ファイナリティ確定時にプッシュ）に対応しています。フィルターポーリング（`eth_newFilter`、`eth_getFilterChanges`）、`newPendingTransactions`、`txpool_*`、`trace_*` は提供されていません |
| ローカルテスト用 RPC | `evm_snapshot`、`evm_increaseTime`、Hardhat の `loadFixture` などの開発用ヘルパーは Numen ノードではサポートされていません。これらを必要とするユニットテストは Hardhat Network または Foundry Anvil 上で実行してください |
| Substrate からのコントラクト呼び出し | Substrate の `nu…` キーで署名されたコントラクト呼び出しは Ethereum のトランザクションレシートを生成しません。サードパーティ製の EVM インデクサーからは見えませんが、Numen エクスプローラーではそれらのログやトークン転送も通常通りインデックスされます |
| `gas` 指定付きの `eth_call` | `eth_call` で明示的に `gas` フィールドを渡すと、`from` アドレスが `gas` とベースフィーの積以上の残高を持っているかチェックされます。残高のないアドレスからドライランを行う際は `gas` を省略してください |
| ブロックごとにチェックポイントを書くトークン | `eth_estimateGas` は最新ブロック上で見積もりを実行します。1 ブロックにつき 1 回チェックポイントを書き込むトークン（`ERC20Votes` など）では、そのブロックにすでにチェックポイントが存在するとガス見積もりが低く算出されます。連続するブロックでトランザクションを送る場合は 1.7 倍のガスバッファを見込んでください |
| 初回 `CREATE` のアドレス衝突 | 一度も署名トランザクションを送信したことがない新規アドレスが `CREATE` デプロイで既存アドレスと衝突した場合、失敗しても nonce が進みません。先にそのアドレスから通常のトランザクションを 1 回送信して nonce を進めてください |

## 動作するサンプルコード

コントラクトのデプロイ、`0x0802` 経由の転送、および Substrate アカウントへの出金を行う Hardhat、Foundry、ethers v6、web3 v4 のサンプル一式が、numen リポジトリの [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) に用意されています。ローカルで実行するには、開発ノードと `eth-rpc` をペアで起動してください。

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

サンプルでは同ディレクトリのドキュメントに記載されている残高付与済みの Ethereum 開発用アカウントを使用しています。これらの秘密鍵は公開されているため、メインネットやテストネットでは絶対に使用しないでください。

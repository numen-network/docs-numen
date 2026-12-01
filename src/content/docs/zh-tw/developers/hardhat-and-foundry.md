---
title: Hardhat 與 Foundry
description: 把以太坊工具鏈指向 Numen，在 Sourcify 驗證合約，並把原生 NUMN 當 ERC20 用。
sidebar:
  order: 3
---

Numen 基於 `pallet-revive` 執行完整的 EVM。公共 RPC 在與 Substrate 相同的 URL 上提供 Ethereum 命名空間，以太坊工具只要加一條網路設定就行。兩個網路的鏈 ID 和端點見[資源](/zh-tw/start/resources/)頁。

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

## 驗證合約原始碼

Numen 主網（`32026`）與測試網（`320261`）均已收錄進 [Sourcify](https://sourcify.dev)。按 [Sourcify 驗證指南](https://docs.sourcify.dev/docs/how-to-verify/)用 Hardhat、Foundry 或網頁提交驗證後，[瀏覽器](https://explorer.numen-network.org)會在對應合約頁或代幣頁的 **Contract** 分頁下自動展示高亮原始碼。

## 原生 NUMN 作為 ERC20

原生幣在 `0x0000000000000000000000000000000000000802` 暴露標準 ERC20 介面（`name`、`symbol`、`decimals`、`totalSupply`、`balanceOf`、`transfer`、`transferFrom`、`approve` 和 `allowance`），直通 balances pallet。合約可直接透過它劃轉原生 NUMN，無需包裝代幣。`balanceOf` 與同一帳戶的 `eth_getBalance` 相等，`totalSupply` 等於鏈上原生總發行量。

同一個合約還提供 WETH9 風格的 `deposit()`（原額退回 `msg.value`，淨餘額不變並發出 `Deposit` 日誌）、EIP-2612 離線授權 `permit`（含 `permit`、`nonces` 和 `DOMAIN_SEPARATOR`），以及把 NUMN [轉到 Substrate 帳戶](/zh-tw/wallet/transfer/#從-evm-擴充功能帳戶轉帳-numn)的 `withdraw(bytes32 dest, uint256 amount)`。

標準以太坊預編譯合約位於 `0x1` 到 `0x8`，為以太坊編譯的位元組碼原樣可用。

## Gas、手續費與儲存押金

EVM 交易與 Substrate 交易共用同一個擁堵費率乘數，費率錨定在 1000 gwei 並按比例換算，使單筆原生轉帳保持在 21,000 gas 以內。單筆交易上限為 16,777,216 gas（EIP-7825）。

部署合約位元組碼和寫入新儲存槽會按位元組數與條目數鎖定可退還的 NUMN 儲存押金。首次部署體積較大的新合約（16 到 24 KB）約需 4.4 到 6.2 NUMN，複用鏈上已有位元組碼則低得多。如果一筆呼叫釋放了儲存，且退回的押金超過執行手續費，交易收據裡的 `gasUsed` 會記為 `0`。

## RPC 與執行注意事項

| 項目 | Numen 上的行為 |
| --- | --- |
| `eth_getLogs` | 單次最多掃描 1,024 個區塊，最多回傳 10,000 條日誌。超過 10,000 條會直接截斷且不報錯，密集區間請縮小區塊跨度分頁拉取 |
| `eth_subscribe` | 支援 `newHeads` 與 `logs`（`logs` 在 GRANDPA 終局時推送）。不提供過濾器輪詢（`eth_newFilter`、`eth_getFilterChanges`）、`newPendingTransactions`、`txpool_*` 和 `trace_*` |
| 本機測試 RPC | Numen 節點不支援 `evm_snapshot`、`evm_increaseTime` 以及 Hardhat `loadFixture` 等本機測試助手。相依這些方法的單元測試放在 Hardhat Network 或 Foundry Anvil 上跑 |
| Substrate 合約呼叫 | 用 Substrate `nu…` 金鑰簽發的合約呼叫不產生以太坊交易收據。第三方 EVM 索引器看不到這類呼叫，Numen 瀏覽器則會正常索引其日誌和代幣轉帳 |
| 帶 `gas` 的 `eth_call` | `eth_call` 明確傳入 `gas` 欄位時會檢查 `from` 餘額不少於 `gas` 乘基礎費。用無餘額地址做唯讀試跑時不要傳 `gas` |
| 按塊寫檢查點的代幣 | `eth_estimateGas` 在最新塊上試跑。每塊寫一次檢查點的代幣（如 `ERC20Votes`）在已寫過檢查點的區塊上估算偏低，連續兩塊發交易時請預留 1.7 倍 gas 餘量 |
| 首次 `CREATE` 撞地址 | 從未發過簽名交易的新地址若首次 `CREATE` 部署撞上已有地址，失敗不會增加 nonce。先用該地址發一筆普通交易推進 nonce 即可 |

## 完整範例

部署合約、透過 `0x0802` 轉帳以及提取到 Substrate 帳戶的 Hardhat、Foundry、ethers v6 與 web3 v4 範例都在 numen 儲存庫的 [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) 下。本機跑範例時需同時啟動開發節點與 `eth-rpc`。

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

範例使用的是該目錄文件列出的預儲值以太坊開發帳戶。那些私鑰是公開的，絕不要在主網或測試網上使用。

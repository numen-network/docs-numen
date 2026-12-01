---
title: Hardhat 与 Foundry
description: 把以太坊工具链指向 Numen，在 Sourcify 验证合约，并把原生 NUMN 当 ERC20 用。
sidebar:
  order: 3
---

Numen 基于 `pallet-revive` 运行完整的 EVM。公共 RPC 在与 Substrate 相同的 URL 上提供 Ethereum 命名空间，以太坊工具只要加一条网络配置就行。两个网络的链 ID 和端点见[资源](/zh-cn/start/resources/)页。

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

## 验证合约源码

Numen 主网（`32026`）与测试网（`320261`）均已收录进 [Sourcify](https://sourcify.dev)。按 [Sourcify 验证指南](https://docs.sourcify.dev/docs/how-to-verify/)用 Hardhat、Foundry 或网页提交验证后，[浏览器](https://explorer.numen-network.org)会在对应合约页或代币页的 **Contract** 标签页下自动展示高亮源码。

## 原生 NUMN 作为 ERC20

原生币在 `0x0000000000000000000000000000000000000802` 暴露标准 ERC20 接口（`name`、`symbol`、`decimals`、`totalSupply`、`balanceOf`、`transfer`、`transferFrom`、`approve` 和 `allowance`），直通 balances pallet。合约可直接通过它划转原生 NUMN，无需包装代币。`balanceOf` 与同一账户的 `eth_getBalance` 相等，`totalSupply` 等于链上原生总发行量。

同一个合约还提供 WETH9 风格的 `deposit()`（原额退回 `msg.value`，净余额不变并发出 `Deposit` 日志）、EIP-2612 离线授权 `permit`（含 `permit`、`nonces` 和 `DOMAIN_SEPARATOR`），以及把 NUMN [转到 Substrate 账户](/zh-cn/wallet/transfer/#从-evm-扩展账户转账-numn)的 `withdraw(bytes32 dest, uint256 amount)`。

标准以太坊预编译合约位于 `0x1` 到 `0x8`，为以太坊编译的字节码原样可用。

## Gas、手续费与存储押金

EVM 交易与 Substrate 交易共用同一个拥堵费率乘数，费率锚定在 1000 gwei 并按比例换算，使单笔原生转账保持在 21,000 gas 以内。单笔交易上限为 16,777,216 gas（EIP-7825）。

部署合约字节码和写入新存储槽会按字节数与条目数锁定可退还的 NUMN 存储押金。首次部署体积较大的新合约（16 到 24 KB）约需 4.4 到 6.2 NUMN，复用链上已有字节码则低得多。如果一笔调用释放了存储，且退回的押金超过执行手续费，交易回执里的 `gasUsed` 会记为 `0`。

## RPC 与执行注意事项

| 项目 | Numen 上的行为 |
| --- | --- |
| `eth_getLogs` | 单次最多扫描 1,024 个区块，最多返回 10,000 条日志。超过 10,000 条会直接截断且不报错，密集区间请缩小区块跨度分页拉取 |
| `eth_subscribe` | 支持 `newHeads` 与 `logs`（`logs` 在 GRANDPA 终局时推送）。不提供过滤器轮询（`eth_newFilter`、`eth_getFilterChanges`）、`newPendingTransactions`、`txpool_*` 和 `trace_*` |
| 本地测试 RPC | Numen 节点不支持 `evm_snapshot`、`evm_increaseTime` 以及 Hardhat `loadFixture` 等本地测试助手。依赖这些方法的单测放在 Hardhat Network 或 Foundry Anvil 上跑 |
| Substrate 合约调用 | 用 Substrate `nu…` 密钥签发的合约调用不生成以太坊交易回执。第三方 EVM 索引器看不到这类调用，Numen 浏览器则会正常索引其日志和代币转账 |
| 带 `gas` 的 `eth_call` | `eth_call` 显式传入 `gas` 字段时会检查 `from` 余额不少于 `gas` 乘基础费。用无余额地址做只读试跑时不要传 `gas` |
| 按块写检查点的代币 | `eth_estimateGas` 在最新块上试跑。每块写一次检查点的代币（如 `ERC20Votes`）在已写过检查点的区块上估算偏低，连续两块发交易时请预留 1.7 倍 gas 余量 |
| 首次 `CREATE` 撞地址 | 从未发过签名交易的新地址若首次 `CREATE` 部署撞上已有地址，失败不会增加 nonce。先用该地址发一笔普通交易推进 nonce 即可 |

## 完整示例

部署合约、通过 `0x0802` 转账以及提取到 Substrate 账户的 Hardhat、Foundry、ethers v6 与 web3 v4 示例都在 numen 仓库的 [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) 下。本地跑示例时需同时启动开发节点与 `eth-rpc`。

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

示例使用的是该目录文档列出的预充值以太坊开发账户。那些私钥是公开的，绝不要在主网或测试网上使用。

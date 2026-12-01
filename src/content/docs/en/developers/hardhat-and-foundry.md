---
title: Hardhat and Foundry
description: Point Ethereum tooling at Numen, verify contracts on Sourcify and treat native NUMN as an ERC20.
sidebar:
  order: 3
---

Numen runs a full EVM on `pallet-revive`. The public RPC serves the Ethereum namespace on the same URL as the Substrate one, so Ethereum tools only need a network entry. Chain IDs and endpoints for both networks are on the [Resources](/en/start/resources/) page.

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

## Verify contract source

Numen mainnet (`32026`) and testnet (`320261`) are both registered on [Sourcify](https://sourcify.dev). Verify with Hardhat, Foundry or the web UI by following the [Sourcify verification guide](https://docs.sourcify.dev/docs/how-to-verify/). Once Sourcify matches your source, the [explorer](https://explorer.numen-network.org) displays the highlighted contract files automatically under the **Contract** tab on the contract or token page.

## Native NUMN as an ERC20

The native coin is exposed at `0x0000000000000000000000000000000000000802` with the standard ERC20 interface (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` and `allowance`), routed straight to the balances pallet. Contracts move native NUMN through it without a wrapped token. `balanceOf` matches `eth_getBalance` for the same account, and `totalSupply` matches native total issuance.

The same contract adds WETH9-style `deposit()` (refunding `msg.value` so net balance stays unchanged while emitting `Deposit`) and EIP-2612 `permit` (`permit`, `nonces` and `DOMAIN_SEPARATOR`). It also exposes `withdraw(bytes32 dest, uint256 amount)` to [move NUMN to a Substrate account](/en/wallet/transfer/#send-numn-from-an-evm-extension-account).

Standard Ethereum precompiles sit at `0x1` to `0x8`, so bytecode compiled for Ethereum works unchanged.

## Gas, fees and storage deposits

EVM and Substrate transactions share one congestion fee multiplier, anchored at 1000 gwei and scaled so a native transfer stays within 21,000 gas. A single transaction caps at 16,777,216 gas (EIP-7825).

Deploying bytecode and writing new contract storage lock refundable NUMN deposits sized by byte and trie item count. Deploying a large fresh contract (16 to 24 KB) takes roughly 4.4 to 6.2 NUMN when its code isn't on chain yet, and much less when reusing existing code. When a call frees enough storage that the refunded deposit exceeds the execution fee, the receipt reports `gasUsed` as `0`.

## RPC and execution notes

| Item | Behavior on Numen |
| --- | --- |
| `eth_getLogs` | Scans at most 1,024 blocks per call and returns at most 10,000 logs. Results past 10,000 logs truncate without an error, so page busy ranges in smaller block windows |
| `eth_subscribe` | Supports `newHeads` and `logs` (`logs` pushes at GRANDPA finality). Filter polling (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` and `trace_*` aren't offered |
| Local test RPCs | Dev helpers such as `evm_snapshot`, `evm_increaseTime` and Hardhat `loadFixture` aren't supported on a Numen node. Run unit tests that need them on Hardhat Network or Foundry Anvil |
| Substrate contract calls | Calls signed by a Substrate `nu…` key don't produce Ethereum transaction receipts. Third-party EVM indexers won't see them, while the Numen explorer indexes their logs and token transfers |
| `eth_call` with `gas` | Passing an explicit `gas` field in `eth_call` checks that `from` holds at least `gas` times the base fee. Omit `gas` on dry runs from unfunded addresses |
| Per-block checkpoint gas | `eth_estimateGas` runs on the latest block. Tokens that write one checkpoint per block (such as `ERC20Votes`) estimate lower when that block already has a checkpoint. Add a 1.7x gas buffer when sending in consecutive blocks |
| First `CREATE` collision | If an address that has never signed a transaction hits an existing address on a `CREATE` deployment, the failed create doesn't advance its nonce. Send one regular transaction from that address first |

## Worked examples

Hardhat, Foundry, ethers v6 and web3 v4 setups that deploy a contract, transfer through `0x0802` and withdraw to a Substrate account live in the numen repo under [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling). Start a local dev node paired with `eth-rpc` to run them.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

The examples use the pre-funded Ethereum dev accounts documented in that directory. Those keys are public, never use them on mainnet or testnet.

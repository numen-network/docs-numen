---
title: Mining node RPC
description: Mining node JSON-RPC methods and seal encoding.
sidebar:
  order: 4
---

| Method | Role |
| --- | --- |
| `mining_getTask` | Returns the current task |
| `mining_subscribeTask` | Pushes a fresh task whenever it changes, about once a second |
| `mining_submitSeal(preHash, seal)` | Imports a seal found for `preHash`, returns `true` once the block is in |

A task carries four fields.

| Field | Meaning |
| --- | --- |
| `preHash` | Block pre-hash the seal is mined against. It already commits to the miner address through the pre-runtime digest |
| `difficulty` | Target the work has to satisfy |
| `miner` | Payout address, in SS58 |
| `protocol` | `poscan-v1`, the algorithm, resolution and quantization the seal must follow |

A submission for a `preHash` the chain head has moved past returns `false`. Before the first task is built the node answers with error code `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

A seal is the SCALE encoding of a nonce and the work it produced.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

The node decodes it, reruns the scan for that nonce, and checks that the work matches and clears the difficulty. A wrong work value costs you the block and nothing else. Mining drift never causes a fork.

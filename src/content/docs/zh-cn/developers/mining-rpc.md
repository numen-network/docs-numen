---
title: 挖矿节点 RPC
description: 挖矿节点 JSON-RPC 方法与 Seal 编码说明。
sidebar:
  order: 4
---

| 方法                               | 作用                                                |
| ---------------------------------- | --------------------------------------------------- |
| `mining_getTask`                   | 返回当前任务                                        |
| `mining_subscribeTask`             | 任务一变就推送新任务，大约每秒一次                  |
| `mining_submitSeal(preHash, seal)` | 导入为 `preHash` 找到的 seal，区块入链后返回 `true` |

一个任务带四个字段。

| 字段         | 含义                                                        |
| ------------ | ----------------------------------------------------------- |
| `preHash`    | 待挖区块的预哈希，已通过 pre-runtime 摘要绑定矿工收款地址   |
| `difficulty` | 工作量需达到的难度目标                                      |
| `miner`      | 收款地址，SS58 格式                                         |
| `protocol`   | `poscan-v1`，seal 必须遵守的算法、分辨率与量化方案          |

若提交时链头已跨过该 `preHash`（任务已过期），接口返回 `false`。第一个任务构建出来之前，节点返回错误码 `9001`。

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

Seal 由随机数 `nonce` 与其算出的工作量哈希 `work` 按 SCALE 格式编码而成。

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

节点解码后对该 `nonce` 重跑扫描，校验 `work` 一致且达到难度目标。`work` 不一致只会让该次提交被拒，算力端计算偏差不会导致链分叉。

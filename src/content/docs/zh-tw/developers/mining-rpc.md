---
title: 挖礦節點 RPC
description: 挖礦節點 JSON-RPC 方法與 Seal 編碼說明。
sidebar:
  order: 4
---

| 方法                               | 作用                                                |
| ---------------------------------- | --------------------------------------------------- |
| `mining_getTask`                   | 回傳當前任務                                        |
| `mining_subscribeTask`             | 任務一變就推送新任務，大約每秒一次                  |
| `mining_submitSeal(preHash, seal)` | 匯入為 `preHash` 找到的 seal，區塊入鏈後回傳 `true` |

一個任務帶四個欄位。

| 欄位         | 含義                                                        |
| ------------ | ----------------------------------------------------------- |
| `preHash`    | 待挖區塊的預雜湊，已透過 pre-runtime 摘要綁定礦工收款地址   |
| `difficulty` | 工作量需達到的難度目標                                      |
| `miner`      | 收款地址，SS58 格式                                         |
| `protocol`   | `poscan-v1`，seal 必須遵守的演算法、解析度與量化方案        |

若提交時鏈頭已跨過該 `preHash`（任務已過期），介面回傳 `false`。第一個任務建構出來之前，節點回傳錯誤碼 `9001`。

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

Seal 由隨機數 `nonce` 與其算出的工作量雜湊 `work` 按 SCALE 格式編碼而成。

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

節點解碼後對該 `nonce` 重跑掃描，校驗 `work` 一致且達到難度目標。`work` 不一致只會讓該次提交被拒，算力端計算偏差不會導致鏈分叉。

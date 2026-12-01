---
title: 채굴 노드 RPC
description: 채굴 노드 JSON-RPC 메서드 및 Seal 인코딩 명세.
sidebar:
  order: 4
---

| 메서드 | 역할 |
| --- | --- |
| `mining_getTask` | 현재 채굴 작업을 반환 |
| `mining_subscribeTask` | 작업이 바뀔 때마다 약 1초 간격으로 새 작업을 푸시 |
| `mining_submitSeal(preHash, seal)` | `preHash`에 대해 찾은 seal을 제출하고 블록이 체인에 반영되면 `true`를 반환 |

하나의 작업은 네 개의 필드로 구성됩니다.

| 필드 | 의미 |
| --- | --- |
| `preHash` | seal을 채굴할 대상 블록의 사전 해시(Pre-hash)이며 pre-runtime 다이제스트를 통해 이미 채굴자 보상 주소가 커밋되어 있음 |
| `difficulty` | 작업 증명이 충족해야 하는 목표 난이도 |
| `miner` | SS58 형식의 보상 수령 주소 |
| `protocol` | seal이 따라야 하는 알고리즘, 해상도 및 양자화 방식을 지정하는 `poscan-v1` |

제출 시점에 체인 헤드가 이미 해당 `preHash`를 지나갔다면 `false`를 반환합니다. 첫 번째 작업이 생성되기 전에는 노드가 오류 코드 `9001`을 반환합니다.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

Seal은 논스(`nonce`)와 그로부터 산출된 작업 증명 해시(`work`)를 SCALE 형식으로 인코딩한 값입니다.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

노드는 이를 디코딩한 뒤 해당 `nonce`로 스캔을 다시 실행해 `work` 값이 일치하고 목표 난이도를 충족하는지 검증합니다. 잘못된 `work` 값을 제출하면 해당 블록만 거부될 뿐 다른 불이익은 없으며, 채굴기 측의 연산 오차로 인해 체인 포크가 발생하지는 않습니다.

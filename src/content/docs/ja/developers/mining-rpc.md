---
title: マイニングノード RPC
description: マイニングノードの JSON-RPC メソッドと Seal のエンコーディング仕様。
sidebar:
  order: 4
---

| メソッド | 役割 |
| --- | --- |
| `mining_getTask` | 現在のマイニングタスクを返す |
| `mining_subscribeTask` | タスクが更新されるたびに新しいタスクをプッシュ配信する（約 1 秒間隔） |
| `mining_submitSeal(preHash, seal)` | `preHash` に対して発見した seal をインポートし、ブロックが取り込まれると `true` を返す |

1 つのタスクには 4 つのフィールドが含まれます。

| フィールド | 意味 |
| --- | --- |
| `preHash` | seal の採掘対象となるブロックのプレハッシュ（pre-runtime ダイジェストを通じてマイナーのアドレスがすでにコミットされている） |
| `difficulty` | ワークが満たすべき難易度ターゲット |
| `miner` | SS58 形式の報酬受取アドレス |
| `protocol` | `poscan-v1`（seal が従うべきアルゴリズム、解像度、および量子化方式） |

チェーン先端がすでに先へ進んだ古い `preHash` に対して提出した場合は `false` が返ります。最初のタスクが構築される前は、ノードはエラーコード `9001` を返します。

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

Seal は `nonce` とそこから生成された `work` を SCALE エンコードしたデータです。

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

ノードは Seal をデコードしてその `nonce` に対するスキャンを再実行し、`work` が一致しかつ難易度ターゲットをクリアしているかを検証します。誤った `work` 値を送信してもそのブロックが無効になるだけで、マイニング側の計算誤差によってチェーンがフォークすることはありません。

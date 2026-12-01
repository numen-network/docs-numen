---
title: Madencilik düğümü RPC
description: Madencilik düğümü JSON-RPC metotları ve seal kodlaması.
sidebar:
  order: 4
---

| Metot | İşlev |
| --- | --- |
| `mining_getTask` | Mevcut görevi döndürür |
| `mining_subscribeTask` | Görev her değiştiğinde, yaklaşık saniyede bir yeni görevi gönderir |
| `mining_submitSeal(preHash, seal)` | `preHash` için bulunan bir seal değerini içe aktarır, blok zincire girdiğinde `true` döndürür |

Bir görev dört alan taşır.

| Alan | Anlamı |
| --- | --- |
| `preHash` | Seal değerinin kendisine karşı kazıldığı blok ön özeti (pre-hash). Pre-runtime özeti aracılığıyla madenci adresini halihazırda bağlar |
| `difficulty` | İş kanıtının karşılaması gereken zorluk hedefi |
| `miner` | SS58 biçiminde ödeme adresi |
| `protocol` | `poscan-v1`, seal değerinin uyması gereken algoritma, çözünürlük ve nicemleme şeması |

Zincir ucunun geride bıraktığı bir `preHash` için yapılan gönderim `false` döndürür. İlk görev oluşturulmadan önce düğüm `9001` hata koduyla yanıt verir.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

Bir seal, bir `nonce` değerinin ve ürettiği `work` iş özetinin SCALE kodlamasıdır.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Düğüm bu veriyi çözümler, ilgili `nonce` için taramayı yeniden çalıştırır ve `work` değerinin eşleşip zorluk hedefini geçtiğini kontrol eder. Yanlış bir `work` değeri yalnızca o bloğu kaybetmenize yol açar. Madenci tarafındaki hesaplama sapmaları asla zincir çatallanmasına neden olmaz.

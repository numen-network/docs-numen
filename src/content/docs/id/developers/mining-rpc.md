---
title: RPC Node Mining
description: Metode JSON-RPC node mining dan encoding seal.
sidebar:
  order: 4
---

| Metode | Peran |
| --- | --- |
| `mining_getTask` | Mengembalikan task saat ini |
| `mining_subscribeTask` | Mendorong task baru setiap kali berubah, sekitar sekali per detik |
| `mining_submitSeal(preHash, seal)` | Mengimpor seal yang ditemukan untuk `preHash`, mengembalikan `true` setelah block masuk |

Sebuah task membawa empat field.

| Field | Arti |
| --- | --- |
| `preHash` | Pre-hash block yang menjadi target mining seal. Ia sudah meng-commit alamat miner melalui pre-runtime digest |
| `difficulty` | Target yang harus dipenuhi oleh work |
| `miner` | Alamat payout, dalam SS58 |
| `protocol` | `poscan-v1`, algoritma, resolusi, dan kuantisasi yang harus diikuti seal |

Submission untuk `preHash` yang sudah dilewati oleh chain head mengembalikan `false`. Sebelum task pertama dibangun, node menjawab dengan kode error `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

Seal adalah encoding SCALE dari sebuah nonce dan work yang dihasilkannya.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Node mendekodekannya, menjalankan ulang scan untuk nonce tersebut, dan memeriksa bahwa work cocok dan melampaui difficulty. Nilai work yang salah hanya membuat Anda kehilangan block dan tidak ada yang lain. Drift mining tidak pernah menyebabkan fork.

---
title: "RPC těžebního uzlu"
description: "Metody JSON-RPC těžebního uzlu a kódování pečeti bloku."
sidebar:
  order: 4
---

| Metoda | Účel |
| --- | --- |
| `mining_getTask` | Vrátí aktuální úlohu |
| `mining_subscribeTask` | Při každé změně odešle novou úlohu, přibližně jednou za sekundu |
| `mining_submitSeal(preHash, seal)` | Přijme pečeť nalezenou pro `preHash` a po importu bloku vrátí `true` |

Úloha má čtyři pole.

| Pole | Význam |
| --- | --- |
| `preHash` | Předběžný hash bloku, pro který těžař hledá pečeť. Už zahrnuje adresu těžaře prostřednictvím záznamu v digestu před spuštěním runtime |
| `difficulty` | Cílová obtížnost, které musí výsledek práce vyhovět |
| `miner` | Adresa pro výplatu odměny ve formátu SS58 |
| `protocol` | Protokol `poscan-v1` určuje algoritmus, rozlišení a kvantizaci pro vytvoření pečeti |

Pokud se špička řetězce mezitím posunula a odevzdáte výsledek pro zastaralý `preHash`, uzel vrátí `false`. Dokud nevytvoří první úlohu, odpovídá chybovým kódem `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Pečeť bloku

Pečeť obsahuje nonce a výsledek práce pro tento nonce, zakódované pomocí SCALE.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Uzel pečeť dekóduje, zopakuje skenování se stejným nonce a ověří, že se výsledek shoduje a splňuje požadovanou obtížnost. Při nesprávném výsledku přijdete jen o daný blok. Odchylky při těžbě nikdy nerozvětví řetězec.

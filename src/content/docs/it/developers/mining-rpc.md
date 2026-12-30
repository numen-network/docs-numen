---
title: "RPC del nodo di mining"
description: "Metodi JSON-RPC del nodo di mining e codifica del sigillo del blocco."
sidebar:
  order: 4
---

| Metodo | Funzione |
| --- | --- |
| `mining_getTask` | Restituisce il compito corrente |
| `mining_subscribeTask` | Invia un nuovo compito a ogni variazione, circa una volta al secondo |
| `mining_submitSeal(preHash, seal)` | Acquisisce il sigillo trovato per `preHash` e restituisce `true` quando il blocco è stato importato |

Ogni compito contiene quattro campi.

| Campo | Significato |
| --- | --- |
| `preHash` | Hash preliminare del blocco per cui cercare il sigillo. Tiene già conto dell’indirizzo del miner tramite il digest pre-runtime |
| `difficulty` | Soglia di difficoltà che il risultato del lavoro deve soddisfare |
| `miner` | Indirizzo di accredito della ricompensa in formato SS58 |
| `protocol` | Il protocollo `poscan-v1` definisce l’algoritmo, la risoluzione e la quantizzazione da usare per il sigillo |

Se la blockchain è già avanzata e invii un sigillo per un `preHash` superato, il nodo restituisce `false`. Prima che il primo compito sia pronto, il nodo risponde con il codice di errore `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Sigillo del blocco

Il sigillo contiene il nonce e il risultato del lavoro ottenuto con quel nonce, codificati in SCALE.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Il nodo decodifica il sigillo, ripete la scansione con lo stesso nonce e verifica che il risultato coincida e soddisfi la difficoltà richiesta. Se il valore è errato, perdi solo quel blocco. Le divergenze nei calcoli di mining non provocano mai una biforcazione della blockchain.

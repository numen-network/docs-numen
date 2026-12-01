---
title: Mining-Node-RPC
description: JSON-RPC-Methoden des Mining-Nodes und Kodierung des Seals.
sidebar:
  order: 4
---

| Methode | Funktion |
| --- | --- |
| `mining_getTask` | Gibt die aktuelle Mining-Aufgabe zurück |
| `mining_subscribeTask` | Sendet bei jeder Änderung eine neue Aufgabe, etwa einmal pro Sekunde |
| `mining_submitSeal(preHash, seal)` | Importiert ein für `preHash` gefundenes Seal und gibt `true` zurück, sobald der Block übernommen wurde |

Eine Aufgabe umfasst vier Felder.

| Feld | Bedeutung |
| --- | --- |
| `preHash` | Vorab-Hash des Blocks, für den das Seal berechnet wird. Über den Pre-Runtime-Digest ist darin bereits die Auszahlungsadresse des Miners fest verankert |
| `difficulty` | Zielschwierigkeit, die der Arbeitsnachweis erreichen muss |
| `miner` | Auszahlungsadresse im SS58-Format |
| `protocol` | `poscan-v1`, gibt Algorithmus, Auflösung und Quantisierung vor, denen das Seal folgen muss |

Wird ein Ergebnis für einen `preHash` eingereicht, über den die Chain-Spitze bereits hinausgewachsen ist, gibt der Aufruf `false` zurück. Bevor die erste Aufgabe nach dem Start erstellt wurde, antwortet der Node mit dem Fehlercode `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Seal

Ein Seal besteht aus der SCALE-Kodierung einer Nonce und dem daraus berechneten Arbeitsnachweis (`work`).

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Der Node dekodiert das Seal, führt den Scan für diese Nonce erneut aus und prüft, ob der berechnete Wert mit `work` übereinstimmt und die geforderte Schwierigkeit erfüllt. Ein abweichender `work`-Wert führt lediglich dazu, dass der Block abgelehnt wird. Rechenabweichungen auf dem Miner lösen niemals einen Chain-Fork aus.

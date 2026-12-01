---
title: RPC del nodo de minería
description: Métodos JSON-RPC del nodo de minería y codificación del sello (Seal).
sidebar:
  order: 4
---

| Método | Función |
| --- | --- |
| `mining_getTask` | Devuelve la tarea actual |
| `mining_subscribeTask` | Envía una tarea nueva cada vez que cambia, aproximadamente una vez por segundo |
| `mining_submitSeal(preHash, seal)` | Importa un sello encontrado para `preHash` y devuelve `true` cuando el bloque entra en la cadena |

Cada tarea contiene cuatro campos.

| Campo | Significado |
| --- | --- |
| `preHash` | Pre-hash del bloque sobre el que se mina el sello. Ya compromete la dirección del minero mediante el resumen pre-runtime |
| `difficulty` | Objetivo de dificultad que debe alcanzar el trabajo |
| `miner` | Dirección de cobro en formato SS58 |
| `protocol` | `poscan-v1`, que define el algoritmo, la resolución y la cuantización que debe seguir el sello |

Si se envía una solución para un `preHash` que la punta de la cadena ya ha dejado atrás, el método devuelve `false`. Antes de que se construya la primera tarea, el nodo responde con el código de error `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Sello (Seal)

Un sello es la codificación SCALE de un `nonce` y del hash de trabajo `work` que produjo.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

El nodo lo decodifica, vuelve a ejecutar el escaneo para ese `nonce` y comprueba que el resultado `work` coincida y supere la dificultad exigida. Un valor `work` incorrecto solo hace que se descarte ese bloque sin mayor consecuencia. Las desviaciones de cálculo durante el minado nunca provocan una bifurcación de la cadena.

---
title: "RPC do nó de mineração"
description: "Métodos JSON-RPC do nó de mineração e codificação do selo do bloco."
sidebar:
  order: 4
---

| Método | Função |
| --- | --- |
| `mining_getTask` | Retorna a tarefa atual |
| `mining_subscribeTask` | Envia uma nova tarefa a cada mudança, cerca de uma vez por segundo |
| `mining_submitSeal(preHash, seal)` | Recebe o selo encontrado para `preHash` e retorna `true` assim que o bloco é importado |

Cada tarefa tem quatro campos.

| Campo | Significado |
| --- | --- |
| `preHash` | Hash preliminar do bloco usado para buscar o selo. Já incorpora o endereço do minerador por meio do digest pré-runtime |
| `difficulty` | Meta de dificuldade que o resultado do trabalho precisa atingir |
| `miner` | Endereço de recebimento da recompensa no formato SS58 |
| `protocol` | O protocolo `poscan-v1` define o algoritmo, a resolução e a quantização que o selo deve seguir |

Se a ponta da cadeia já avançou, o envio de um selo para um `preHash` desatualizado retorna `false`. Antes de gerar a primeira tarefa, o nó responde com o código de erro `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Selo do bloco

O selo contém um nonce e o resultado do trabalho produzido com esse nonce, ambos codificados em SCALE.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

O nó decodifica o selo, repete a varredura com o mesmo nonce e verifica se o resultado coincide com o valor enviado e atinge a dificuldade exigida. Se o resultado estiver errado, você perde apenas aquele bloco. Divergências no cálculo da mineração nunca causam uma bifurcação da cadeia.

---
title: RPC du nœud de minage
description: Méthodes JSON-RPC du nœud de minage et encodage du sceau.
sidebar:
  order: 4
---

| Méthode | Rôle |
| --- | --- |
| `mining_getTask` | Renvoie la tâche en cours |
| `mining_subscribeTask` | Pousse une nouvelle tâche dès qu'elle change, environ une fois par seconde |
| `mining_submitSeal(preHash, seal)` | Importe un sceau trouvé pour `preHash` et renvoie `true` une fois le bloc intégré |

Une tâche comporte quatre champs.

| Champ | Signification |
| --- | --- |
| `preHash` | Pré-hachage du bloc sur lequel porte le minage. Il engage déjà l'adresse du mineur via le condensat pre-runtime |
| `difficulty` | Cible de difficulté que le travail doit atteindre |
| `miner` | Adresse de paiement au format SS58 |
| `protocol` | `poscan-v1`, qui fixe l'algorithme, la résolution et la quantification que le sceau doit respecter |

Une soumission portant sur un `preHash` déjà dépassé par la tête de chaîne renvoie `false`. Avant la construction de la première tâche, le nœud répond avec le code d'erreur `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Sceau

Un sceau (`Seal`) est l'encodage SCALE d'un `nonce` et de la valeur de travail `work` qu'il a produite.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Le nœud le décode, relance le scan pour ce `nonce` et vérifie que la valeur `work` correspond et franchit la cible de difficulté. Une valeur `work` erronée vous fait uniquement perdre le bloc. Une dérive de calcul côté mineur ne provoque jamais de fork.

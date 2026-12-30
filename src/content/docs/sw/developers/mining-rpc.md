---
title: "RPC ya nodi ya uchimbaji"
description: "Mbinu za JSON-RPC za nodi ya uchimbaji na usimbaji wa muhuri wa kitalu."
sidebar:
  order: 4
---

| Mbinu | Kazi yake |
| --- | --- |
| `mining_getTask` | Hurejesha kazi ya sasa |
| `mining_subscribeTask` | Hutuma kazi mpya kila kazi inapobadilika, takribani mara moja kwa sekunde |
| `mining_submitSeal(preHash, seal)` | Hupokea muhuri uliopatikana kwa `preHash` na kurejesha `true` baada ya kitalu kuingizwa |

Kila kazi ina sehemu nne.

| Sehemu | Maana |
| --- | --- |
| `preHash` | Hashi ya awali ya kitalu inayotumika kutafuta muhuri. Tayari imefungamanishwa na anwani ya mchimbaji kupitia muhtasari wa kabla ya runtime |
| `difficulty` | Kiwango cha ugumu ambacho matokeo ya kazi lazima yakidhi |
| `miner` | Anwani ya kupokea zawadi katika muundo wa SS58 |
| `protocol` | Itifaki ya `poscan-v1` hubainisha algoriti, kiwango cha utambuzi wa maelezo na ugawaji wa thamani katika viwango maalumu wakati wa kuunda muhuri |

Ukituma matokeo ya `preHash` iliyopitwa na wakati baada ya mnyororo kusonga mbele, nodi hurejesha `false`. Kabla ya kuandaa kazi ya kwanza, nodi hujibu kwa msimbo wa hitilafu `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Muhuri wa kitalu

Muhuri una nonce na matokeo ya kazi iliyofanywa kwa nonce hiyo. Vyote husimbwa kwa SCALE.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Nodi husimbua muhuri, hurudia uchanganuzi kwa nonce hiyohiyo na kuthibitisha kuwa matokeo yanafanana na yaliyotumwa na yanakidhi kiwango cha ugumu. Ukituma matokeo yasiyo sahihi, unapoteza kitalu hicho pekee. Tofauti za hesabu za uchimbaji hazisababishi kamwe mnyororo kugawanyika.

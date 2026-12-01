---
title: RPC węzła wydobywczego
description: Metody JSON-RPC węzła wydobywczego oraz kodowanie pieczęci (seal).
sidebar:
  order: 4
---

| Metoda | Rola |
| --- | --- |
| `mining_getTask` | Zwraca bieżące zadanie wydobywcze |
| `mining_subscribeTask` | Wysyła nowe zadanie za każdym razem, gdy ulegnie ono zmianie, mniej więcej raz na sekundę |
| `mining_submitSeal(preHash, seal)` | Importuje pieczęć (seal) znalezioną dla danego `preHash`, zwraca `true` po przyjęciu bloku |

Zadanie zawiera cztery pola.

| Pole | Znaczenie |
| --- | --- |
| `preHash` | Pre-hash bloku, dla którego kopana jest pieczęć. Zawiera już zobowiązanie do adresu górnika poprzez pre-runtime digest |
| `difficulty` | Cel trudności, który musi spełnić obliczony dowód pracy |
| `miner` | Adres wypłaty w formacie SS58 |
| `protocol` | `poscan-v1`, określa algorytm, rozdzielczość oraz kwantyzację wymagane dla pieczęci |

Wysłanie rozwiązania dla wartości `preHash`, którą czubek łańcucha zdążył już minąć, zwraca `false`. Zanim powstanie pierwsze zadanie, węzeł odpowiada kodem błędu `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Pieczęć (Seal)

Pieczęć to zakodowana w formacie SCALE wartość nonce oraz wygenerowany przez nią wynik pracy.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Węzeł dekoduje pieczęć, ponownie uruchamia skanowanie dla podanego nonce i sprawdza, czy wynik pracy się zgadza oraz czy spełnia wymaganą trudność. Błędna wartość pracy powoduje jedynie utratę danego bloku i nic więcej. Rozbieżność w obliczeniach górnika nigdy nie powoduje rozwidlenia łańcucha (forka).

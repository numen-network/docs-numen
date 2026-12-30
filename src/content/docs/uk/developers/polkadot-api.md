---
title: "Polkadot API"
description: "Доступ до всіх палет, викликів і констант із перевіркою типів у TypeScript."
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) створює дескриптори TypeScript з актуальних метаданих блокчейну. Код отримує повні типи для кожної палети, елемента сховища, виклику й константи. Ліміти витрат, розміри депозитів, рядок протоколу PoScan і адресу прекомпільованого контракту ERC20 можна зчитувати прямо з блокчейну, не фіксуючи їх у коді.

## Створення дескрипторів

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

Команда `papi add` записує мережу під ключем `numen` у файл `.papi/polkadot-api.json` і на основі цього запису створює пакет `@polkadot-api/descriptors`. Після оновлення середовища виконання знову запустіть `npx papi`, щоб оновити дескриптори.

## Підключення

```ts
import { createClient } from "polkadot-api";
import { getWsProvider } from "polkadot-api/ws";
import { numen } from "@polkadot-api/descriptors";

const client = createClient(getWsProvider("wss://rpc.numen-network.org"));
const api = client.getTypedApi(numen);

const { data } = await api.query.System.Account.getValue(address);
console.log(data.free);

const protocol = await api.constants.Poscan.Protocol();
const caps = await api.constants.Origins.SpendCaps();
```

Для одноразового читання зі сховища використовуйте `getValue`, для відстеження змін у реальному часі `watchValue`, а для отримання всіх пар ключів і значень `getEntries`. Створіть виклик за допомогою `api.tx.Balances.transfer_keep_alive({ dest, value })` і підпишіть його будь-яким засобом підпису PAPI. Через `polkadot-api/pjs-signer` можна також скористатися розширенням, сумісним із polkadot-js.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) підключається до публічного RPC без налаштувань. У розділі Developer доступні всі екстринсики й елементи сховища.

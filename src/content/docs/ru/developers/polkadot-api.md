---
title: Polkadot API
description: Типизированный доступ к каждому паллету, вызову и константе из TypeScript.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) генерирует TypeScript-дескрипторы напрямую из актуальных метаданных сети. Ваш код получает полную типизацию для каждого паллета, элемента хранилища, вызова и константы. Лимиты расходования казначейства, размеры депозитов, строка протокола PoScan и адрес прекомпайла ERC20 берутся прямо из блокчейна без хардкода.

## Генерация дескрипторов

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

Команда `papi add` записывает сеть под ключом `numen` в файл `.papi/polkadot-api.json` и генерирует на его основе пакет `@polkadot-api/descriptors`. После обновления рантайма сети повторно выполните `npx papi`, чтобы обновить типы.

## Подключение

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

Для чтения хранилища используйте `getValue` для разового запроса, `watchValue` для подписки на поток изменений и `getEntries` для выгрузки всей мапы целиком. Транзакции собираются через `api.tx.Balances.transfer_keep_alive({ dest, value })` и подписываются любым подписантом PAPI, включая браузерные расширения формата polkadot-js через `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) подключается к публичному RPC без предварительной настройки и открывает доступ ко всем экстринсикам и элементам хранилища в разделе Developer.

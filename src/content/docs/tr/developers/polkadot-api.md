---
title: Polkadot API
description: TypeScript üzerinden her palete, çağrıya ve sabite tam tipli erişim.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) zincirin canlı üstverisinden TypeScript tanımlayıcıları üretir. Kodunuz her palet, depolama öğesi, çağrı ve sabit için tam tip desteğine sahip olur. Harcama üst sınırları, depozitolar, PoScan protokol dizgesi ve ERC20 ön derleme adresi koda sabit yazılmak yerine doğrudan zincirden okunur.

## Tanımlayıcıları üretme

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` komutu zinciri `.papi/polkadot-api.json` içine `numen` anahtarıyla kaydeder ve buradan `@polkadot-api/descriptors` paketini üretir. Bir çalışma zamanı yükseltmesinden sonra tanımlayıcıları yenilemek için `npx papi` komutunu tekrar çalıştırın.

## Bağlanma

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

Depolama okumalarında tek seferlik okuma için `getValue`, canlı akış için `watchValue` ve tüm haritayı çekmek için `getEntries` kullanılır. Çağrılar `api.tx.Balances.transfer_keep_alive({ dest, value })` ile oluşturulur ve `polkadot-api/pjs-signer` üzerinden bağlanan polkadot-js tarzı bir tarayıcı uzantısı dahil herhangi bir PAPI imzalayıcısı ile imzalanır.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) herhangi bir kurulum gerektirmeden genel RPC uç noktasına bağlanır ve Developer menüsü altında tüm extrinsic çağrılarını ve depolama öğelerini sunar.

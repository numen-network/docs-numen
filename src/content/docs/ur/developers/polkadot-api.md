---
title: "Polkadot API"
description: "TypeScript میں ٹائپ کی جانچ کے ساتھ ہر پیلٹ، کال اور مستقل قدر تک رسائی حاصل کریں۔"
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) چین کے موجودہ میٹا ڈیٹا سے TypeScript ڈسکرپٹر بناتی ہے۔ اس طرح کوڈ میں ہر پیلٹ، اسٹوریج کی ہر مد، ہر کال اور مستقل قدر کی ٹائپ کی مکمل تفصیل ملتی ہے۔ خرچ کی بالائی حدیں، ضمانت کی رقم، PoScan پروٹوکول کی سٹرنگ اور ERC20 پری کمپائل کا پتا براہ راست چین سے ملتے ہیں۔ انہیں کوڈ میں مستقل طور پر لکھنے کی ضرورت نہیں۔

## ڈسکرپٹر بنائیں

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

کمانڈ `papi add` چین کا اندراج `numen` کی کلید کے تحت `.papi/polkadot-api.json` میں کرتی ہے اور اس سے `@polkadot-api/descriptors` پیکیج بناتی ہے۔ رن ٹائم اپ گریڈ کے بعد ڈسکرپٹر تازہ کرنے کے لیے `npx papi` دوبارہ چلائیں۔

## رابطہ قائم کریں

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

اسٹوریج سے ایک بار قدر پڑھنے کے لیے `getValue`، تبدیلی کے ساتھ ہی نئی قدر پانے کے لیے `watchValue` اور پورا میپ حاصل کرنے کے لیے `getEntries` استعمال کریں۔ `api.tx.Balances.transfer_keep_alive({ dest, value })` سے کال بنائیں اور کسی بھی PAPI سائنر سے دستخط کریں۔ `polkadot-api/pjs-signer` کے ذریعے polkadot-js سے مطابقت رکھنے والی ایکسٹینشن بھی استعمال کر سکتے ہیں۔

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) کسی سیٹ اپ کے بغیر عوامی RPC سے جڑ جاتی ہے۔ Developer میں تمام extrinsics اور اسٹوریج کی تمام مدیں دستیاب ہیں۔

---
title: Polkadot API
description: وصول كامل الأنواع لكل وحدة واستدعاء وثابت من خلال TypeScript.
sidebar:
  order: 1
---

تعمل مكتبة [Polkadot-API](https://papi.how) على توليد واصفات TypeScript من البيانات الوصفية الحية للسلسلة. وبذلك تحصل شيفرتك البرمجية على أنواع بيانات كاملة لكل وحدة وعنصر تخزين واستدعاء وثابت. كما تُجلب سقوف الإنفاق ومبالغ التأمين وسلسلة بروتوكول PoScan وعنوان العقد المدمج المسبق لعملة ERC20 مباشرة من السلسلة بدلاً من تثبيتها يدوياً في الشيفرة.

## توليد الواصفات

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

يسجل الأمر `papi add` السلسلة تحت المفتاح `numen` في الملف `.papi/polkadot-api.json` ويولّد منها الحزمة `@polkadot-api/descriptors`. شغّل الأمر `npx papi` مجدداً بعد أي ترقية لبيئة التشغيل لتحديث الواصفات.

## الاتصال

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

تستخدم قراءات التخزين الدالة `getValue` للقراءة المفردة، والدالة `watchValue` للبث الحي، والدالة `getEntries` لجلب الخريطة كاملة. وتُبنى المعاملات عبر `api.tx.Balances.transfer_keep_alive({ dest, value })` وتُوقع بأي أداة توقيع متوافقة مع PAPI، بما في ذلك إضافات المتصفح المتوافقة مع polkadot-js عبر الوحدة `polkadot-api/pjs-signer`.

## Polkadot.js

يتصل تطبيق [Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) بنقطة اتصال RPC العامة دون أي إعداد مسبق، ويتيح الوصول إلى جميع المعاملات وعناصر التخزين ضمن قسم Developer.

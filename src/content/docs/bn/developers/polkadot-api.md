---
title: "Polkadot API"
description: "TypeScript-এর টাইপ যাচাইয়ের সুবিধা নিয়ে সব প্যালেট, কল ও ধ্রুবক ব্যবহার করুন।"
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) চেইনের বর্তমান মেটাডেটা থেকে TypeScript ডিসক্রিপ্টর তৈরি করে। ফলে প্রতিটি প্যালেট, স্টোরেজ আইটেম, কল ও ধ্রুবকের টাইপ সম্পর্কে সম্পূর্ণ তথ্য কোডে পাওয়া যায়। খরচের সর্বোচ্চ সীমা, জামানতের পরিমাণ, PoScan প্রোটোকলের স্ট্রিং ও ERC20 প্রিকম্পাইলের ঠিকানা সরাসরি চেইন থেকে আসে। কোডে এগুলোর মান লিখে রাখতে হয় না।

## ডিসক্রিপ্টর তৈরি করুন

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` কমান্ড `numen` কী দিয়ে চেইনের তথ্য `.papi/polkadot-api.json` ফাইলে রাখে এবং সেখান থেকে `@polkadot-api/descriptors` প্যাকেজ তৈরি করে। রানটাইম আপগ্রেডের পর ডিসক্রিপ্টর হালনাগাদ করতে আবার `npx papi` চালান।

## সংযোগ দিন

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

স্টোরেজ থেকে একবার মান পড়তে `getValue`, পরিবর্তনের সঙ্গে সঙ্গে নতুন মান পেতে `watchValue` আর পুরো ম্যাপ আনতে `getEntries` ব্যবহার করুন। `api.tx.Balances.transfer_keep_alive({ dest, value })` দিয়ে কল তৈরি করে যেকোনো PAPI সাইনার দিয়ে সই করুন। `polkadot-api/pjs-signer` দিয়ে polkadot-js সমর্থন করে এমন এক্সটেনশনও ব্যবহার করতে পারেন।

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) কোনো সেটআপ ছাড়াই পাবলিক RPC-তে যুক্ত হয়। Developer অংশে সব এক্সট্রিনসিক ও স্টোরেজ আইটেম পাবেন।

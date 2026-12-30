---
title: "Polkadot API"
description: "TypeScript मध्ये प्रकार तपासणीसह प्रत्येक पॅलेट, कॉल आणि स्थिरांक वापरा."
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) चेनच्या सध्याच्या मेटाडेटावरून TypeScript डिस्क्रिप्टर तयार करते. त्यामुळे प्रत्येक पॅलेट, स्टोरेजमधील नोंद, कॉल आणि स्थिरांक यांच्या प्रकारांची संपूर्ण माहिती कोडमध्ये मिळते. खर्चाच्या कमाल मर्यादा, अनामत रक्कम, PoScan प्रोटोकॉलची स्ट्रिंग आणि ERC20 प्रीकंपाइलचा पत्ता थेट चेनवरून मिळतो. ही मूल्ये कोडमध्ये निश्चित करून ठेवावी लागत नाहीत.

## डिस्क्रिप्टर तयार करा

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` ही कमांड `numen` या कीखाली चेनची नोंद `.papi/polkadot-api.json` फाइलमध्ये करते आणि त्यावरून `@polkadot-api/descriptors` पॅकेज तयार करते. रनटाइम अपग्रेड झाल्यावर डिस्क्रिप्टर अद्ययावत करण्यासाठी `npx papi` पुन्हा चालवा.

## जोडणी करा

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

स्टोरेजमधील मूल्य एकदा वाचण्यासाठी `getValue`, बदल होताच नवीन मूल्य मिळवण्यासाठी `watchValue` आणि संपूर्ण मॅप मिळवण्यासाठी `getEntries` वापरा. `api.tx.Balances.transfer_keep_alive({ dest, value })` वापरून कॉल तयार करा आणि कोणत्याही PAPI सायनरने स्वाक्षरी करा. `polkadot-api/pjs-signer` द्वारे polkadot-js शी सुसंगत एक्स्टेंशनही वापरता येते.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) कोणतेही सेटिंग न करता सार्वजनिक RPC ला जोडले जाते. Developer विभागात सर्व एक्स्ट्रिन्सिक आणि स्टोरेजमधील नोंदी उपलब्ध असतात.

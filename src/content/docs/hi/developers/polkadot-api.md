---
title: "Polkadot API"
description: "TypeScript में टाइप जाँच के साथ हर पैलेट, कॉल और कॉन्स्टेंट का इस्तेमाल करें।"
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) चेन के मौजूदा मेटाडेटा से TypeScript डिस्क्रिप्टर बनाता है। इससे आपके कोड को हर पैलेट, स्टोरेज आइटम, कॉल और कॉन्स्टेंट के टाइप की पूरी जानकारी मिलती है। खर्च की सीमाएँ, जमा राशि, PoScan प्रोटोकॉल की स्ट्रिंग और ERC20 प्रीकंपाइल का पता सीधे चेन से मिलते हैं। इन्हें कोड में लिखकर तय करने की ज़रूरत नहीं है।

## डिस्क्रिप्टर बनाएँ

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` कमांड चेन को `numen` कुंजी के तहत `.papi/polkadot-api.json` में दर्ज करता है और उससे `@polkadot-api/descriptors` पैकेज बनाता है। रनटाइम अपग्रेड के बाद डिस्क्रिप्टर अपडेट करने के लिए `npx papi` फिर से चलाएँ।

## कनेक्ट करें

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

स्टोरेज से एक बार वैल्यू पढ़ने के लिए `getValue`, बदलाव होते ही उन्हें देखने के लिए `watchValue` और पूरा मैप पाने के लिए `getEntries` इस्तेमाल करें। `api.tx.Balances.transfer_keep_alive({ dest, value })` से कॉल बनाएँ और किसी भी PAPI साइनर से उस पर हस्ताक्षर करें। `polkadot-api/pjs-signer` के ज़रिए polkadot-js के साथ काम करने वाला एक्सटेंशन भी इस्तेमाल कर सकते हैं।

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) बिना किसी सेटअप के सार्वजनिक RPC से जुड़ता है। Developer में सभी एक्सट्रिंसिक और स्टोरेज आइटम मिलते हैं।

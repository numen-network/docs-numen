---
title: "Polkadot API"
description: "TypeScript లో టైప్ తనిఖీతో ప్రతి ప్యాలెట్, కాల్, స్థిరాంకాన్ని వాడండి."
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) చైన్ ప్రస్తుత మెటాడేటా నుంచి TypeScript డిస్క్రిప్టర్‌లను తయారు చేస్తుంది. దీంతో ప్రతి ప్యాలెట్, స్టోరేజ్ అంశం, కాల్, స్థిరాంకానికి సంబంధించిన పూర్తి టైప్ సమాచారం మీ కోడ్‌కు అందుతుంది. ఖర్చు గరిష్ఠ పరిమితులు, డిపాజిట్ మొత్తాలు, PoScan ప్రోటోకాల్ స్ట్రింగ్, ERC20 ప్రీకంపైల్ చిరునామా నేరుగా చైన్ నుంచే వస్తాయి. వీటిని కోడ్‌లో స్థిరంగా రాయాల్సిన అవసరం లేదు.

## డిస్క్రిప్టర్‌లు తయారు చేయడం

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` కమాండ్ `numen` కీ కింద చైన్ వివరాలను `.papi/polkadot-api.json` ఫైల్‌లో నమోదు చేసి వాటితో `@polkadot-api/descriptors` ప్యాకేజీ తయారు చేస్తుంది. రన్‌టైమ్ అప్‌గ్రేడ్ తర్వాత డిస్క్రిప్టర్‌లు అప్‌డేట్ చేయడానికి `npx papi` మళ్లీ నడపండి.

## కనెక్ట్ చేయడం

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

స్టోరేజ్ నుంచి ఒకసారి చదవడానికి `getValue`, మార్పులను ఎప్పటికప్పుడు చూడటానికి `watchValue`, మొత్తం మ్యాప్ పొందడానికి `getEntries` వాడండి. `api.tx.Balances.transfer_keep_alive({ dest, value })` తో కాల్ తయారు చేసి ఏదైనా PAPI సైనర్‌తో సంతకం చేయండి. `polkadot-api/pjs-signer` ద్వారా polkadot-js కి అనుకూలమైన ఎక్స్‌టెన్షన్ కూడా వాడవచ్చు.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) ప్రత్యేక సెటప్ లేకుండానే పబ్లిక్ RPC కి కనెక్ట్ అవుతుంది. Developer విభాగంలో అన్ని ఎక్స్‌ట్రిన్సిక్‌లు, స్టోరేజ్ అంశాలు ఉంటాయి.

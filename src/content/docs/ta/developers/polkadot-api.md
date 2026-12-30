---
title: "Polkadot API"
description: "TypeScript இல் வகைச் சரிபார்ப்புடன் அனைத்து பாலெட்டுகள், அழைப்புகள், மாறிலிகளைப் பயன்படுத்துங்கள்."
sidebar:
  order: 1
---

சங்கிலியின் தற்போதைய மெட்டாடேட்டாவிலிருந்து [Polkadot-API](https://papi.how) TypeScript விவரிப்பிகளை உருவாக்குகிறது. ஒவ்வொரு பாலெட், சேமிப்பகப் பதிவு, அழைப்பு, மாறிலிக்குமான முழு வகைத் தகவலும் உங்கள் நிரலுக்குக் கிடைக்கும். செலவு வரம்புகள், வைப்புத்தொகைகள், PoScan நெறிமுறையின் அடையாளச் சரம், ERC20 முன்தொகுக்கப்பட்ட ஒப்பந்தத்தின் முகவரி ஆகியவற்றைச் சங்கிலியிலிருந்தே பெறலாம். நிரலில் அவற்றை நிலையாக எழுதத் தேவையில்லை.

## விவரிப்பிகளை உருவாக்குதல்

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add` கட்டளை `numen` என்ற விசையின் கீழ் சங்கிலியை `.papi/polkadot-api.json` கோப்பில் பதிவு செய்து அதிலிருந்து `@polkadot-api/descriptors` தொகுப்பை உருவாக்கும். ரன்டைமை மேம்படுத்திய பிறகு விவரிப்பிகளைப் புதுப்பிக்க `npx papi` கட்டளையை மீண்டும் இயக்கவும்.

## இணைத்தல்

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

சேமிப்பகத்திலிருந்து ஒரு முறை படிக்க `getValue`, மாற்றங்களை உடனுக்குடன் பெற `watchValue`, முழு மேப்பையும் பெற `getEntries` பயன்படுத்தவும். `api.tx.Balances.transfer_keep_alive({ dest, value })` கொண்டு அழைப்பை உருவாக்கி எந்த PAPI கையொப்பக் கருவியாலும் கையொப்பமிடலாம். `polkadot-api/pjs-signer` வழியாக polkadot-js உடன் இணங்கும் நீட்சியையும் பயன்படுத்தலாம்.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) தனியாக அமைக்காமலேயே பொது RPC உடன் இணையும். Developer பகுதியில் அனைத்து எக்ஸ்ட்ரின்சிக்குகளையும் சேமிப்பகப் பதிவுகளையும் அணுகலாம்.

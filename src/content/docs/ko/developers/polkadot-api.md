---
title: Polkadot API
description: TypeScript에서 모든 팰릿, 호출 및 상수에 완전한 타입으로 접근합니다.
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how)는 체인의 실시간 메타데이터로부터 TypeScript 디스크립터(Descriptor)를 생성합니다. 모든 팰릿(Pallet), 스토리지 항목, 호출 및 상수에 완전한 타입이 부여되므로 지출 한도, 예치금, PoScan 프로토콜 문자열, ERC20 프리컴파일 주소 등을 하드코딩할 필요 없이 체인에서 직접 읽어올 수 있습니다.

## 디스크립터 생성

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

`papi add`는 `.papi/polkadot-api.json`에 체인을 `numen` 키로 기록하고 이를 기반으로 `@polkadot-api/descriptors` 패키지를 생성합니다. 런타임 업그레이드 후에는 `npx papi`를 다시 실행해 디스크립터를 갱신하세요.

## 연결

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

스토리지 조회는 단건 읽기에 `getValue`, 실시간 스트림 구독에 `watchValue`, 전체 맵 조회에 `getEntries`를 사용합니다. 트랜잭션 호출은 `api.tx.Balances.transfer_keep_alive({ dest, value })`로 생성하며, `polkadot-api/pjs-signer`를 통한 polkadot-js 스타일 확장 프로그램 등 모든 PAPI 서명자(Signer)로 서명할 수 있습니다.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org)는 별도 설정 없이 공개 RPC에 바로 연결되며 Developer 메뉴 아래에서 모든 익스트린식(Extrinsic)과 스토리지 항목을 확인할 수 있습니다.

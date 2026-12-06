---
title: GraphQL API
description: 블록, 전송, 계정 및 익스플로러 인덱스의 모든 데이터를 조회합니다.
sidebar:
  order: 2
---

익스플로러는 체인 전체를 데이터베이스에 인덱싱하고 GraphQL을 통해 조회 기능을 제공합니다. 엔드포인트는 API 키 없이 누구나 사용할 수 있도록 열려 있어 직접 인덱서를 운영할 필요가 없습니다. 블록, 익스트린식, 이벤트, 전송, 계정, 신원, EVM 트랜잭션, 토큰, 거버넌스, 채굴 데이터를 모두 조회할 수 있습니다.

## 엔드포인트

| 네트워크 | 엔드포인트 |
| --- | --- |
| 메인넷 | `https://graphql.numen-network.org/graphql` |
| 테스트넷 | `https://testnet.graphql.numen-network.org/graphql` |

브라우저에서 엔드포인트를 열면 GraphiQL 인터페이스가 표시됩니다. Docs 패널에서 모든 쿼리, 필드, 필터를 확인할 수 있으며 Explorer 패널에서 원하는 필드를 체크해 쿼리를 조립할 수 있습니다.

CORS가 열려 있으므로 웹 페이지의 브라우저 환경에서 직접 호출할 수 있습니다.

## 첫 번째 쿼리

먼저 인덱스가 어느 블록 높이까지 동기화되었는지 조회해 봅니다.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

모든 엔티티에는 세 가지 쿼리가 제공됩니다. 블록을 예로 들면 `blocks`는 목록을 반환하며 `where`, `orderBy`, `limit`, `offset` 인자를 받습니다. `blockById`는 단일 행을 반환합니다. `blocksConnection`은 `first`와 `after`로 페이지네이션을 수행하며 `orderBy`가 필수입니다.

구독(Subscription)은 지원하지 않습니다. 새 블록을 확인하려면 `squidStatus`를 폴링하세요.

## 계정 조회

계정 ID는 SS58 주소가 아니라 32바이트 공개키의 16진수 문자열입니다. 쿼리하기 전에 [Polkadot-API](/ko/developers/polkadot-api/)를 사용해 주소를 변환하세요.

```ts
import { AccountId } from "polkadot-api";
import { toHex } from "polkadot-api/utils";

const address = "nu3oNksEGXV3Tsr4sBeRUpcfA5zYp4VvZ7t9uKVPMAe2UCo98";
const account = toHex(AccountId().enc(address));

const query = `query ($account: String!) {
  transfers(
    limit: 20
    orderBy: timestamp_DESC
    where: {
      OR: [{ from: { id_eq: $account } }, { to: { id_eq: $account } }]
    }
  ) {
    timestamp
    amount
    from { id }
    to { id }
    block { height finalized }
  }
}`;

const res = await fetch("https://graphql.numen-network.org/graphql", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ query, variables: { account } }),
});
const { data, errors } = await res.json();
```

`amount`는 최소 단위의 문자열로 반환됩니다. NUMN은 소수점 18자리를 사용합니다.

## 제한 사항

| 제한 항목 | 값 | 한도 초과 시 응답 |
| --- | --- | --- |
| 요청 횟수 | IP 주소당 분당 30회, IPv6는 /64 대역 기준 | `Retry-After` 헤더를 포함한 HTTP 429 |
| 요청 본문 크기 | 8 KB | HTTP 413 |
| 루트 필드 수 | 요청당 10개 | HTTP 400 |
| 응답 크기 | 요청당 10,000개 노드, 쿼리 실행 전 추정 | `response might exceed the size limit` |
| 데이터베이스 실행 시간 | SQL 구문당 3초 | `canceling statement due to statement timeout` |

응답 크기 추정치는 행 수에 필드 수를 곱하고 중첩된 객체마다 1을 더한 값입니다. 예를 들어 `blocks(limit: 1000) { height hash timestamp }`는 약 3,000으로 계산됩니다. `where` 조건에서 `id_eq` 또는 `id_in`으로 필터링하지 않은 채 `limit`을 생략한 목록 쿼리는 무한대로 간주되어 거부됩니다. `first`를 생략한 `*Connection` 쿼리는 100행으로 계산됩니다. 3D 메시 지오메트리 데이터는 비중이 커서 `MinedObject.vertices`는 1,000, `MeshTopology.faces`는 400으로 계산되므로 한 번의 요청으로 최대 9개의 채굴된 객체 정점(Vertex) 데이터를 가져올 수 있습니다.

동일한 요청은 짧은 캐시를 공유하므로 최대 5초 전의 데이터가 응답될 수 있습니다.

## 완결성

인덱스는 GRANDPA가 아직 완결(Finalize)하지 않은 최신 블록까지 실시간으로 따라갑니다. 아직 완결되지 않은 블록의 데이터는 체인 재구성(Reorg)이 발생하면 변경되거나 사라질 수 있습니다. `squidStatus`의 `height`는 마지막으로 인덱싱된 블록 높이이고 `finalizedHeight`는 마지막으로 완결된 블록 높이입니다. 또한 모든 블록에는 `finalized` 플래그가 있습니다. 쿼리할 때 `block { finalized }`를 함께 요청해 그 값이 `true`인 것을 확인한 뒤에 후속 처리를 진행하세요.

## 과거 데이터 페이지네이션

`offset`은 뒤쪽으로 갈수록 느려집니다. 긴 목록을 순회할 때는 특정 필드로 정렬한 뒤 이전 페이지의 마지막 값부터 이어서 조회하세요. 아래 쿼리는 블록 높이 340,000 미만의 블록 100개를 가져옵니다. 다음 페이지를 조회할 때는 현재 페이지에서 가장 낮은 블록 높이를 `height_lt`에 전달하면 됩니다.

```graphql
{
  blocks(
    limit: 100
    orderBy: height_DESC
    where: { height_lt: 340000 }
  ) {
    height
    hash
  }
}
```

넓은 범위의 필터링 결과에서 `totalCount`를 조회하면 3초 제한을 초과해 실패할 수 있습니다.

## 스키마 변경

스키마 호환성은 보장되지 않습니다. 필드와 엔티티는 사전 공지 없이 변경되거나 이름이 바뀌거나 삭제될 수 있으며, 이로 인해 기존 쿼리가 깨질 수 있습니다. 현재 스키마는 익스플로러 저장소의 [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql)에서 확인할 수 있습니다.

## 자체 인덱서 운영

공개 엔드포인트는 공용 리소스입니다. 대량 조회나 상시 쿼리가 필요하다면 자체 아카이브 노드 위에 [익스플로러 스택](https://github.com/numen-network/explorer)을 직접 구축해 제한을 원하는 대로 설정하세요.

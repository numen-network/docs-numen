---
title: GraphQL API
description: 查詢區塊、轉帳、帳戶以及區塊瀏覽器索引裡的其他資料。
sidebar:
  order: 2
---

區塊瀏覽器把整條鏈索引進資料庫，再透過 GraphQL 對外提供查詢。端點對所有人開放，不需要金鑰，也不用自己跑索引器。能查的資料包括區塊、extrinsic、事件、轉帳、帳戶、身份、EVM 交易、代幣、治理和挖礦。

## 端點

| 網路   | 端點                                                |
| ------ | --------------------------------------------------- |
| 主網   | `https://graphql.numen-network.org/graphql`         |
| 測試網 | `https://testnet.graphql.numen-network.org/graphql` |

在瀏覽器裡打開端點會看到 GraphiQL。Docs 面板列出所有查詢、欄位和過濾條件，在 Explorer 面板裡勾選欄位就能拼出查詢。

跨網域已經放開，網頁可以直接在瀏覽器裡呼叫這個端點。

## 第一個查詢

先查一下索引同步到了哪個塊。

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

每個實體都有三個查詢，下面以區塊為例。`blocks` 回傳列表，接受 `where`、`orderBy`、`limit` 和 `offset`。`blockById` 回傳一行。`blocksConnection` 用 `first` 和 `after` 翻頁，必須帶 `orderBy`。

沒有訂閱。要知道有沒有新塊，就輪詢 `squidStatus`。

## 查一個帳戶

帳戶 ID 是 32 位元組公鑰的十六進位，不是 SS58 地址。查詢前先用 [Polkadot-API](/zh-tw/developers/polkadot-api/) 把地址轉換過來。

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

`amount` 以最小單位的字串回傳。NUMN 有 18 位小數。

## 上限

| 上限       | 值                                   | 超出時                                         |
| ---------- | ------------------------------------ | ---------------------------------------------- |
| 請求數     | 每個 IP 每分鐘 30 次，IPv6 按 /64 計 | HTTP 429，帶 `Retry-After`                     |
| 請求體     | 8 KB                                 | HTTP 413                                       |
| 根欄位     | 每個請求 10 個                       | HTTP 400                                       |
| 回應大小   | 每個請求 10,000 個節點，執行前估算   | `response might exceed the size limit`         |
| 資料庫耗時 | 每條 SQL 敘述 3 秒                   | `canceling statement due to statement timeout` |

估算值是行數乘以欄位數，每個巢狀物件再加一。`blocks(limit: 1000) { height hash timestamp }` 約等於 3,000。不帶 `limit` 的列表按無限大算，會被拒絕，除非 `where` 裡用 `id_eq` 或 `id_in` 限定了 id。`*Connection` 分頁查詢不寫 `first` 時按 100 行算。三維網格資料開銷較大，`MinedObject.vertices` 計 1,000，`MeshTopology.faces` 計 400，單次請求最多拉取 9 個出塊物體的頂點資料。

相同的請求共用一個很短的快取，所以回應最多可能是 5 秒前的資料。

## 終局性

索引跟著最新的塊走，包括 GRANDPA 還沒終局的塊。這些區塊對應的資料在鏈重組時仍可能變動或消失。`squidStatus` 裡的 `height` 是最後索引的塊，`finalizedHeight` 是最後一個已終局的塊。每個塊還帶一個 `finalized` 標記。查詢時帶上 `block { finalized }`，確認它是 `true` 之後再處理這一行。

## 歷史資料分頁

`offset` 越往深處越慢。走訪長列表時，按某個欄位排序，再從上一頁最後一個值接著查。下面這個查詢取高度 340,000 以下的 100 個塊。下一頁把這一頁最低的高度填進 `height_lt`。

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

在大範圍篩選結果上統計 `totalCount`，可能因超過 3 秒而逾時失敗。

## Schema 變更

Schema 不保證相容。欄位和實體可能隨時修改、改名或刪除，不會提前公告，已有查詢可能因此失效。最新定義見區塊瀏覽器儲存庫的 [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql)。

## 自建

公共端點是共享的。查詢量大或者要不停地查，就在自己的歸檔節點上跑一套[區塊瀏覽器](https://github.com/numen-network/explorer)，上限由你自己定。

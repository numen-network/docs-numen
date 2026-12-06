---
title: GraphQL API
description: 查询区块、转账、账户以及区块浏览器索引里的其他数据。
sidebar:
  order: 2
---

区块浏览器把整条链索引进数据库，再通过 GraphQL 对外提供查询。端点对所有人开放，不需要密钥，也不用自己跑索引器。能查的数据包括区块、extrinsic、事件、转账、账户、身份、EVM 交易、代币、治理和挖矿。

## 端点

| 网络   | 端点                                                |
| ------ | --------------------------------------------------- |
| 主网   | `https://graphql.numen-network.org/graphql`         |
| 测试网 | `https://testnet.graphql.numen-network.org/graphql` |

在浏览器里打开端点会看到 GraphiQL。Docs 面板列出所有查询、字段和过滤条件，在 Explorer 面板里勾选字段就能拼出查询。

跨域已经放开，网页可以直接在浏览器里调用这个端点。

## 第一个查询

先查一下索引同步到了哪个块。

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

每个实体都有三个查询，下面以区块为例。`blocks` 返回列表，接受 `where`、`orderBy`、`limit` 和 `offset`。`blockById` 返回一行。`blocksConnection` 用 `first` 和 `after` 翻页，必须带 `orderBy`。

没有订阅。要知道有没有新块，就轮询 `squidStatus`。

## 查一个账户

账户 ID 是 32 字节公钥的十六进制，不是 SS58 地址。查询前先用 [Polkadot-API](/zh-cn/developers/polkadot-api/) 把地址转换过来。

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

`amount` 以最小单位的字符串返回。NUMN 有 18 位小数。

## 上限

| 上限       | 值                                   | 超出时                                         |
| ---------- | ------------------------------------ | ---------------------------------------------- |
| 请求数     | 每个 IP 每分钟 30 次，IPv6 按 /64 计 | HTTP 429，带 `Retry-After`                     |
| 请求体     | 8 KB                                 | HTTP 413                                       |
| 根字段     | 每个请求 10 个                       | HTTP 400                                       |
| 响应大小   | 每个请求 10,000 个节点，执行前估算   | `response might exceed the size limit`         |
| 数据库耗时 | 每条 SQL 语句 3 秒                   | `canceling statement due to statement timeout` |

估算值是行数乘以字段数，每个嵌套对象再加一。`blocks(limit: 1000) { height hash timestamp }` 约等于 3,000。不带 `limit` 的列表按无限大算，会被拒绝，除非 `where` 里用 `id_eq` 或 `id_in` 限定了 id。`*Connection` 分页查询不写 `first` 时按 100 行算。三维网格数据开销较大，`MinedObject.vertices` 计 1,000，`MeshTopology.faces` 计 400，单次请求最多拉取 9 个出块物体的顶点数据。

相同的请求共用一个很短的缓存，所以响应最多可能是 5 秒前的数据。

## 终局性

索引跟着最新的块走，包括 GRANDPA 还没终局的块。这些区块对应的数据在链重组时仍可能变动或消失。`squidStatus` 里的 `height` 是最后索引的块，`finalizedHeight` 是最后一个已终局的块。每个块还带一个 `finalized` 标记。查询时带上 `block { finalized }`，确认它是 `true` 之后再处理这一行。

## 历史数据分页

`offset` 越往深处越慢。遍历长列表时，按某个字段排序，再从上一页最后一个值接着查。下面这个查询取高度 340,000 以下的 100 个块。下一页把这一页最低的高度填进 `height_lt`。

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

在大范围筛选结果上统计 `totalCount`，可能因超过 3 秒而超时失败。

## Schema 变更

Schema 不保证兼容。字段和实体可能随时修改、改名或删除，不会提前公告，已有查询可能因此失效。最新定义见区块浏览器仓库的 [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql)。

## 自建

公共端点是共享的。查询量大或者要不停地查，就在自己的归档节点上跑一套[区块浏览器](https://github.com/numen-network/explorer)，上限由你自己定。

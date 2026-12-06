---
title: GraphQL API
description: ブロック、送金、アカウントをはじめとするエクスプローラーのインデックスデータをクエリする方法。
sidebar:
  order: 2
---

エクスプローラーはチェーン全体をデータベースにインデックスし、GraphQL 経由で公開しています。エンドポイントは API キーなしで誰でも利用できるため、自前でインデクサーを運用する必要はありません。ブロック、エクストリンシック、イベント、送金、アカウント、アイデンティティ、EVM トランザクション、トークン、ガバナンス、マイニングの各データを網羅しています。

## エンドポイント

| ネットワーク | エンドポイント                                      |
| ------------ | --------------------------------------------------- |
| メインネット | `https://graphql.numen-network.org/graphql`         |
| テストネット | `https://testnet.graphql.numen-network.org/graphql` |

エンドポイントをブラウザで開くと GraphiQL が表示されます。Docs パネルですべてのクエリ、フィールド、フィルターを確認でき、Explorer パネルでフィールドにチェックを入れるだけでクエリを組み立てられます。

CORS が開放されているため、Web ページからブラウザ経由で直接呼び出すことができます。

## 最初のクエリ

まずはインデックスがどのブロック高まで同期しているかを問い合わせてみます。

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

すべてのエンティティには 3 種類のクエリが用意されています。ブロックを例にとると、`blocks` はリストを返し、`where`、`orderBy`、`limit`、`offset` を受け取ります。`blockById` は単一の行を返します。`blocksConnection` は `first` と `after` でページングを行い、`orderBy` の指定が必須です。

サブスクリプションはありません。新しいブロックを検知するには `squidStatus` をポーリングしてください。

## アカウントの検索

アカウント ID は SS58 アドレスではなく、32 バイト公開鍵の 16 進文字列です。クエリを実行する前に [Polkadot-API](/ja/developers/polkadot-api/) を使ってアドレスを変換してください。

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

`amount` は最小単位の文字列として返されます。NUMN の小数点以下桁数は 18 桁です。

## レート制限と上限

| 項目             | 上限値                                                    | 超過時の挙動                                   |
| ---------------- | --------------------------------------------------------- | ---------------------------------------------- |
| リクエスト数     | IP アドレスあたり毎分 30 回（IPv6 は /64 単位）           | `Retry-After` ヘッダー付きの HTTP 429          |
| リクエストボディ | 8 KB                                                      | HTTP 413                                       |
| ルートフィールド | 1 リクエストあたり 10 個                                  | HTTP 400                                       |
| レスポンスサイズ | 1 リクエストあたり 10,000 ノード（クエリ実行前に見積もり） | `response might exceed the size limit`         |
| DB 実行時間      | 1 SQL ステートメントあたり 3 秒                           | `canceling statement due to statement timeout` |

サイズ見積もりは「行数 × フィールド数」で計算され、ネストされたオブジェクトごとに 1 が加算されます。たとえば `blocks(limit: 1000) { height hash timestamp }` のコストは約 3,000 です。`limit` を指定しないリストクエリは、`where` で `id_eq` または `id_in` を絞り込んでいない限り無限大とみなされ拒否されます。`first` を省略した Connection クエリは 100 行として計算されます。3D メッシュのジオメトリデータは負荷が高く、`MinedObject.vertices` は 1,000、`MeshTopology.faces` は 400 としてカウントされるため、1 回のリクエストで頂点データを取得できる採掘オブジェクトは最大 9 個までです。

同一内容のリクエストは短時間のキャッシュを共有するため、最大で 5 秒前のデータが返ることがあります。

## ファイナリティ

インデックスは GRANDPA でまだファイナライズされていない最新ブロックも含めて追従します。未確定ブロックの行はチェーンのリオーグ（再編成）によって変更または消滅する可能性があります。`squidStatus` の `height` は最後にインデックスされたブロック高を、`finalizedHeight` は最後にファイナライズされたブロック高を返します。また各ブロックには `finalized` フラグが付いています。クエリ時に `block { finalized }` を取得し、値が `true` になってから処理を行ってください。

## 履歴データのページング

`offset` は深いページに進むほど遅くなります。長いリストを順に辿る場合は、特定のフィールドでソートし、直前に取得した最後の値を基準にして次のページを取得してください。以下のクエリはブロック高 340,000 未満の 100 ブロックを取得します。次のページを取得する際は、このページで最も小さいブロック高を `height_lt` に渡します。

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

対象範囲の広いフィルター条件で `totalCount` を集計すると、3 秒を超えてタイムアウトすることがあります。

## スキーマの変更

スキーマの互換性は保証されません。フィールドやエンティティは予告なく変更・リネーム・削除されることがあり、既存のクエリが動作しなくなる場合があります。現在のスキーマはエクスプローラーリポジトリの [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) で確認できます。

## 自前での運用

公開エンドポイントは共有リソースです。大量のクエリや常時連続したクエリを実行する場合は、自身のアーカイブノード上で[エクスプローラースタック](https://github.com/numen-network/explorer)を稼働させ、独自の上限を設定してください。

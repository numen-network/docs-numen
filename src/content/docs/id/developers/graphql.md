---
title: GraphQL API
description: Query block, transfer, akun, dan seluruh index explorer.
sidebar:
  order: 2
---

Explorer mengindeks chain ke dalam database dan menyajikannya melalui GraphQL. Endpoint terbuka untuk semua orang tanpa key, jadi Anda tidak perlu indexer sendiri. Cakupannya meliputi block, extrinsic, event, transfer, akun, identitas, transaksi EVM, token, governance, dan mining.

## Endpoint

| Jaringan | Endpoint                                            |
| -------- | --------------------------------------------------- |
| Mainnet  | `https://graphql.numen-network.org/graphql`         |
| Testnet  | `https://testnet.graphql.numen-network.org/graphql` |

Buka endpoint di browser untuk mendapatkan GraphiQL. Panel Docs mencantumkan setiap query, field, dan filter. Panel Explorer membangun query dari field yang Anda centang.

CORS terbuka, sehingga halaman web bisa memanggilnya langsung dari browser.

## Query pertama

Mulai dengan menanyakan seberapa jauh index telah tersinkronisasi.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Setiap entitas memiliki tiga query, ditunjukkan di sini untuk block. `blocks` mengembalikan daftar dan menerima `where`, `orderBy`, `limit`, dan `offset`. `blockById` mengembalikan satu baris. `blocksConnection` melakukan paging dengan `first` dan `after` dan mewajibkan `orderBy`.

Tidak ada subscription. Untuk melihat block baru, lakukan polling ke `squidStatus`.

## Mencari akun

ID akun adalah public key 32-byte dalam bentuk hex, bukan alamat SS58. Konversikan alamat dengan [Polkadot-API](/id/developers/polkadot-api/) sebelum melakukan query.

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

`amount` dikembalikan sebagai string dalam satuan terkecil. NUMN memiliki 18 desimal.

## Batas

| Batas           | Nilai                                                     | Jika melebihi batas                           |
| --------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Permintaan      | 30 per menit per alamat IP, per /64 pada IPv6             | HTTP 429 dengan `Retry-After`                 |
| Body permintaan | 8 KB                                                      | HTTP 413                                       |
| Field root      | 10 per permintaan                                         | HTTP 400                                       |
| Ukuran respons  | 10.000 node per permintaan, diestimasi sebelum query dijalankan | `response might exceed the size limit`         |
| Waktu database  | 3 detik per pernyataan SQL                                | `canceling statement due to statement timeout` |

Estimasi ukuran adalah baris dikali field. Setiap objek bersarang menambahkan satu lagi. `blocks(limit: 1000) { height hash timestamp }` biayanya sekitar 3.000. Daftar tanpa `limit` dihitung sebagai tak terbatas dan ditolak, kecuali `where`-nya memfilter pada `id_eq` atau `id_in`. Koneksi tanpa `first` dihitung sebagai 100 baris. Geometri mesh itu berat. `MinedObject.vertices` dihitung sebagai 1.000 dan `MeshTopology.faces` sebagai 400, sehingga satu permintaan paling banyak bisa mengambil vertices dari sembilan mined object.

Permintaan yang identik berbagi cache singkat, sehingga respons bisa berusia hingga 5 detik.

## Finalitas

Index mengikuti block terbaru, termasuk block yang belum difinalisasi oleh GRANDPA. Baris dari block tersebut masih bisa berubah atau hilang dalam reorg. `squidStatus` melaporkan `height`, block terakhir yang diindeks, dan `finalizedHeight`, block terakhir yang difinalisasi. Setiap block juga membawa flag `finalized`. Minta `block { finalized }` dan bertindak atas sebuah baris hanya setelah nilainya terbaca `true`.

## Melakukan paging pada riwayat

`offset` melambat semakin dalam ia berjalan. Untuk menelusuri daftar yang panjang, urutkan berdasarkan sebuah field dan lanjutkan dari nilai terakhir yang Anda dapatkan. Query di bawah mengambil 100 block di bawah height 340.000. Untuk halaman berikutnya, kirimkan height terendah pada halaman ini sebagai `height_lt`.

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

`totalCount` pada set hasil filter yang besar bisa berjalan lebih dari 3 detik dan gagal.

## Perubahan skema

Skema tidak memiliki jaminan kompatibilitas. Field dan entitas dapat diubah, diganti namanya, atau dihapus tanpa pemberitahuan, sehingga query yang sudah ada bisa rusak. Periksa [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) di repo explorer untuk melihat skema terbaru.

## Menjalankan milik sendiri

Endpoint publik dipakai bersama. Untuk query yang berat atau nonstop, jalankan [stack explorer](https://github.com/numen-network/explorer) di node arsip Anda sendiri dan atur batas Anda sendiri.

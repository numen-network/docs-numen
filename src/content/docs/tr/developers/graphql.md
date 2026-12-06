---
title: GraphQL API
description: Blokları, transferleri, hesapları ve blok gezgini indeksindeki diğer tüm verileri sorgulayın.
sidebar:
  order: 2
---

Blok gezgini zinciri bir veritabanına indeksler ve GraphQL üzerinden sunar. Uç nokta anahtar gerektirmeden herkese açıktır, böylece kendi indeksleyicinizi çalıştırmanıza gerek kalmaz. Blokları, extrinsic çağrılarını, olayları, transferleri, hesapları, kimlikleri, EVM işlemlerini, tokenları, yönetişimi ve madenciliği kapsar.

## Uç noktalar

| Ağ | Uç nokta                                            |
| -- | --------------------------------------------------- |
| Mainnet | `https://graphql.numen-network.org/graphql`         |
| Testnet | `https://testnet.graphql.numen-network.org/graphql` |

GraphiQL arayüzüne ulaşmak için bir uç noktayı tarayıcıda açın. Docs paneli tüm sorguları, alanları ve filtreleri listeler. Explorer paneli işaretlediğiniz alanlardan otomatik olarak bir sorgu oluşturur.

CORS açıktır, dolayısıyla web sayfaları uç noktayı doğrudan tarayıcıdan çağırabilir.

## İlk sorgu

İndeksin hangi bloğa kadar senkronize olduğunu sorarak başlayın.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Burada bloklar için gösterildiği gibi her varlık için üç sorgu bulunur. `blocks` bir liste döndürür ve `where`, `orderBy`, `limit` ile `offset` parametrelerini alır. `blockById` tek bir satır döndürür. `blocksConnection` ise `first` ve `after` ile sayfalandırma yapar ve `orderBy` gerektirir.

Abonelik (subscription) desteği yoktur. Yeni blokları görmek için `squidStatus` sorgusunu düzenli aralıklarla yoklayın.

## Bir hesabı sorgulama

Hesap ID değerleri SS58 adresleri değil, onaltılık biçimde 32 baytlık açık anahtarlardır. Sorgulamadan önce adresi [Polkadot-API](/tr/developers/polkadot-api/) ile dönüştürün.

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

`amount` en küçük birimde bir dizge olarak döner. NUMN 18 ondalık basamağa sahiptir.

## Sınırlar

| Sınır         | Değer                                                     | Sınır aşıldığında                              |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| İstek sayısı  | IP adresi başına dakikada 30, IPv6 için /64 başına        | `Retry-After` başlığıyla HTTP 429              |
| İstek gövdesi | 8 KB                                                      | HTTP 413                                       |
| Kök alanlar   | İstek başına 10                                           | HTTP 400                                       |
| Yanıt boyutu  | İstek başına 10.000 düğüm, sorgu çalışmadan önce tahmin edilir | `response might exceed the size limit`    |
| Veritabanı süresi | SQL sorgusu başına 3 saniye                           | `canceling statement due to statement timeout` |

Boyut tahmini satır sayısı çarpı alan sayısıdır. Her iç içe nesne buna bir ekler. `blocks(limit: 1000) { height hash timestamp }` yaklaşık 3.000 maliyetindedir. `limit` içermeyen bir liste sonsuz kabul edilir ve `where` koşulu `id_eq` veya `id_in` ile filtreleme yapmadığı sürece reddedilir. `first` içermeyen bir connection sorgusu 100 satır sayılır. Üç boyutlu ağ (mesh) geometrisi ağırdır. `MinedObject.vertices` 1.000 ve `MeshTopology.faces` 400 sayılır, bu nedenle tek bir istek en fazla dokuz kazılmış nesnenin köşe noktalarını çekebilir.

Birebir aynı istekler kısa süreli bir önbelleği paylaşır, bu yüzden yanıt en fazla 5 saniye öncesine ait olabilir.

## Kesinlik

İndeks, GRANDPA tarafından henüz kesinleştirilmemiş olanlar da dahil en yeni blokları takip eder. Bu bloklardan gelen satırlar bir zincir yeniden düzenlemesinde (reorg) hala değişebilir veya kaybolabilir. `squidStatus` altında `height` indekslenen son bloğu, `finalizedHeight` ise kesinleşen son bloğu bildirir. Her blok ayrıca bir `finalized` bayrağı taşır. Sorgunuzda `block { finalized }` alanını isteyin ve bir satır üzerinde yalnızca bu değer `true` olduğunda işlem yapın.

## Geçmiş verilerde sayfalandırma

`offset` derinlere indikçe yavaşlar. Uzun bir listede ilerlemek için bir alana göre sıralama yapın ve aldığınız son değerden devam edin. Aşağıdaki sorgu 340.000 yüksekliğinin altındaki 100 bloğu getirir. Bir sonraki sayfa için bu sayfadaki en düşük yüksekliği `height_lt` olarak geçin.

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

Geniş bir filtrelenmiş küme üzerinde `totalCount` sorgulamak 3 saniyeyi aşarak zaman aşımına uğrayabilir.

## Şema değişiklikleri

Şema için uyumluluk garantisi yoktur. Alanlar ve varlıklar önceden duyurulmaksızın değiştirilebilir, yeniden adlandırılabilir veya kaldırılabilir; bu da mevcut sorguların bozulmasına yol açabilir. Güncel şema için blok gezgini deposundaki [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) dosyasını kontrol edin.

## Kendi indeksleyicinizi çalıştırma

Genel uç nokta ortak kullanılır. Yoğun veya kesintisiz sorgulamalar için kendi arşiv düğümünüz üzerinde [blok gezgini yığınını](https://github.com/numen-network/explorer) çalıştırın ve sınırları kendiniz belirleyin.

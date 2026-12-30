---
title: "API ya GraphQL"
description: "Tafuta vitalu, miamala ya uhamisho, akaunti na taarifa nyingine katika faharasa ya kivinjari cha vitalu."
sidebar:
  order: 2
---

Kivinjari cha vitalu huunda faharasa ya data ya mnyororo kwenye hifadhidata na kuifanya ipatikane kupitia GraphQL. Mtu yeyote anaweza kutumia anwani ya API bila ufunguo wala kuendesha huduma yake ya kuunda faharasa. Unaweza kutafuta vitalu, extrinsics, matukio, uhamisho, akaunti, utambulisho, miamala ya EVM, tokeni na taarifa za utawala na uchimbaji.

## Anwani za API

| Mtandao | Anwani |
| ------- | --------------------------------------------------- |
| Mtandao mkuu | `https://graphql.numen-network.org/graphql` |
| Mtandao wa majaribio | `https://testnet.graphql.numen-network.org/graphql` |

Fungua anwani katika kivinjari ili kutumia GraphiQL. Kidirisha cha Docs kinaorodhesha hoja zote, sehemu za data na vichujio. Katika kidirisha cha Explorer, tia alama kwenye sehemu unazotaka ili kuunda hoja.

Mipangilio ya CORS inaruhusu kurasa za wavuti kutuma maombi moja kwa moja kutoka kwenye kivinjari.

## Hoja ya kwanza

Anza kwa kuangalia faharasa imesawazishwa hadi kitalu gani.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Kila aina ya rekodi ina hoja tatu. Kwa mfano, kwa vitalu, `blocks` hurejesha orodha na hupokea `where`, `orderBy`, `limit` na `offset`. Hoja ya `blockById` hurejesha safu mlalo moja. Hoja ya `blocksConnection` hugawa matokeo katika kurasa kwa kutumia `first` na `after` na inahitaji `orderBy`.

Huwezi kujisajili kupokea mabadiliko kiotomatiki. Ili kuona vitalu vipya, ulizia `squidStatus` mara kwa mara.

## Kutafuta akaunti

Kitambulisho cha akaunti ni ufunguo wa umma wa baiti 32 ulioandikwa katika mfumo wa heksadesimali. Ukiwa na anwani ya SS58, ibadili kuwa kitambulisho kwa kutumia [Polkadot-API](/sw/developers/polkadot-api/) kabla ya kutuma hoja.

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

Thamani ya `amount` hurudishwa kama mfuatano wa herufi unaowakilisha kiasi katika kipimo kidogo zaidi. NUMN ina nafasi 18 za desimali.

## Vikomo

| Kipengele | Kikomo | Jibu ukipita kikomo |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Maombi | 30 kwa dakika kwa kila anwani ya IP, au kwa kila kiambishi cha /64 kwa IPv6 | HTTP 429 pamoja na kichwa cha `Retry-After` |
| Mwili wa ombi | KB 8 | HTTP 413 |
| Sehemu za ngazi ya juu | 10 kwa kila ombi | HTTP 400 |
| Ukubwa wa jibu | Nodi 10,000 kwa kila ombi, kwa makadirio kabla ya kutekeleza hoja | `response might exceed the size limit` |
| Muda wa hifadhidata | Sekunde 3 kwa kila amri ya SQL | `canceling statement due to statement timeout` |

Ili kukadiria ukubwa, zidisha idadi ya safu mlalo kwa idadi ya sehemu za data. Kila kitu kilichopachikwa ndani ya kingine huongeza nodi moja. Kwa mfano, `blocks(limit: 1000) { height hash timestamp }` huhesabiwa kuwa takribani nodi 3,000. Orodha isiyo na `limit` huchukuliwa kuwa haina mwisho na hukataliwa, isipokuwa `where` ikichuja kwa `id_eq` au `id_in`. Muunganisho usio na `first` huhesabiwa kuwa safu mlalo 100. Data ya jiometria ya matundu ya modeli ni kubwa. `MinedObject.vertices` huhesabiwa kuwa nodi 1,000 na `MeshTopology.faces` nodi 400. Kwa hiyo, ombi moja linaweza kuchukua vipeo vya vitu visivyozidi tisa vilivyochimbwa.

Maombi yanayofanana kabisa hutumia jibu moja lililohifadhiwa kwa muda mfupi. Jibu linaweza kuwa la hadi sekunde 5 zilizopita.

## Uthibitisho wa mwisho

Faharasa hufuata vitalu vipya zaidi, hata vile ambavyo GRANDPA bado haijavithibitisha rasmi kuwa vya mwisho. Mnyororo ukipangwa upya, rekodi za vitalu hivyo zinaweza kubadilika au kutoweka. Katika jibu la `squidStatus`, `height` ni kimo cha kitalu cha mwisho kilichoingizwa kwenye faharasa na `finalizedHeight` ni kimo cha kitalu cha mwisho kilichopata uthibitisho wa mwisho. Kila kitalu pia kina kiashirio cha `finalized`. Omba `block { finalized }` na utumie rekodi kufanya uamuzi pale tu thamani yake inapokuwa `true`.

## Kusoma historia kwa kurasa

Kadiri `offset` inavyoongezeka, ndivyo hoja inavyochukua muda mrefu zaidi. Kwa orodha ndefu, panga rekodi kwa sehemu moja ya data kisha uendelee kutoka thamani ya mwisho uliyopata. Hoja ifuatayo inachukua vitalu 100 vinavyotangulia kimo cha 340,000 moja kwa moja. Kwa ukurasa unaofuata, weka kimo cha chini zaidi cha ukurasa huu katika `height_lt`.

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

Ikiwa rekodi nyingi zinabaki baada ya kuchuja, kuhesabu `totalCount` kunaweza kuchukua zaidi ya sekunde 3 na kusababisha hoja ishindwe.

## Mabadiliko ya skimu

Hakuna hakikisho kwamba hoja zako zitaendelea kufanya kazi baada ya skimu kubadilika. Sehemu za data na aina za rekodi zinaweza kubadilishwa, kupewa majina mapya au kuondolewa bila taarifa. Angalia skimu ya sasa katika [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) kwenye hazina ya msimbo wa kivinjari cha vitalu.

## Kuendesha huduma yako ya faharasa

Anwani ya API ya umma hutumiwa na watu wengi. Kwa hoja nzito au za mfululizo, endesha [huduma za kivinjari cha vitalu](https://github.com/numen-network/explorer) kwenye nodi yako ya kumbukumbu kamili na uweke vikomo vyako.

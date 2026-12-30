---
title: "GraphQL API"
description: "Vyhledávejte bloky, převody, účty a další údaje v indexu průzkumníku bloků."
sidebar:
  order: 2
---

Průzkumník indexuje data z řetězce v databázi a zpřístupňuje je přes GraphQL. Veřejný koncový bod můžete používat bez klíče a bez vlastního indexeru. Najdete v něm bloky, extrinsiky, události, převody, účty, identity, transakce EVM, tokeny i údaje o správě sítě a těžbě.

## Koncové body

| Síť | Koncový bod |
| ------- | --------------------------------------------------- |
| Hlavní síť | `https://graphql.numen-network.org/graphql` |
| Testovací síť | `https://testnet.graphql.numen-network.org/graphql` |

Otevřete adresu v prohlížeči. Spustí se GraphiQL. Panel Docs obsahuje seznam všech dotazů, polí a filtrů. V panelu Explorer sestavíte dotaz zaškrtnutím polí.

Díky otevřenému nastavení CORS mohou webové stránky posílat dotazy přímo z prohlížeče.

## První dotaz

Nejprve zjistěte, po který blok se index synchronizoval.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Pro každou entitu máte k dispozici tři dotazy. Ukážeme si je na blocích. Dotaz `blocks` vrací seznam a přijímá parametry `where`, `orderBy`, `limit` a `offset`. Dotaz `blockById` vrací jeden řádek. Dotaz `blocksConnection` stránkuje výsledky pomocí `first` a `after` a vyžaduje `orderBy`.

Odběr změn není k dispozici. Nové bloky zjistíte pravidelnými dotazy na `squidStatus`.

## Vyhledání účtu

ID účtu je 32bajtový veřejný klíč v šestnáctkovém zápisu. Adresu SS58 proto před odesláním dotazu převeďte pomocí [Polkadot-API](/cs/developers/polkadot-api/).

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

Hodnotu `amount` dostanete jako řetězec v nejmenší jednotce. NUMN má 18 desetinných míst.

## Limity

| Co se omezuje | Limit | Při překročení |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Požadavky | 30 za minutu na IP adresu, u IPv6 na každý prefix /64 | HTTP 429 s hlavičkou `Retry-After` |
| Tělo požadavku | 8 KB | HTTP 413 |
| Kořenová pole | 10 na požadavek | HTTP 400 |
| Velikost odpovědi | 10 000 uzlů na požadavek podle odhadu před spuštěním dotazu | `response might exceed the size limit` |
| Čas v databázi | 3 sekundy na příkaz SQL | `canceling statement due to statement timeout` |

Odhad velikosti získáte vynásobením počtu řádků počtem polí. Každý vnořený objekt přidá další uzel. Například `blocks(limit: 1000) { height hash timestamp }` vyjde zhruba na 3 000 uzlů. Seznam bez `limit` se považuje za neomezený a server ho odmítne, ledaže `where` filtruje podle `id_eq` nebo `id_in`. U dotazu typu connection bez `first` se počítá se 100 řádky. Geometrie sítě je datově náročná. Za `MinedObject.vertices` se počítá 1 000 uzlů a za `MeshTopology.faces` dalších 400. Jedním požadavkem tak získáte vrcholy nejvýš devíti vytěžených objektů.

Shodné požadavky krátce sdílejí výsledek v mezipaměti. Odpověď tak může být až 5 sekund stará.

## Konečné potvrzení bloků

Index zahrnuje i nejnovější bloky, které GRANDPA dosud definitivně nepotvrdil. Při reorganizaci řetězce se jejich záznamy můžou změnit nebo zmizet. Dotaz `squidStatus` vrací v poli `height` výšku posledního indexovaného bloku a v poli `finalizedHeight` výšku posledního definitivně potvrzeného bloku. Každý blok má také příznak `finalized`. Do dotazu přidejte `block { finalized }` a podle záznamu jednejte až ve chvíli, kdy má příznak hodnotu `true`.

## Stránkování historie

Čím vyšší je `offset`, tím pomalejší je dotaz. Dlouhý seznam seřaďte podle jednoho pole a pokračujte od poslední získané hodnoty. Následující dotaz vrátí 100 bloků těsně pod výškou 340 000. Pro další stránku zadejte nejnižší výšku z této stránky do `height_lt`.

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

U velké množiny výsledků po filtrování může výpočet `totalCount` překročit limit 3 sekund a dotaz selže.

## Změny schématu

Zpětná kompatibilita schématu není zaručena. Pole i entity se mohou bez upozornění změnit, přejmenovat nebo odstranit. Stávající dotazy pak mohou přestat fungovat. Aktuální schéma najdete v souboru [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) v repozitáři průzkumníku.

## Vlastní indexer

Veřejný koncový bod sdílíte s ostatními. Pro náročné nebo nepřetržité dotazy spusťte [služby průzkumníku](https://github.com/numen-network/explorer) nad vlastním archivním uzlem a nastavte si vlastní limity.

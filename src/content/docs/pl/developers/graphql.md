---
title: GraphQL API
description: Odpytuj bloki, transfery, konta oraz pozostałe dane z indeksu eksploratora.
sidebar:
  order: 2
---

Eksplorator indeksuje łańcuch do bazy danych i udostępnia ją przez GraphQL. Punkt końcowy jest otwarty dla każdego bez klucza API, dzięki czemu nie musisz utrzymywać własnego indeksera. Obejmuje bloki, transakcje extrinsic, zdarzenia, transfery, konta, tożsamości, transakcje EVM, tokeny, zarządzanie (governance) oraz kopanie.

## Punkty końcowe

| Sieć | Punkt końcowy                                       |
| ------- | --------------------------------------------------- |
| Mainnet | `https://graphql.numen-network.org/graphql`         |
| Testnet | `https://testnet.graphql.numen-network.org/graphql` |

Otwórz punkt końcowy w przeglądarce, aby uruchomić interfejs GraphiQL. Panel Docs zawiera listę wszystkich zapytań, pól i filtrów. Panel Explorer pozwala wyklikać zapytanie z wybranych pól.

Mechanizm CORS jest otwarty, więc strony internetowe mogą wywoływać API bezpośrednio z przeglądarki.

## Pierwsze zapytanie

Zacznij od sprawdzenia, do którego bloku zsynchronizował się indeks.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Każda encja udostępnia trzy rodzaje zapytań, pokazane tutaj na przykładzie bloków. Zapytanie `blocks` zwraca listę i przyjmuje argumenty `where`, `orderBy`, `limit` oraz `offset`. Zapytanie `blockById` zwraca pojedynczy wiersz. Zapytanie `blocksConnection` obsługuje stronicowanie za pomocą `first` oraz `after` i wymaga podania `orderBy`.

API nie obsługuje subskrypcji. Aby śledzić nowe bloki, odpytuj cyklicznie `squidStatus`.

## Wyszukiwanie konta

Identyfikatory kont w bazie to 32-bajtowe klucze publiczne w zapisie szesnastkowym, a nie adresy SS58. Przed wysłaniem zapytania przekonwertuj adres za pomocą [Polkadot-API](/pl/developers/polkadot-api/).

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

Pole `amount` jest zwracane jako ciąg znaków w najmniejszej jednostce niepodzielnej. NUMN ma 18 miejsc po przecinku.

## Limity

| Limit         | Wartość                                                   | Po przekroczeniu limitu                        |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Żądania       | 30 na minutę na adres IP, na prefiks /64 w IPv6           | HTTP 429 z nagłówkiem `Retry-After`            |
| Treść żądania | 8 KB                                                      | HTTP 413                                       |
| Pola główne   | 10 na żądanie                                             | HTTP 400                                       |
| Rozmiar odpowiedzi | 10 000 węzłów na żądanie, szacowane przed uruchomieniem zapytania | `response might exceed the size limit`         |
| Czas bazy danych | 3 sekundy na instrukcję SQL                            | `canceling statement due to statement timeout` |

Szacowany rozmiar to liczba wierszy pomnożona przez liczbę pól. Każdy zagnieżdżony obiekt dodaje kolejny punkt. Zapytanie `blocks(limit: 1000) { height hash timestamp }` kosztuje około 3000. Lista bez parametru `limit` jest traktowana jako nieskończona i odrzucana, chyba że jej warunek `where` filtruje po `id_eq` lub `id_in`. Zapytanie typu connection bez parametru `first` liczy się jako 100 wierszy. Geometria siatki 3D ma dużą wagę. Pole `MinedObject.vertices` liczy się jako 1000, a `MeshTopology.faces` jako 400, przez co jedno żądanie może pobrać wierzchołki co najwyżej dziewięciu wykopanych obiektów.

Identyczne żądania korzystają z krótkiej pamięci podręcznej, dlatego odpowiedź może pochodzić sprzed maksymalnie 5 sekund.

## Finalizacja

Indeks podąża za najnowszymi blokami, w tym takimi, których protokół GRANDPA jeszcze nie sfinalizował. Wiersze z tych bloków mogą jeszcze ulec zmianie lub zniknąć w wyniku reorganizacji łańcucha (reorg). Zapytanie `squidStatus` zwraca `height`, czyli ostatni zaindeksowany blok, oraz `finalizedHeight`, czyli ostatni blok sfinalizowany. Każdy blok posiada również flagę `finalized`. Odpytuj o `block { finalized }` i podejmuj działania na podstawie wiersza dopiero wtedy, gdy flaga ta ma wartość `true`.

## Stronicowanie historii

Parametr `offset` działa tym wolniej, im głębiej sięga w historię. Aby przejść przez długą listę, posortuj wyniki po wybranym polu i kontynuuj od ostatniej otrzymanej wartości. Poniższe zapytanie pobiera 100 bloków poniżej wysokości 340 000. Aby pobrać kolejną stronę, przekaż najniższą wysokość z bieżącej strony jako `height_lt`.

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

Odpytanie o `totalCount` na dużym przefiltrowanym zbiorze może przekroczyć limit 3 sekund i zakończyć się błędem.

## Zmiany schematu

Pola oraz encje są wyłącznie dodawane. Usunięcie lub zmiana nazwy popsułyby istniejące zapytania, dlatego takie zmiany są ogłaszane na tej stronie przed wdrożeniem. Schemat znajduje się w pliku [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) w repozytorium eksploratora.

## Uruchomienie własnej instancji

Publiczny punkt końcowy jest współdzielony. W przypadku ciężkich lub ciągłych zapytań uruchom własny [stos eksploratora](https://github.com/numen-network/explorer) na swoim węźle archiwalnym i skonfiguruj własne limity.

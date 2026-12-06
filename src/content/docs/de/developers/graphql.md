---
title: GraphQL API
description: Blöcke, Transfers, Konten und den gesamten Index des Explorers abfragen.
sidebar:
  order: 2
---

Der Explorer indiziert die gesamte Blockchain in eine Datenbank und stellt sie über GraphQL bereit. Der Endpunkt ist für alle frei zugänglich und benötigt keinen API-Schlüssel, sodass du keinen eigenen Indexer betreiben musst. Abgedeckt werden Blöcke, Extrinsics, Events, Transfers, Konten, Identitäten, EVM-Transaktionen, Token, Governance und Mining.

## Endpunkte

| Netzwerk | Endpunkt                                            |
| -------- | --------------------------------------------------- |
| Mainnet  | `https://graphql.numen-network.org/graphql`         |
| Testnet  | `https://testnet.graphql.numen-network.org/graphql` |

Rufe einen Endpunkt direkt im Browser auf, um GraphiQL zu öffnen. Der Bereich Docs listet sämtliche Abfragen, Felder und Filter auf. Im Bereich Explorer kannst du dir eine Abfrage per Klick auf die gewünschten Felder zusammenstellen.

CORS ist freigeschaltet, sodass Webseiten den Endpunkt direkt aus dem Browser heraus aufrufen können.

## Erste Abfrage

Frage zunächst ab, bis zu welcher Blockhöhe der Index bereits synchronisiert ist.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Für jede Entität stehen drei Abfragen bereit, hier am Beispiel von Blöcken gezeigt. `blocks` gibt eine Liste zurück und akzeptiert `where`, `orderBy`, `limit` sowie `offset`. `blockById` liefert einen einzelnen Datensatz. `blocksConnection` blättert mit `first` und `after` durch die Ergebnisse und setzt `orderBy` voraus.

Subscriptions werden nicht unterstützt. Um neue Blöcke zu erkennen, frage `squidStatus` regelmäßig ab.

## Ein Konto abfragen

Konto-IDs werden als öffentliche 32-Byte-Schlüssel im Hex-Format gespeichert, nicht als SS58-Adressen. Wandle die Adresse vor der Abfrage mit [Polkadot-API](/de/developers/polkadot-api/) um.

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

`amount` wird als String in der kleinsten Einheit zurückgegeben. NUMN hat 18 Dezimalstellen.

## Limits

| Limit          | Wert                                                                 | Bei Überschreitung                             |
| -------------- | -------------------------------------------------------------------- | ---------------------------------------------- |
| Anfragen       | 30 pro Minute je IP-Adresse, bei IPv6 je /64-Präfix                  | HTTP 429 mit `Retry-After`                     |
| Request-Body   | 8 KB                                                                 | HTTP 413                                       |
| Root-Felder    | 10 pro Anfrage                                                       | HTTP 400                                       |
| Antwortgröße   | 10.000 Knoten pro Anfrage, geschätzt vor Ausführung der Abfrage      | `response might exceed the size limit`         |
| Datenbankzeit  | 3 Sekunden pro SQL-Anweisung                                         | `canceling statement due to statement timeout` |

Die Größenschätzung berechnet sich aus Zeilen mal Feldern. Jedes verschachtelte Objekt zählt eins dazu. `blocks(limit: 1000) { height hash timestamp }` kostet rund 3.000. Eine Liste ohne `limit` gilt als unbegrenzt und wird abgelehnt, sofern `where` nicht über `id_eq` oder `id_in` eingeschränkt ist. Eine Connection-Abfrage ohne `first` wird mit 100 Zeilen veranschlagt. 3D-Mesh-Geometrien fallen stärker ins Gewicht. `MinedObject.vertices` zählt als 1.000 und `MeshTopology.faces` als 400, sodass eine einzelne Anfrage höchstens die Eckpunkte von neun geschürften Objekten abrufen kann.

Identische Anfragen teilen sich einen kurzen Zwischenspeicher, weshalb eine Antwort bis zu 5 Sekunden alt sein kann.

## Finalität

Der Index folgt den neuesten Blöcken, einschließlich solcher, die von GRANDPA noch nicht finalisiert wurden. Datensätze aus diesen Blöcken können sich bei einer Reorganisation der Chain noch ändern oder verschwinden. `squidStatus` meldet unter `height` den zuletzt indizierten Block und unter `finalizedHeight` den letzten finalisierten Block. Zusätzlich besitzt jeder Block ein Feld `finalized`. Frage `block { finalized }` mit ab und verarbeite einen Datensatz erst weiter, wenn dieser Wert auf `true` steht.

## Durch die Historie blättern

`offset` wird mit zunehmender Tiefe immer langsamer. Um lange Listen effizient zu durchlaufen, sortiere nach einem Feld und setze beim letzten empfangenen Wert fort. Die folgende Abfrage lädt die 100 Blöcke unterhalb von Blockhöhe 340.000. Übergib für die nächste Seite die niedrigste Blockhöhe der aktuellen Seite als `height_lt`.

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

Ein `totalCount` auf einer großen gefilterten Ergebnismenge kann länger als 3 Sekunden dauern und mit einem Timeout abbrechen.

## Schema-Änderungen

Für das Schema gibt es keine Kompatibilitätsgarantie. Felder und Entitäten können ohne Vorankündigung geändert, umbenannt oder entfernt werden, wodurch bestehende Abfragen fehlschlagen können. Das aktuelle Schema findest du unter [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) im Explorer-Repository.

## Eigenen Indexer betreiben

Der öffentliche Endpunkt wird gemeinschaftlich genutzt. Für sehr umfangreiche oder dauerhafte Abfragen kannst du den [Explorer-Stack](https://github.com/numen-network/explorer) auf deinem eigenen Archiv-Node betreiben und eigene Limits festlegen.

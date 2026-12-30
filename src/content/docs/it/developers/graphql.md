---
title: "API GraphQL"
description: "Cerca blocchi, trasferimenti, account e altri dati nell’indice dell’explorer."
sidebar:
  order: 2
---

L’explorer indicizza i dati della blockchain in un database e li rende disponibili tramite GraphQL. L’endpoint pubblico è accessibile senza chiave e non serve un indicizzatore proprio. Puoi cercare blocchi, extrinsic, eventi, trasferimenti, account, identità, transazioni EVM, token e dati sulla governance e sul mining.

## Endpoint

| Rete | Endpoint |
| ------- | --------------------------------------------------- |
| Mainnet | `https://graphql.numen-network.org/graphql` |
| Testnet | `https://testnet.graphql.numen-network.org/graphql` |

Apri un endpoint nel browser per accedere a GraphiQL. Il pannello Docs elenca tutte le query, i campi e i filtri. Nel pannello Explorer puoi comporre una query selezionando i campi che ti interessano.

La configurazione CORS consente alle pagine web di inviare richieste direttamente dal browser.

## Prima query

Per iniziare, controlla fino a quale blocco è sincronizzato l’indice.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Per ogni entità sono disponibili tre query. Prendiamo i blocchi come esempio. `blocks` restituisce un elenco e accetta `where`, `orderBy`, `limit` e `offset`. `blockById` restituisce una sola riga. `blocksConnection` suddivide i risultati in pagine tramite `first` e `after` e richiede `orderBy`.

Le sottoscrizioni non sono disponibili. Per rilevare nuovi blocchi, interroga `squidStatus` a intervalli regolari.

## Cercare un account

L’ID dell’account è una chiave pubblica di 32 byte in formato esadecimale. Se hai un indirizzo SS58, convertilo con [Polkadot-API](/it/developers/polkadot-api/) prima di inviare la query.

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

Il campo `amount` contiene una stringa che esprime l’importo nell’unità minima. NUMN ha 18 decimali.

## Limiti

| Risorsa | Limite | Risposta se superi il limite |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Richieste | 30 al minuto per indirizzo IP o per prefisso /64 su IPv6 | HTTP 429 con intestazione `Retry-After` |
| Corpo della richiesta | 8 KB | HTTP 413 |
| Campi di primo livello | 10 per richiesta | HTTP 400 |
| Dimensioni della risposta | 10.000 nodi per richiesta, stimati prima di eseguire la query | `response might exceed the size limit` |
| Tempo nel database | 3 secondi per istruzione SQL | `canceling statement due to statement timeout` |

Per stimare le dimensioni, moltiplica il numero di righe per il numero di campi. Ogni oggetto annidato aggiunge un nodo. Una query come `blocks(limit: 1000) { height hash timestamp }` vale circa 3.000 nodi. Il server considera illimitato un elenco senza `limit` e lo rifiuta, a meno che `where` non filtri per `id_eq` o `id_in`. Per una connessione senza `first` si contano 100 righe. I dati geometrici delle mesh pesano molto. `MinedObject.vertices` vale 1.000 nodi e `MeshTopology.faces` ne vale 400. In una sola richiesta puoi quindi ottenere i vertici di nove oggetti estratti al massimo.

Le richieste identiche condividono per breve tempo la risposta in cache. I dati possono risalire a 5 secondi prima.

## Finalizzazione dei blocchi

L’indice include i blocchi più recenti, anche quelli che GRANDPA non ha ancora finalizzato. Se la blockchain viene riorganizzata, le righe di questi blocchi possono cambiare o scomparire. La query `squidStatus` restituisce in `height` l’altezza dell’ultimo blocco indicizzato e in `finalizedHeight` quella dell’ultimo blocco finalizzato. Ogni blocco ha anche un indicatore `finalized`. Richiedi `block { finalized }` e usa la riga per prendere decisioni solo quando il valore è `true`.

## Scorrere lo storico per pagine

Più aumenta `offset`, più la query rallenta. Per scorrere un elenco lungo, ordina per un campo e riparti dall’ultimo valore ottenuto. La query seguente recupera i 100 blocchi immediatamente precedenti all’altezza 340.000. Per la pagina successiva, passa a `height_lt` l’altezza minima della pagina corrente.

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

Su un insieme filtrato molto ampio, il calcolo di `totalCount` può superare i 3 secondi e far fallire la query.

## Modifiche allo schema

La compatibilità dello schema non è garantita. Campi ed entità possono cambiare, essere rinominati o rimossi senza preavviso. Le query esistenti potrebbero quindi smettere di funzionare. Per lo schema aggiornato consulta [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) nel repository dell’explorer.

## Gestire un indicizzatore proprio

L’endpoint pubblico è condiviso. Per query pesanti o continue, esegui [i servizi dell’explorer](https://github.com/numen-network/explorer) sul tuo nodo di archivio e imposta i limiti che ti servono.

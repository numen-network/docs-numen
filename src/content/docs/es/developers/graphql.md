---
title: API GraphQL
description: Consulta bloques, transferencias, cuentas y el resto del índice del explorador.
sidebar:
  order: 2
---

El explorador indexa la cadena en una base de datos y la sirve mediante GraphQL. El endpoint está abierto a todo el mundo sin necesidad de clave, por lo que no necesitas mantener tu propio indexador. Abarca bloques, extrínsecos, eventos, transferencias, cuentas, identidades, transacciones EVM, tokens, gobernanza y minería.

## Endpoints

| Red | Endpoint |
| ------- | --------------------------------------------------- |
| Mainnet | `https://graphql.numen-network.org/graphql` |
| Testnet | `https://testnet.graphql.numen-network.org/graphql` |

Abre un endpoint en el navegador para acceder a GraphiQL. El panel Docs enumera todas las consultas, campos y filtros disponibles. El panel Explorer construye la consulta a medida que marcas los campos.

CORS está habilitado, de modo que las páginas web pueden consultarlo directamente desde el navegador.

## Primera consulta

Empieza consultando hasta qué bloque se ha sincronizado el índice.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Cada entidad dispone de tres consultas, mostradas aquí con los bloques como ejemplo. `blocks` devuelve una lista y acepta `where`, `orderBy`, `limit` y `offset`. `blockById` devuelve una sola fila. `blocksConnection` pagina con `first` y `after` y requiere `orderBy`.

No hay suscripciones. Para detectar bloques nuevos, consulta periódicamente `squidStatus`.

## Consultar una cuenta

Los identificadores de cuenta son claves públicas de 32 bytes en formato hexadecimal, no direcciones SS58. Convierte la dirección con [Polkadot-API](/es/developers/polkadot-api/) antes de lanzar la consulta.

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

`amount` se devuelve como cadena de texto expresada en la unidad mínima. NUMN tiene 18 decimales.

## Límites

| Límite | Valor | Si se supera |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Solicitudes | 30 por minuto por dirección IP, por prefijo /64 en IPv6 | HTTP 429 con `Retry-After` |
| Cuerpo de la solicitud | 8 KB | HTTP 413 |
| Campos raíz | 10 por solicitud | HTTP 400 |
| Tamaño de respuesta | 10,000 nodos por solicitud, estimado antes de ejecutar la consulta | `response might exceed the size limit` |
| Tiempo de base de datos | 3 segundos por sentencia SQL | `canceling statement due to statement timeout` |

La estimación de tamaño multiplica filas por campos, sumando uno más por cada objeto anidado. `blocks(limit: 1000) { height hash timestamp }` consume alrededor de 3,000. Una lista sin `limit` se considera infinita y se rechaza, salvo que su `where` filtre por `id_eq` o `id_in`. Una consulta de tipo connection sin `first` cuenta como 100 filas. La geometría de mallas tridimensionales tiene un peso elevado. `MinedObject.vertices` cuenta como 1,000 y `MeshTopology.faces` como 400, por lo que una sola solicitud puede obtener como máximo los vértices de nueve objetos minados.

Las solicitudes idénticas comparten una caché breve, por lo que una respuesta puede tener hasta 5 segundos de antigüedad.

## Finalidad

El índice sigue los bloques más recientes, incluidos aquellos que GRANDPA aún no ha finalizado. Las filas procedentes de esos bloques todavía pueden cambiar o desaparecer si se produce una reorganización de la cadena. `squidStatus` informa de `height`, que es el último bloque indexado, y de `finalizedHeight`, que es el último bloque finalizado. Cada bloque incluye además un indicador `finalized`. Solicita `block { finalized }` y actúa sobre una fila únicamente cuando su valor sea `true`.

## Paginar el historial

`offset` se vuelve más lento cuanto más profundo avanza. Para recorrer una lista larga, ordena por un campo y continúa desde el último valor recibido. La siguiente consulta obtiene los 100 bloques anteriores a la altura 340,000. Para pedir la página siguiente, pasa la altura más baja recibida en esta página como valor de `height_lt`.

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

Pedir `totalCount` sobre un conjunto filtrado muy grande puede superar los 3 segundos y fallar.

## Cambios en el esquema

Los campos y entidades solo se amplían. Eliminar o renombrar alguno rompería las consultas existentes, por lo que cualquier cambio de ese tipo se anuncia en esta página antes de desplegarse. El esquema se encuentra en [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) dentro del repositorio del explorador.

## Despliegue propio

El endpoint público es compartido. Para consultas intensivas o continuas, despliega la [pila del explorador](https://github.com/numen-network/explorer) sobre tu propio nodo de archivo y define tus propios límites.

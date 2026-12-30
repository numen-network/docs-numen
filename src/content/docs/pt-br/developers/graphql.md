---
title: "API GraphQL"
description: "Consulte blocos, transferências, contas e outros dados do índice do explorador."
sidebar:
  order: 2
---

O explorador indexa os dados da blockchain em um banco de dados e os disponibiliza via GraphQL. O endpoint é público e dispensa chave de acesso. Você pode consultar blocos, extrínsecos, eventos, transferências, contas, identidades, transações EVM, tokens, governança e mineração sem manter um indexador próprio.

## Endpoints

| Rede | Endpoint |
| ------- | --------------------------------------------------- |
| Rede principal | `https://graphql.numen-network.org/graphql` |
| Rede de teste | `https://testnet.graphql.numen-network.org/graphql` |

Abra um endpoint no navegador para acessar o GraphiQL. O painel Docs lista todas as consultas, os campos e os filtros. No painel Explorer, marque os campos desejados para montar uma consulta.

A configuração de CORS permite que páginas da web façam chamadas diretamente do navegador.

## Primeira consulta

Comece verificando até qual bloco o índice está sincronizado.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Cada entidade tem três consultas. Veja o exemplo dos blocos. `blocks` retorna uma lista e aceita `where`, `orderBy`, `limit` e `offset`. `blockById` retorna uma única linha. `blocksConnection` usa `first` e `after` para paginar os resultados e exige `orderBy`.

A API não oferece assinaturas de atualizações. Para detectar novos blocos, consulte `squidStatus` em intervalos regulares.

## Consultar uma conta

O ID da conta é uma chave pública de 32 bytes em hexadecimal. Se tiver um endereço SS58, converta-o com a [Polkadot-API](/pt-br/developers/polkadot-api/) antes da consulta.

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

O campo `amount` retorna uma string com o valor na menor unidade. NUMN tem 18 casas decimais.

## Limites

| Recurso | Limite | Resposta ao exceder o limite |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Requisições | 30 por minuto por endereço IP ou por prefixo /64 em IPv6 | HTTP 429 com o cabeçalho `Retry-After` |
| Corpo da requisição | 8 KB | HTTP 413 |
| Campos de primeiro nível | 10 por requisição | HTTP 400 |
| Tamanho da resposta | 10.000 nós por requisição, estimados antes da execução | `response might exceed the size limit` |
| Tempo no banco de dados | 3 segundos por instrução SQL | `canceling statement due to statement timeout` |

Para estimar o tamanho, multiplique o número de linhas pelo número de campos. Cada objeto aninhado acrescenta um nó. A consulta `blocks(limit: 1000) { height hash timestamp }` consome cerca de 3.000 nós. O servidor considera uma lista sem `limit` ilimitada e a rejeita, a menos que `where` filtre por `id_eq` ou `id_in`. Uma conexão sem `first` conta como 100 linhas. A geometria das malhas exige muitos dados. `MinedObject.vertices` conta como 1.000 nós e `MeshTopology.faces` como 400. Por isso, uma única requisição pode buscar os vértices de no máximo nove objetos minerados.

Requisições idênticas compartilham o resultado em cache por um curto período. A resposta pode ter até 5 segundos de defasagem.

## Finalização de blocos

O índice acompanha os blocos mais recentes, inclusive os que o GRANDPA ainda não finalizou. Uma reorganização da blockchain pode alterar ou remover os registros desses blocos. A consulta `squidStatus` informa em `height` a altura do último bloco indexado e em `finalizedHeight` a do último bloco finalizado. Cada bloco também tem o indicador `finalized`. Inclua `block { finalized }` na consulta e só tome decisões com base no registro quando o valor for `true`.

## Paginação do histórico

Quanto maior o `offset`, mais lenta fica a consulta. Para percorrer uma lista longa, ordene os resultados por um campo e continue a partir do último valor recebido. A consulta abaixo busca os 100 blocos imediatamente anteriores à altura 340.000. Para obter a próxima página, passe a menor altura da página atual em `height_lt`.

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

Se o conjunto filtrado for grande, o cálculo de `totalCount` pode ultrapassar 3 segundos e a consulta pode falhar.

## Alterações no esquema

Não há garantia de compatibilidade do esquema. Campos e entidades podem mudar de nome, sofrer alterações ou ser removidos sem aviso. Com isso, consultas existentes podem parar de funcionar. Confira o esquema atual em [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) no repositório do explorador.

## Como executar seu próprio indexador

O endpoint público é compartilhado. Para consultas pesadas ou contínuas, execute [os serviços do explorador](https://github.com/numen-network/explorer) com seu próprio nó de arquivo e defina os limites que quiser.

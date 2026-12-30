---
title: "Polkadot API"
description: "Use TypeScript para acessar pallets, chamadas e constantes com verificação de tipos."
sidebar:
  order: 1
---

A [Polkadot-API](https://papi.how) gera descritores TypeScript a partir dos metadados atuais da blockchain. Seu código passa a contar com os tipos completos de cada pallet, item de armazenamento, chamada e constante. Os limites de gastos, os valores dos depósitos, a string do protocolo PoScan e o endereço do contrato pré-compilado ERC20 vêm direto da blockchain. Não é preciso fixá-los no código.

## Gerar descritores

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

O comando `papi add` registra a rede com a chave `numen` em `.papi/polkadot-api.json` e gera o pacote `@polkadot-api/descriptors`. Depois de uma atualização do runtime, execute `npx papi` de novo para atualizar os descritores.

## Conexão

```ts
import { createClient } from "polkadot-api";
import { getWsProvider } from "polkadot-api/ws";
import { numen } from "@polkadot-api/descriptors";

const client = createClient(getWsProvider("wss://rpc.numen-network.org"));
const api = client.getTypedApi(numen);

const { data } = await api.query.System.Account.getValue(address);
console.log(data.free);

const protocol = await api.constants.Poscan.Protocol();
const caps = await api.constants.Origins.SpendCaps();
```

Para consultar o armazenamento, use `getValue` para uma leitura pontual, `watchValue` para acompanhar as alterações em tempo real e `getEntries` para obter o mapa inteiro. Crie a chamada com `api.tx.Balances.transfer_keep_alive({ dest, value })` e assine com qualquer assinador compatível com PAPI. Você também pode usar uma extensão compatível com polkadot-js por meio de `polkadot-api/pjs-signer`.

## Polkadot.js

O [Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) se conecta ao RPC público sem configuração. Na seção Developer, você encontra todos os extrínsecos e itens de armazenamento.

---
title: "Hardhat e Foundry"
description: "Conecte as ferramentas do Ethereum à Numen, verifique contratos no Sourcify e use NUMN nativo pela interface ERC20."
sidebar:
  order: 3
---

A Numen executa uma EVM completa com `pallet-revive`. O RPC público oferece os namespaces do Ethereum e do Substrate na mesma URL. Basta cadastrar a rede nas ferramentas do Ethereum. Consulte os IDs das cadeias e os endpoints das duas redes na página [Recursos](/pt-br/start/resources/).

## Hardhat

```js
// hardhat.config.js
networks: {
  numen: {
    type: "http",
    url: "https://rpc.numen-network.org",
    chainId: 32026,
  },
},
```

```bash
npx hardhat run scripts/deploy.js --network numen
```

## Foundry

```bash
cast chain-id --rpc-url https://rpc.numen-network.org
forge create --rpc-url https://rpc.numen-network.org --private-key $KEY --broadcast src/Token.sol:Token
```

## Verificar o código-fonte de um contrato

As redes principal (`32026`) e de teste (`320261`) da Numen estão cadastradas no [Sourcify](https://sourcify.dev). Siga o [guia de verificação do Sourcify](https://docs.sourcify.dev/docs/how-to-verify/) para usar o Hardhat, o Foundry ou a interface web. Quando o Sourcify confirmar que o código-fonte corresponde ao contrato, o [explorador](https://explorer.numen-network.org) exibirá automaticamente os arquivos com destaque de sintaxe na aba **Contract** da página do contrato ou do token.

## NUMN nativo com a interface ERC20

A moeda nativa está disponível no endereço `0x0000000000000000000000000000000000000802` pela interface padrão ERC20 (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` e `allowance`). As chamadas vão direto para o pallet de saldos. Assim, os contratos podem transferir NUMN nativo sem um token encapsulado. Para a mesma conta, `balanceOf` retorna o mesmo saldo que `eth_getBalance`, e `totalSupply` corresponde à emissão total da moeda nativa.

O mesmo contrato oferece `deposit()` no estilo do WETH9. Ele devolve `msg.value` para manter o saldo líquido inalterado e emite o evento `Deposit`. Também implementa `permit` da EIP-2612 (`permit`, `nonces` e `DOMAIN_SEPARATOR`) e permite [transferir NUMN para uma conta Substrate](/pt-br/wallet/transfer/#enviar-numn-de-uma-conta-de-extensão-evm) com `withdraw(bytes32 dest, uint256 amount)`.

Os contratos pré-compilados padrão do Ethereum ficam nos endereços de `0x1` a `0x8`. Por isso, o bytecode compilado para o Ethereum funciona sem alterações.

## Gas, taxas e depósitos de armazenamento

As transações EVM e Substrate usam o mesmo multiplicador de taxas por congestionamento. A referência é de 1.000 gwei e a escala mantém uma transferência da moeda nativa dentro de 21.000 unidades de gas. O limite por transação é de 16.777.216 unidades de gas (EIP-7825).

A implantação de bytecode e a gravação de novos dados no armazenamento do contrato bloqueiam depósitos reembolsáveis em NUMN. O valor depende do número de bytes e de itens na trie. Se o código ainda não estiver na blockchain, implantar um contrato grande (16 a 24 KB) exige cerca de 4,4 a 6,2 NUMN. Reutilizar código existente exige bem menos. Se uma chamada liberar espaço suficiente para que o reembolso supere a taxa de execução, o recibo mostrará `gasUsed` igual a `0`.

## Observações sobre RPC e execução

| Item | Comportamento na Numen |
| --- | --- |
| `eth_getLogs` | Examina até 1.024 blocos e retorna no máximo 10.000 logs por chamada. Os resultados adicionais são descartados sem erro. Para períodos de muita atividade, divida a consulta em intervalos menores de blocos |
| `eth_subscribe` | Aceita `newHeads` e `logs`. As notificações de `logs` chegam quando o GRANDPA finaliza o bloco. Não há suporte a consultas periódicas por filtros (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` e `trace_*` |
| RPCs de teste local | Nós da Numen não oferecem recursos de teste como `evm_snapshot`, `evm_increaseTime` e `loadFixture` do Hardhat. Execute os testes unitários que dependem deles no Hardhat Network ou no Foundry Anvil |
| Chamadas de contratos via Substrate | Chamadas assinadas com uma chave Substrate `nu…` não geram recibos de transação Ethereum. Indexadores EVM de terceiros não as detectam, mas o explorador da Numen indexa seus logs e transferências de tokens |
| `eth_call` com `gas` | Ao informar `gas` explicitamente em `eth_call`, o nó verifica se o saldo de `from` é pelo menos igual a `gas` multiplicado pela taxa base. Em simulações com endereços sem saldo, omita `gas` |
| Gas para checkpoints por bloco | `eth_estimateGas` usa o bloco mais recente. Para tokens que gravam um checkpoint por bloco, como `ERC20Votes`, a estimativa fica mais baixa se o bloco já tiver um checkpoint. Ao enviar transações em blocos consecutivos, reserve 1,7 vez o gas estimado |
| Colisão no primeiro `CREATE` | Se um endereço que nunca assinou uma transação tentar implantar um contrato com `CREATE` em um endereço que já existe, a falha não aumenta o nonce do remetente. Primeiro envie uma transação comum a partir desse endereço |

## Exemplos práticos

No repositório numen, a pasta [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) contém exemplos para Hardhat, Foundry, ethers v6 e web3 v4. Eles mostram como implantar um contrato, transferir NUMN por `0x0802` e sacar para uma conta Substrate. Para executá-los, inicie um nó de desenvolvimento local junto com `eth-rpc`.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Os exemplos usam as contas de desenvolvimento do Ethereum com saldo inicial descritas nessa pasta. As chaves são públicas. Nunca as use na rede principal nem na rede de teste.

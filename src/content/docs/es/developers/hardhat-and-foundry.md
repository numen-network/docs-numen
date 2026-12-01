---
title: Hardhat y Foundry
description: Conecta las herramientas de Ethereum a Numen, verifica contratos en Sourcify y utiliza NUMN nativo como un ERC20.
sidebar:
  order: 3
---

Numen ejecuta una EVM completa sobre `pallet-revive`. El RPC público sirve el espacio de nombres de Ethereum en la misma URL que el de Substrate, por lo que las herramientas de Ethereum solo necesitan una entrada de red. Los ID de cadena y endpoints de ambas redes figuran en la página de [Recursos](/es/start/resources/).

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

## Verificar el código fuente de un contrato

Tanto la mainnet (`32026`) como la testnet (`320261`) de Numen están registradas en [Sourcify](https://sourcify.dev). Puedes verificar tus contratos con Hardhat, Foundry o la interfaz web siguiendo la [guía de verificación de Sourcify](https://docs.sourcify.dev/docs/how-to-verify/). Una vez que Sourcify valida el código fuente, el [explorador](https://explorer.numen-network.org) muestra automáticamente los archivos del contrato con resaltado de sintaxis en la pestaña **Contract** de la página del contrato o del token.

## NUMN nativo como ERC20

La moneda nativa se expone en `0x0000000000000000000000000000000000000802` con la interfaz ERC20 estándar (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` y `allowance`), conectada directamente al pallet de saldos. Los contratos mueven NUMN nativo a través de esta dirección sin necesidad de un token envuelto. `balanceOf` coincide con `eth_getBalance` para la misma cuenta y `totalSupply` refleja la emisión total nativa.

El mismo contrato incorpora `deposit()` al estilo WETH9 (que reembolsa `msg.value` para mantener intacto el saldo neto mientras emite `Deposit`) y `permit` según EIP-2612 (`permit`, `nonces` y `DOMAIN_SEPARATOR`). También expone `withdraw(bytes32 dest, uint256 amount)` para [transferir NUMN a una cuenta de Substrate](/es/wallet/transfer/#enviar-numn-desde-una-cuenta-de-extensión-evm).

Los precompilados estándar de Ethereum se encuentran entre `0x1` y `0x8`, por lo que el bytecode compilado para Ethereum funciona sin modificaciones.

## Gas, comisiones y depósitos de almacenamiento

Las transacciones de EVM y de Substrate comparten un único multiplicador de comisiones por congestión, anclado en 1000 gwei y escalado para que una transferencia nativa se mantenga dentro de 21,000 de gas. Cada transacción individual tiene un límite máximo de 16,777,216 de gas (EIP-7825).

Desplegar bytecode y escribir nuevas entradas de almacenamiento en un contrato bloquea depósitos reembolsables de NUMN calculados según el número de bytes y de elementos en el trie. Desplegar un contrato nuevo de gran tamaño (16 a 24 KB) requiere aproximadamente entre 4.4 y 6.2 NUMN cuando su código aún no existe en cadena, y mucho menos cuando reutiliza código ya existente. Si una llamada libera suficiente almacenamiento como para que el depósito reembolsado supere la comisión de ejecución, el recibo reporta `gasUsed` como `0`.

## Notas sobre RPC y ejecución

| Elemento | Comportamiento en Numen |
| --- | --- |
| `eth_getLogs` | Escanea como máximo 1,024 bloques por llamada y devuelve hasta 10,000 registros. Los resultados que superan los 10,000 registros se truncan sin devolver error, por lo que conviene paginar los tramos con mucha actividad en ventanas de bloques más pequeñas |
| `eth_subscribe` | Admite `newHeads` y `logs` (`logs` emite al alcanzar la finalidad de GRANDPA). No se ofrecen el sondeo por filtros (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` ni `trace_*` |
| RPC de pruebas locales | Los métodos auxiliares de desarrollo como `evm_snapshot`, `evm_increaseTime` y `loadFixture` de Hardhat no están disponibles en un nodo de Numen. Ejecuta las pruebas unitarias que dependan de ellos en Hardhat Network o Foundry Anvil |
| Llamadas a contratos desde Substrate | Las llamadas firmadas con una clave `nu…` de Substrate no generan recibos de transacción de Ethereum. Los indexadores EVM de terceros no las ven, mientras que el explorador de Numen sí indexa sus eventos y transferencias de tokens |
| `eth_call` con `gas` | Si pasas un campo `gas` explícito en `eth_call`, el nodo comprueba que `from` tenga al menos `gas` multiplicado por la comisión base. Omite `gas` al hacer simulaciones desde direcciones sin fondos |
| Gas de puntos de control por bloque | `eth_estimateGas` se ejecuta sobre el último bloque. Los tokens que escriben un punto de control por bloque (como `ERC20Votes`) estiman un consumo menor cuando ese bloque ya tiene un punto de control escrito. Añade un margen de gas de 1.7x al enviar transacciones en bloques consecutivos |
| Colisión en el primer `CREATE` | Si una dirección que nunca ha firmado una transacción colisiona con una dirección existente durante un despliegue `CREATE`, el intento fallido no incrementa su nonce. Envía primero una transacción ordinaria desde esa dirección |

## Ejemplos prácticos

En el repositorio de numen, dentro de [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling), encontrarás proyectos configurados con Hardhat, Foundry, ethers v6 y web3 v4 que despliegan un contrato, transfieren mediante `0x0802` y retiran fondos hacia una cuenta de Substrate. Inicia un nodo local de desarrollo junto con `eth-rpc` para ejecutarlos.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Los ejemplos utilizan las cuentas de desarrollo de Ethereum con fondos preasignados documentadas en ese directorio. Esas claves son públicas, nunca las uses en mainnet ni en testnet.

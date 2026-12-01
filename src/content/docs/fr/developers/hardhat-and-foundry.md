---
title: Hardhat et Foundry
description: Connectez vos outils Ethereum à Numen, vérifiez vos contrats sur Sourcify et manipulez le NUMN natif comme un ERC20.
sidebar:
  order: 3
---

Numen exécute une EVM complète reposant sur `pallet-revive`. Le RPC public expose l'espace de noms Ethereum sur la même URL que celui de Substrate, si bien que les outils Ethereum n'ont besoin que d'une entrée réseau. Les Chain ID et points de terminaison des deux réseaux figurent sur la page [Ressources](/fr/start/resources/).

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

## Vérifier le code source d'un contrat

Le mainnet (`32026`) et le testnet (`320261`) de Numen sont tous deux référencés sur [Sourcify](https://sourcify.dev). Vérifiez vos contrats avec Hardhat, Foundry ou l'interface web en suivant le [guide de vérification Sourcify](https://docs.sourcify.dev/docs/how-to-verify/). Dès que Sourcify valide la correspondance de votre code source, l'[explorateur](https://explorer.numen-network.org) affiche automatiquement les fichiers du contrat avec coloration syntaxique sous l'onglet **Contract** de la page du contrat ou du jeton.

## Le NUMN natif comme ERC20

Le jeton natif est exposé à l'adresse `0x0000000000000000000000000000000000000802` avec l'interface ERC20 standard (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` et `allowance`), directement reliée au pallet des soldes. Les contrats déplacent ainsi des NUMN natifs sans passer par un jeton enveloppé. `balanceOf` renvoie la même valeur que `eth_getBalance` pour un même compte, et `totalSupply` correspond à l'émission totale native.

Ce même contrat ajoute une fonction `deposit()` de style WETH9 (qui rembourse `msg.value` pour laisser le solde net inchangé tout en émettant un événement `Deposit`) ainsi que `permit` selon l'EIP-2612 (`permit`, `nonces` et `DOMAIN_SEPARATOR`). Il expose également `withdraw(bytes32 dest, uint256 amount)` pour [transférer des NUMN vers un compte Substrate](/fr/wallet/transfer/#envoyer-des-numn-depuis-un-compte-dextension-evm).

Les précompilés Ethereum standards occupent les adresses `0x1` à `0x8`, ce qui permet d'exécuter tel quel tout bytecode compilé pour Ethereum.

## Gaz, frais et cautions de stockage

Les transactions EVM et Substrate partagent un même multiplicateur de frais lié à la congestion, ancré à 1000 gwei et calibré pour qu'un transfert natif reste dans la limite de 21 000 unités de gaz. Une transaction individuelle est plafonnée à 16 777 216 unités de gaz (EIP-7825).

Le déploiement de bytecode et l'écriture de nouvelles entrées dans le stockage d'un contrat verrouillent des cautions remboursables en NUMN, calculées selon le nombre d'octets et d'entrées de trie. Le déploiement initial d'un contrat volumineux (16 à 24 Ko) immobilise environ 4,4 à 6,2 NUMN lorsque son code n'existe pas encore sur la chaîne, et beaucoup moins lorsqu'il réutilise un code déjà présent. Lorsqu'un appel libère suffisamment de stockage pour que la caution remboursée dépasse les frais d'exécution, le reçu de transaction indique un `gasUsed` égal à `0`.

## Notes sur le RPC et l'exécution

| Élément | Comportement sur Numen |
| --- | --- |
| `eth_getLogs` | Parcourt au maximum 1 024 blocs par appel et renvoie au plus 10 000 journaux. Au-delà de 10 000 journaux, le résultat est tronqué sans erreur, paginez donc les plages denses avec des fenêtres de blocs plus réduites |
| `eth_subscribe` | Prend en charge `newHeads` et `logs` (`logs` pousse les événements à la finalité GRANDPA). Le sondage par filtre (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` et `trace_*` ne sont pas proposés |
| RPC de test local | Les méthodes d'assistance au développement telles que `evm_snapshot`, `evm_increaseTime` et `loadFixture` de Hardhat ne sont pas prises en charge par un nœud Numen. Exécutez les tests unitaires qui en dépendent sur Hardhat Network ou Foundry Anvil |
| Appels de contrat Substrate | Les appels signés par une clé Substrate `nu…` ne produisent pas de reçu de transaction Ethereum. Les indexeurs EVM tiers ne les voient pas, tandis que l'explorateur Numen indexe leurs journaux et leurs transferts de jetons |
| `eth_call` avec `gas` | Passer explicitement un champ `gas` dans `eth_call` vérifie que `from` détient au moins `gas` multiplié par les frais de base. Omettez `gas` lors des simulations en lecture seule depuis une adresse sans solde |
| Gaz des points de contrôle par bloc | `eth_estimateGas` s'exécute sur le dernier bloc. Les jetons qui écrivent un point de contrôle par bloc (comme `ERC20Votes`) donnent une estimation plus basse lorsque ce bloc comporte déjà un point de contrôle. Ajoutez une marge de gaz de 1,7x lors d'envois sur des blocs consécutifs |
| Collision lors du premier `CREATE` | Si une adresse n'ayant jamais signé de transaction tombe sur une adresse existante lors d'un déploiement `CREATE`, l'échec de création n'incrémente pas son nonce. Envoyez d'abord une transaction ordinaire depuis cette adresse |

## Exemples complets

Des configurations prêtes à l'emploi pour Hardhat, Foundry, ethers v6 et web3 v4 qui déploient un contrat, effectuent un transfert via `0x0802` et retirent des fonds vers un compte Substrate se trouvent dans le dépôt numen sous [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling). Lancez un nœud de développement local associé à `eth-rpc` pour les exécuter.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Les exemples utilisent les comptes de développement Ethereum préfinancés documentés dans ce répertoire. Ces clés sont publiques, ne les utilisez jamais sur le mainnet ni sur le testnet.

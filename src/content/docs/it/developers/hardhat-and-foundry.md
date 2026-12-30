---
title: "Hardhat e Foundry"
description: "Collega gli strumenti Ethereum a Numen, verifica i contratti su Sourcify e usa NUMN nativo tramite l’interfaccia ERC20."
sidebar:
  order: 3
---

Numen esegue una EVM completa su `pallet-revive`. L’RPC pubblico espone i namespace Ethereum e Substrate allo stesso URL. Negli strumenti Ethereum basta quindi aggiungere la rete. Trovi gli ID delle chain e gli endpoint di entrambe le reti nella pagina [Risorse](/it/start/resources/).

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

## Verificare i sorgenti di un contratto

La mainnet (`32026`) e la testnet (`320261`) di Numen sono entrambe registrate su [Sourcify](https://sourcify.dev). Segui la [guida alla verifica su Sourcify](https://docs.sourcify.dev/docs/how-to-verify/) per usare Hardhat, Foundry o l’interfaccia web. Appena Sourcify conferma la corrispondenza dei sorgenti, l’[explorer](https://explorer.numen-network.org) mostra automaticamente i file con la sintassi evidenziata nella scheda **Contract** della pagina del contratto o del token.

## NUMN nativo tramite ERC20

All’indirizzo `0x0000000000000000000000000000000000000802` la moneta nativa è accessibile tramite l’interfaccia standard ERC20 (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` e `allowance`). Le chiamate passano direttamente al pallet balances. I contratti possono quindi trasferire NUMN nativi senza ricorrere a un token wrapped. Per lo stesso account `balanceOf` restituisce lo stesso saldo di `eth_getBalance` e `totalSupply` corrisponde all’emissione totale di NUMN nativi.

Lo stesso contratto offre `deposit()` in stile WETH9. Restituisce `msg.value`, lasciando invariato il saldo netto, ed emette l’evento `Deposit`. Supporta anche `permit` secondo lo standard EIP-2612 (`permit`, `nonces` e `DOMAIN_SEPARATOR`). Con `withdraw(bytes32 dest, uint256 amount)` puoi [trasferire NUMN a un account Substrate](/it/wallet/transfer/#inviare-numn-dallaccount-di-unestensione-evm).

I contratti precompilati standard di Ethereum occupano gli indirizzi da `0x1` a `0x8`. Il bytecode compilato per Ethereum funziona quindi senza modifiche.

## Gas, commissioni e depositi per lo storage

Le transazioni EVM e Substrate condividono un moltiplicatore delle commissioni legato alla congestione. Il valore di riferimento è 1.000 gwei e il calcolo è calibrato per mantenere un trasferimento di moneta nativa entro 21.000 unità di gas. Il limite per transazione è di 16.777.216 unità di gas (EIP-7825).

La pubblicazione del bytecode e la scrittura di nuovi dati nello storage del contratto bloccano un deposito rimborsabile in NUMN. L’importo dipende dal numero di byte e di voci nel trie. Per un contratto di grandi dimensioni (da 16 a 24 KB) il cui codice non è ancora sulla blockchain servono da circa 4,4 a 6,2 NUMN. Riutilizzare codice già presente richiede molto meno. Se la chiamata libera abbastanza spazio da ottenere un rimborso superiore alla commissione di esecuzione, la ricevuta riporta `gasUsed` pari a `0`.

## Note su RPC ed esecuzione

| Voce | Comportamento su Numen |
| --- | --- |
| `eth_getLogs` | Esamina fino a 1.024 blocchi e restituisce al massimo 10.000 log per chiamata. Oltre questa soglia tronca i risultati senza segnalare errori. Nei periodi di attività intensa, suddividi le richieste in intervalli di blocchi più piccoli |
| `eth_subscribe` | Supporta `newHeads` e `logs`. Gli aggiornamenti di `logs` arrivano quando GRANDPA finalizza il blocco. Non sono disponibili il polling dei filtri (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` e `trace_*` |
| RPC per test locali | I nodi Numen non supportano strumenti di sviluppo come `evm_snapshot`, `evm_increaseTime` e `loadFixture` di Hardhat. Esegui i test unitari che li richiedono su Hardhat Network o Foundry Anvil |
| Chiamate ai contratti da Substrate | Le chiamate firmate con una chiave Substrate `nu…` non generano ricevute di transazione Ethereum. Gli indicizzatori EVM di terzi non le vedono, ma l’explorer di Numen ne indicizza i log e i trasferimenti di token |
| `eth_call` con `gas` | Se specifichi `gas` nella chiamata `eth_call`, il nodo verifica che il saldo di `from` sia almeno pari a `gas` moltiplicato per la commissione di base. Nelle simulazioni da indirizzi senza fondi ometti `gas` |
| Gas per i checkpoint per blocco | `eth_estimateGas` esegue la stima sull’ultimo blocco. Per i token che scrivono un checkpoint per blocco, come `ERC20Votes`, la stima risulta più bassa se nel blocco esiste già un checkpoint. Per invii in blocchi consecutivi usa 1,7 volte il gas stimato |
| Collisione al primo `CREATE` | Se un indirizzo che non ha mai firmato una transazione tenta un deploy con `CREATE` e l’indirizzo di destinazione esiste già, il tentativo fallito non incrementa il nonce del mittente. Invia prima una normale transazione da quell’indirizzo |

## Esempi pratici

Nel repository numen, in [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling), trovi esempi per Hardhat, Foundry, ethers v6 e web3 v4. Mostrano come pubblicare un contratto, trasferire NUMN tramite `0x0802` e prelevarli su un account Substrate. Per provarli avvia un nodo di sviluppo locale insieme a `eth-rpc`.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Gli esempi usano gli account di sviluppo Ethereum con saldo iniziale descritti in quella cartella. Le loro chiavi sono pubbliche. Non usarle mai sulla mainnet o sulla testnet.

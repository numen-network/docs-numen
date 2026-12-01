---
title: Hardhat und Foundry
description: Ethereum-Tooling mit Numen verbinden, Smart Contracts auf Sourcify verifizieren und native NUMN wie einen ERC20-Token nutzen.
sidebar:
  order: 3
---

Numen betreibt eine vollwertige EVM auf Basis von `pallet-revive`. Der öffentliche RPC stellt den Ethereum-Namensraum unter derselben URL bereit wie den Substrate-RPC, sodass in Ethereum-Werkzeugen lediglich ein Netzwerkeintrag ergänzt werden muss. Die Chain-IDs und Endpunkte beider Netzwerke stehen auf der Seite [Ressourcen](/de/start/resources/).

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

## Contract-Quellcode verifizieren

Sowohl das Numen-Mainnet (`32026`) als auch das Testnet (`320261`) sind bei [Sourcify](https://sourcify.dev) registriert. Folge der [Sourcify-Verifizierungsanleitung](https://docs.sourcify.dev/docs/how-to-verify/), um deine Contracts mit Hardhat, Foundry oder über die Weboberfläche zu verifizieren. Sobald Sourcify deinen Quellcode abgeglichen hat, zeigt der [Explorer](https://explorer.numen-network.org) die hervorgehobenen Quelldateien automatisch im Reiter **Contract** auf der jeweiligen Contract- oder Token-Seite an.

## Native NUMN als ERC20

Der native Coin ist unter der Adresse `0x0000000000000000000000000000000000000802` über die Standard-ERC20-Schnittstelle (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` und `allowance`) ansprechbar, die direkt an das Balances-Pallet angebunden ist. Smart Contracts können darüber native NUMN ohne Wrapped-Token bewegen. `balanceOf` stimmt für dasselbe Konto mit `eth_getBalance` überein und `totalSupply` entspricht der gesamten nativen Umlaufmenge.

Derselbe Contract bietet außerdem eine `deposit()`-Funktion im WETH9-Stil (die `msg.value` sofort zurückerstattet, sodass der Nettosaldo unverändert bleibt, während ein `Deposit`-Event ausgelöst wird) sowie `permit` nach EIP-2612 (`permit`, `nonces` und `DOMAIN_SEPARATOR`). Darüber hinaus stellt er `withdraw(bytes32 dest, uint256 amount)` bereit, um [NUMN auf ein Substrate-Konto zu übertragen](/de/wallet/transfer/#numn-von-einem-evm-erweiterungskonto-senden).

Die Standard-Precompiles von Ethereum liegen unter `0x1` bis `0x8`, sodass für Ethereum kompilierter Bytecode unverändert funktioniert.

## Gas, Gebühren und Storage-Kautionen

EVM- und Substrate-Transaktionen teilen sich denselben auslastungsabhängigen Gebührenmultiplikator, der bei 1000 Gwei verankert und so skaliert ist, dass ein nativer Transfer innerhalb von 21.000 Gas bleibt. Eine einzelne Transaktion ist auf maximal 16.777.216 Gas begrenzt (EIP-7825).

Das Deployen von Bytecode und das Anlegen neuer Storage-Einträge sperren rückerstattbare NUMN-Kautionen, deren Höhe sich nach der Byte-Anzahl und den Trie-Einträgen richtet. Das erstmalige Deployen eines größeren neuen Contracts (16 bis 24 KB), dessen Code noch nicht auf der Chain liegt, erfordert rund 4,4 bis 6,2 NUMN, während die Wiederverwendung von bereits vorhandenem Code deutlich weniger kostet. Wenn ein Aufruf so viel Speicher freigibt, dass die zurückerstattete Kaution die Ausführungsgebühr übersteigt, weist der Transaktionsbeleg `gasUsed` als `0` aus.

## Hinweise zu RPC und Ausführung

| Punkt | Verhalten auf Numen |
| --- | --- |
| `eth_getLogs` | Durchsucht pro Aufruf höchstens 1.024 Blöcke und liefert maximal 10.000 Logs zurück. Ergebnisse mit mehr als 10.000 Logs werden ohne Fehlermeldung abgeschnitten, frage stark frequentierte Bereiche daher in kleineren Blockfenstern ab |
| `eth_subscribe` | Unterstützt `newHeads` und `logs` (`logs` sendet bei GRANDPA-Finalität). Filter-Polling (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` und `trace_*` werden nicht angeboten |
| Lokale Test-RPCs | Entwicklungshelfer wie `evm_snapshot`, `evm_increaseTime` und Hardhat `loadFixture` werden von einem Numen-Node nicht unterstützt. Führe Unit-Tests, die diese Methoden benötigen, auf dem Hardhat Network oder Foundry Anvil aus |
| Substrate-Contract-Aufrufe | Mit einem Substrate-Schlüssel (`nu…`) signierte Contract-Aufrufe erzeugen keine Ethereum-Transaktionsbelege. Externe EVM-Indexer sehen diese Aufrufe nicht, während der Numen-Explorer deren Logs und Token-Transfers regulär indiziert |
| `eth_call` mit `gas` | Wird bei `eth_call` explizit ein `gas`-Feld übergeben, prüft der Node, ob `from` mindestens über `gas` mal die Grundgebühr verfügt. Lass `gas` bei Testläufen von Konten ohne Guthaben weg |
| Checkpoint-Gas pro Block | `eth_estimateGas` simuliert auf dem neuesten Block. Token, die pro Block einen Checkpoint schreiben (wie `ERC20Votes`), schätzen den Gasbedarf niedriger ein, wenn in diesem Block bereits ein Checkpoint existiert. Plane beim Senden in aufeinanderfolgenden Blöcken einen 1,7-fachen Gas-Puffer ein |
| Kollision beim ersten `CREATE` | Trifft eine Adresse, die noch nie eine Transaktion signiert hat, beim ersten `CREATE`-Deployment auf eine bereits belegte Adresse, erhöht der fehlgeschlagene Aufruf ihre Nonce nicht. Sende von dieser Adresse zuerst eine normale Transaktion |

## Vollständige Beispiele

Fertige Konfigurationen für Hardhat, Foundry, ethers v6 und web3 v4, die einen Contract deployen, über `0x0802` überweisen und auf ein Substrate-Konto auszahlen, befinden sich im numen-Repository unter [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling). Starte zum Ausführen einen lokalen Dev-Node zusammen mit `eth-rpc`.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Die Beispiele nutzen die in diesem Verzeichnis dokumentierten, vorab aufgeladenen Ethereum-Entwicklerkonten. Diese privaten Schlüssel sind öffentlich bekannt und dürfen niemals im Mainnet oder Testnet verwendet werden.

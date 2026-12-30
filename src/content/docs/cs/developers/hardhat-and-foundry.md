---
title: "Hardhat a Foundry"
description: "Připojte nástroje pro Ethereum k síti Numen, ověřte kontrakty přes Sourcify a pracujte s nativním NUMN přes rozhraní ERC20."
sidebar:
  order: 3
---

Numen provozuje plnohodnotný EVM na `pallet-revive`. Veřejné RPC nabízí rozhraní Ethereum i Substrate na stejné adrese URL. V nástrojích pro Ethereum tak stačí přidat síť. ID řetězců a adresy pro obě sítě najdete na stránce [Zdroje](/cs/start/resources/).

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

## Ověření zdrojového kódu kontraktu

Na [Sourcify](https://sourcify.dev) je zaregistrovaná hlavní síť Numen (`32026`) i testovací síť (`320261`). Podle [návodu k ověření přes Sourcify](https://docs.sourcify.dev/docs/how-to-verify/) použijte Hardhat, Foundry nebo webové rozhraní. Jakmile Sourcify potvrdí shodu zdrojového kódu, [průzkumník bloků](https://explorer.numen-network.org) automaticky zobrazí soubory kontraktu se zvýrazněnou syntaxí na kartě **Contract** na stránce kontraktu nebo tokenu.

## Nativní NUMN přes rozhraní ERC20

Na adrese `0x0000000000000000000000000000000000000802` je nativní měna dostupná přes standardní rozhraní ERC20 (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` a `allowance`). Volání míří přímo do palety balances. Kontrakty tak převádějí nativní NUMN bez zabaleného tokenu. Pro stejný účet vrací `balanceOf` stejný zůstatek jako `eth_getBalance` a `totalSupply` odpovídá celkovému množství vydaných nativních mincí.

Tentýž kontrakt podporuje také `deposit()` ve stylu WETH9. Vrátí `msg.value`, takže se čistý zůstatek nezmění, a vyvolá událost `Deposit`. Navíc podporuje `permit` podle EIP-2612 (`permit`, `nonces` a `DOMAIN_SEPARATOR`). Pomocí `withdraw(bytes32 dest, uint256 amount)` můžete [převést NUMN na účet Substrate](/cs/wallet/transfer/#odeslání-numn-z-účtu-v-rozšíření-evm).

Standardní předkompilované kontrakty Etherea jsou na adresách `0x1` až `0x8`. Bajtový kód zkompilovaný pro Ethereum proto funguje beze změn.

## Gas, poplatky a kauce za úložiště

Transakce EVM i Substrate sdílejí násobitel poplatku podle vytížení sítě. Vychází z hodnoty 1 000 gwei a je nastaven tak, aby se převod nativní měny vešel do 21 000 jednotek gasu. Jedna transakce může spotřebovat nejvýš 16 777 216 jednotek gasu (EIP-7825).

Nasazení bajtového kódu a zápis nových dat do úložiště kontraktu zablokují vratnou kauci v NUMN. Výše závisí na počtu bajtů a položek ve stromu trie. U velkého kontraktu (16 až 24 KB), jehož kód v řetězci ještě není, počítejte přibližně se 4,4 až 6,2 NUMN. Při opětovném použití kódu je kauce výrazně nižší. Pokud volání uvolní tolik úložiště, že vrácená kauce převýší poplatek za provedení, v potvrzení transakce bude mít pole `gasUsed` hodnotu `0`.

## Poznámky k RPC a provádění transakcí

| Funkce | Chování v síti Numen |
| --- | --- |
| `eth_getLogs` | Jedno volání projde nejvýš 1 024 bloků a vrátí nejvýš 10 000 záznamů. Další záznamy se vynechají bez chyby. Úseky s velkým provozem proto rozdělte na menší rozsahy bloků |
| `eth_subscribe` | Podporuje `newHeads` a `logs`. Události `logs` odesílá po konečném potvrzení bloků protokolem GRANDPA. Pravidelné dotazování pomocí filtrů (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` ani `trace_*` není k dispozici |
| RPC pro místní testy | Uzel Numen nepodporuje pomocné funkce jako `evm_snapshot`, `evm_increaseTime` nebo `loadFixture` z Hardhatu. Jednotkové testy, které je potřebují, spusťte v Hardhat Network nebo Foundry Anvil |
| Volání kontraktů přes Substrate | U volání podepsaných klíčem Substrate `nu…` nevznikne potvrzení transakce Etherea. Externí indexery EVM je neuvidí, ale průzkumník Numen indexuje jejich záznamy a převody tokenů |
| `eth_call` s parametrem `gas` | Pokud v `eth_call` výslovně zadáte `gas`, ověří se, že adresa `from` má alespoň částku odpovídající součinu `gas` a základního poplatku. Při simulaci z adresy bez prostředků `gas` vynechte |
| Gas pro kontrolní bod v každém bloku | `eth_estimateGas` počítá odhad nad nejnovějším blokem. U tokenů, které zapisují jeden kontrolní bod na blok, například `ERC20Votes`, vyjde odhad nižší, pokud už v bloku kontrolní bod je. Při odesílání v po sobě jdoucích blocích použijte 1,7násobek odhadu |
| Kolize při prvním `CREATE` | Pokud adresa dosud nepodepsala žádnou transakci a při nasazení přes `CREATE` dojde ke kolizi s existující adresou, neúspěšné vytvoření nezvýší její nonce. Nejprve z této adresy odešlete jednu běžnou transakci |

## Ukázky k vyzkoušení

V repozitáři numen v adresáři [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) najdete příklady pro Hardhat, Foundry, ethers v6 a web3 v4. Ukazují nasazení kontraktu, převod přes `0x0802` a výběr na účet Substrate. Spusťte místní vývojový uzel spolu s `eth-rpc` a vyzkoušejte je.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Příklady používají vývojové účty Etherea s předem přidělenými prostředky, které jsou popsané v daném adresáři. Jejich klíče jsou veřejné. Nikdy je nepoužívejte v hlavní ani testovací síti.

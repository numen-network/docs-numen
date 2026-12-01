---
title: Hardhat i Foundry
description: Skonfiguruj narzędzia Ethereum dla sieci Numen, weryfikuj kontrakty w Sourcify i korzystaj z natywnego NUMN jako tokenu ERC20.
sidebar:
  order: 3
---

Numen uruchamia pełne środowisko EVM oparte na module `pallet-revive`. Publiczny serwer RPC udostępnia przestrzeń nazw Ethereum pod tym samym adresem URL co interfejs Substrate, dzięki czemu narzędzia Ethereum wymagają jedynie dodania wpisu sieci. Identyfikatory Chain ID oraz punkty końcowe dla obu sieci znajdują się na stronie [Zasoby](/pl/start/resources/).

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

## Weryfikacja kodu źródłowego kontraktu

Zarówno sieć Numen mainnet (`32026`), jak i testnet (`320261`) są zarejestrowane w serwisie [Sourcify](https://sourcify.dev). Kontrakt możesz zweryfikować za pomocą Hardhat, Foundry lub interfejsu webowego, postępując zgodnie z [poradnikiem weryfikacji Sourcify](https://docs.sourcify.dev/docs/how-to-verify/). Gdy Sourcify dopasuje kod źródłowy, [eksplorator](https://explorer.numen-network.org) automatycznie wyświetli pliki kontraktu z podświetlaniem składni w zakładce **Contract** na stronie kontraktu lub tokenu.

## Natywny NUMN jako ERC20

Natywna moneta jest wystawiona pod adresem `0x0000000000000000000000000000000000000802` ze standardowym interfejsem ERC20 (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` oraz `allowance`), kierowanym bezpośrednio do modułu sald (balances pallet). Kontrakty przesyłają przez niego natywne NUMN bez potrzeby opakowywania tokenu (wrapped token). Wartość `balanceOf` pokrywa się z wynikiem `eth_getBalance` dla tego samego konta, a `totalSupply` odpowiada całkowitej natywnej podaży w sieci.

Ten sam kontrakt udostępnia metodę `deposit()` w stylu WETH9 (zwracającą `msg.value`, dzięki czemu saldo netto pozostaje bez zmian, przy jednoczesnym wyemitowaniu zdarzenia `Deposit`) oraz mechanizm `permit` zgodny z EIP-2612 (`permit`, `nonces` oraz `DOMAIN_SEPARATOR`). Udostępnia także funkcję `withdraw(bytes32 dest, uint256 amount)` pozwalającą [przesłać NUMN na konto Substrate](/pl/wallet/transfer/#wysyłanie-numn-z-konta-rozszerzenia-evm).

Standardowe prekompilaty Ethereum znajdują się pod adresami od `0x1` do `0x8`, dzięki czemu kod bajtowy skompilowany dla Ethereum działa bez żadnych modyfikacji.

## Gaz, opłaty i depozyty za pamięć (storage)

Transakcje EVM oraz Substrate współdzielą jeden mnożnik opłat zależny od obciążenia sieci, zakotwiczony na poziomie 1000 gwei i przeskalowany tak, aby natywny przelew mieścił się w limicie 21 000 jednostek gazu. Pojedyncza transakcja może zużyć maksymalnie 16 777 216 gazu (EIP-7825).

Wdrożenie kodu bajtowego oraz zapis nowych danych w pamięci kontraktu blokują zwrotny depozyt w NUMN, wyliczany na podstawie liczby bajtów oraz wpisów w drzewie stanu (trie). Wdrożenie dużego nowego kontraktu (od 16 do 24 KB) wymaga około 4,4 do 6,2 NUMN, jeśli jego kod nie znajduje się jeszcze na łańcuchu, oraz znacznie mniej przy ponownym wykorzystaniu istniejącego kodu. Gdy wywołanie zwolni na tyle dużo pamięci, że zwracany depozyt przewyższa opłatę wykonawczą, potwierdzenie transakcji (receipt) raportuje `gasUsed` równe `0`.

## Uwagi dotyczące RPC i wykonania

| Pozycja | Zachowanie w sieci Numen |
| --- | --- |
| `eth_getLogs` | Skanuje maksymalnie 1024 bloki na jedno wywołanie i zwraca najwyżej 10 000 logów. Wyniki przekraczające 10 000 logów są obcinane bez zwracania błędu, dlatego przy gęstych zakresach stronicuj zapytania w mniejszych oknach bloków |
| `eth_subscribe` | Obsługuje `newHeads` oraz `logs` (zdarzenia `logs` są wysyłane po finalizacji GRANDPA). Odpytywanie filtrów (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` oraz `trace_*` nie są udostępniane |
| Lokalne testowe metody RPC | Metody pomocnicze takie jak `evm_snapshot`, `evm_increaseTime` czy `loadFixture` z Hardhat nie są obsługiwane przez węzeł Numen. Testy jednostkowe wymagające tych funkcji uruchamiaj na Hardhat Network lub Foundry Anvil |
| Wywołania kontraktów z poziomu Substrate | Wywołania podpisane kluczem Substrate `nu…` nie generują potwierdzeń transakcji (receipts) Ethereum. Zewnętrzne indeksery EVM ich nie zobaczą, natomiast eksplorator Numen indeksuje ich logi oraz transfery tokenów |
| `eth_call` z polem `gas` | Przekazanie jawnego pola `gas` w `eth_call` sprawdza, czy adres `from` posiada co najmniej iloczyn `gas` oraz opłaty bazowej (base fee). Pomijaj pole `gas` przy próbnych wywołaniach z kont bez środków |
| Gaz dla punktów kontrolnych na blok | `eth_estimateGas` wykonuje symulację na najnowszym bloku. Tokeny zapisujące jeden punkt kontrolny (checkpoint) na blok (takie jak `ERC20Votes`) oszacują niższy koszt, jeśli w danym bloku punkt kontrolny już powstał. Dodaj mnożnik bufora gazu 1,7x przy wysyłaniu transakcji w kolejnych blokach po sobie |
| Kolizja przy pierwszym `CREATE` | Jeśli adres, który nigdy wcześniej nie podpisał transakcji, trafi w istniejący już adres podczas wdrożenia przez `CREATE`, nieudane utworzenie nie zwiększy jego wartości nonce. Wyślij najpierw jedną zwykłą transakcję z tego adresu |

## Gotowe przykłady

Konfiguracje dla Hardhat, Foundry, ethers v6 oraz web3 v4, które wdrażają kontrakt, przesyłają środki przez `0x0802` i wypłacają je na konto Substrate, znajdują się w repozytorium numen w katalogu [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling). Aby je uruchomić, wystartuj lokalny węzeł deweloperski sparowany z procesem `eth-rpc`.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Przykłady te korzystają z zasilonych wcześniej deweloperskich kont Ethereum opisanych w tym katalogu. Klucze te są publiczne, nigdy nie używaj ich w sieci mainnet ani testnet.

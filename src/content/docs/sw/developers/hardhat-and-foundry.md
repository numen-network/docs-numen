---
title: "Hardhat na Foundry"
description: "Unganisha zana za Ethereum na Numen, thibitisha mikataba kwenye Sourcify na utumie NUMN asilia kupitia kiolesura cha ERC20."
sidebar:
  order: 3
---

Numen huendesha EVM kamili kwa `pallet-revive`. RPC ya umma hutoa huduma za Ethereum na Substrate kwenye URL moja. Unahitaji tu kuongeza mtandao kwenye zana za Ethereum. Utapata vitambulisho vya minyororo na anwani za huduma za mitandao yote miwili kwenye ukurasa wa [Nyenzo](/sw/start/resources/).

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

## Kuthibitisha msimbo wa chanzo wa mkataba

Mitandao yote miwili ya Numen, mtandao mkuu (`32026`) na wa majaribio (`320261`), imesajiliwa kwenye [Sourcify](https://sourcify.dev). Fuata [mwongozo wa uthibitishaji wa Sourcify](https://docs.sourcify.dev/docs/how-to-verify/) ukitumia Hardhat, Foundry au kiolesura cha wavuti. Sourcify ikithibitisha kuwa msimbo unalingana na mkataba, [kivinjari cha vitalu](https://explorer.numen-network.org) kitaonyesha faili za mkataba kiotomatiki zikiwa na rangi za kuonyesha sintaksia kwenye kichupo cha **Contract** katika ukurasa wa mkataba au tokeni.

## Kutumia NUMN asilia kupitia ERC20

Unaweza kufikia sarafu asilia kwenye anwani `0x0000000000000000000000000000000000000802` kupitia kiolesura cha kawaida cha ERC20 (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` na `allowance`). Miito huenda moja kwa moja kwenye pallet ya salio. Mikataba inaweza kuhamisha NUMN asilia bila tokeni nyingine inayoiwakilisha. Kwa akaunti ileile, `balanceOf` hurejesha salio sawa na `eth_getBalance`, na `totalSupply` hulingana na jumla ya sarafu asilia zilizotolewa.

Mkataba huohuo una `deposit()` inayofanya kazi kama ya WETH9. Hurejesha `msg.value` ili salio lisibadilike na kutoa tukio la `Deposit`. Pia hutumia `permit` ya EIP-2612 (`permit`, `nonces` na `DOMAIN_SEPARATOR`). Tumia `withdraw(bytes32 dest, uint256 amount)` ili [kuhamisha NUMN kwenda kwenye akaunti ya Substrate](/sw/wallet/transfer/#kutuma-numn-kutoka-akaunti-ya-kiendelezi-cha-evm).

Mikataba ya kawaida ya Ethereum iliyokusanywa mapema iko kwenye anwani `0x1` hadi `0x8`. Hivyo bytecode iliyokusanywa kwa Ethereum hufanya kazi bila kubadilishwa.

## Gesi, ada na amana za hifadhi

Miamala ya EVM na Substrate hutumia kizidishi kimoja cha ada kulingana na msongamano. Kiwango cha msingi ni gwei 1,000. Hesabu imepangwa ili uhamisho wa sarafu asilia usizidi vipimo 21,000 vya gesi. Muamala mmoja una kikomo cha vipimo 16,777,216 vya gesi (EIP-7825).

Kusambaza bytecode na kuandika data mpya kwenye hifadhi ya mkataba hufunga amana za NUMN zinazoweza kurejeshwa. Kiasi hutegemea idadi ya baiti na ya rekodi katika muundo wa trie. Mkataba mkubwa wa KB 16 hadi 24 ambao msimbo wake bado haupo kwenye mnyororo huhitaji takribani NUMN 4.4 hadi 6.2. Kutumia tena msimbo uliopo huhitaji kiasi kidogo zaidi. Mwito ukiachilia nafasi ya kutosha kiasi kwamba amana inayorejeshwa inazidi ada ya utekelezaji, risiti huonyesha `gasUsed` kuwa `0`.

## Maelezo ya RPC na utekelezaji

| Kipengele | Jinsi kinavyofanya kazi kwenye Numen |
| --- | --- |
| `eth_getLogs` | Kila mwito hukagua hadi vitalu 1,024 na kurejesha rekodi zisizozidi 10,000. Rekodi zaidi ya 10,000 huachwa bila ujumbe wa hitilafu. Gawa vipindi vyenye shughuli nyingi katika mafungu madogo ya vitalu |
| `eth_subscribe` | Inakubali `newHeads` na `logs`. Taarifa za `logs` hutumwa GRANDPA inapothibitisha kitalu kuwa cha mwisho. Kuulizia vichujio mara kwa mara kwa `eth_newFilter` na `eth_getFilterChanges` hakupatikani. Pia hakuna `newPendingTransactions`, `txpool_*` wala `trace_*` |
| RPC za majaribio kwenye kompyuta yako | Nodi ya Numen haina zana za majaribio kama `evm_snapshot`, `evm_increaseTime` na `loadFixture` ya Hardhat. Endesha majaribio ya vipengele yanayohitaji zana hizo kwenye Hardhat Network au Foundry Anvil |
| Miito ya mikataba kupitia Substrate | Miito iliyosainiwa kwa ufunguo wa Substrate `nu…` haitoi risiti za miamala ya Ethereum. Huduma za nje za faharasa za EVM haziioni. Kivinjari cha Numen huingiza kumbukumbu zake na uhamisho wa tokeni kwenye faharasa |
| `eth_call` yenye `gas` | Ukiweka `gas` waziwazi katika `eth_call`, nodi hukagua kama salio la `from` linafikia angalau thamani ya `gas` mara ada ya msingi. Ukiiga muamala kutoka anwani isiyo na fedha, usiweke `gas` |
| Gesi ya vituo vya ukaguzi kwa kila kitalu | `eth_estimateGas` hukadiria gesi kwa kutumia kitalu cha karibuni zaidi. Kwa tokeni zinazoandika kituo kimoja cha ukaguzi kwa kila kitalu, kama `ERC20Votes`, makadirio hupungua ikiwa kitalu hicho tayari kina kituo. Unapotuma miamala katika vitalu vinavyofuatana, tenga gesi mara 1.7 ya makadirio |
| Mgongano wa anwani katika `CREATE` ya kwanza | Ikiwa anwani haijawahi kusaini muamala na jaribio la kusambaza mkataba kwa `CREATE` likagonga anwani iliyopo, jaribio lililoshindwa haliongezi nonce ya mtumaji. Tuma muamala mmoja wa kawaida kutoka anwani hiyo kwanza |

## Mifano ya kujaribu

Katika hazina ya numen, saraka ya [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) ina mifano ya Hardhat, Foundry, ethers v6 na web3 v4 inayosambaza mkataba, kuhamisha fedha kupitia `0x0802` na kutoa NUMN kwenda kwenye akaunti ya Substrate. Ili kuijaribu, anzisha nodi ya usanidi kwenye kompyuta yako pamoja na `eth-rpc`.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Mifano hutumia akaunti za majaribio za Ethereum zenye fedha tayari zilizoelezwa katika saraka hiyo. Funguo zake ni za umma. Usizitumie kamwe kwenye mtandao mkuu wala wa majaribio.

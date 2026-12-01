---
title: Hardhat ve Foundry
description: Ethereum araçlarını Numen'e yönlendirin, sözleşmeleri Sourcify üzerinde doğrulayın ve yerel NUMN tokenını ERC20 olarak kullanın.
sidebar:
  order: 3
---

Numen, `pallet-revive` üzerinde tam kapsamlı bir EVM çalıştırır. Genel RPC uç noktası Ethereum isim alanını Substrate ile aynı URL üzerinden sunduğu için Ethereum araçlarına yalnızca bir ağ tanımı eklemek yeterlidir. Her iki ağın zincir ID değerleri ve uç noktaları [Kaynaklar](/tr/start/resources/) sayfasında yer alır.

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

## Sözleşme kaynak kodunu doğrulama

Numen mainnet (`32026`) ve testnet (`320261`) ağlarının her ikisi de [Sourcify](https://sourcify.dev) üzerinde kayıtlıdır. [Sourcify doğrulama rehberini](https://docs.sourcify.dev/docs/how-to-verify/) izleyerek Hardhat, Foundry veya web arayüzü ile doğrulama yapabilirsiniz. Sourcify kaynak kodunuzu eşleştirdiğinde [blok gezgini](https://explorer.numen-network.org), sözleşme veya token sayfasındaki **Contract** sekmesi altında renklendirilmiş sözleşme dosyalarını otomatik olarak gösterir.

## Bir ERC20 olarak yerel NUMN

Yerel coin, doğrudan balances paletine yönlendirilen standart ERC20 arayüzü (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` ve `allowance`) ile `0x0000000000000000000000000000000000000802` adresinde sunulur. Sözleşmeler sarılmış (wrapped) bir tokena ihtiyaç duymadan yerel NUMN varlığını bu adres üzerinden taşır. Aynı hesap için `balanceOf` değeri `eth_getBalance` ile, `totalSupply` değeri ise yerel toplam arz ile birebir eşleşir.

Aynı sözleşme WETH9 tarzı `deposit()` fonksiyonunu (net bakiye değişmeden `Deposit` olayı yayınlayacak şekilde `msg.value` tutarını iade eder) ve EIP-2612 `permit` desteğini (`permit`, `nonces` ve `DOMAIN_SEPARATOR`) ekler. Ayrıca [bir Substrate hesabına NUMN aktarmak](/tr/wallet/transfer/#evm-uzantı-hesabından-numn-gönderme) için `withdraw(bytes32 dest, uint256 amount)` fonksiyonunu sunar.

Standart Ethereum ön derlemeleri `0x1` ile `0x8` adresleri arasında yer alır, böylece Ethereum için derlenmiş bayt kodu değişiklik gerektirmeden çalışır.

## Gas, ücretler ve depolama depozitoları

EVM ve Substrate işlemleri, 1000 gwei seviyesine sabitlenmiş ve yerel bir transferi 21.000 gas içinde tutacak şekilde ölçeklenmiş tek bir tıkanıklık ücret çarpanını paylaşır. Tek bir işlem en fazla 16.777.216 gas ile sınırlıdır (EIP-7825).

Bayt kodu dağıtmak ve yeni sözleşme depolama alanları yazmak, bayt ve trie öğesi sayısına göre hesaplanan iade edilebilir NUMN depozitoları kilitler. Büyük boyutlu yeni bir sözleşmeyi (16 ila 24 KB) kodu henüz zincirde yokken dağıtmak yaklaşık 4,4 ila 6,2 NUMN gerektirir, mevcut kodu yeniden kullanırken ise çok daha az tutar. Bir çağrı, iade edilen depozitonun yürütme ücretini aşacağı kadar depolama alanı boşalttığında işlem makbuzu `gasUsed` değerini `0` olarak bildirir.

## RPC ve yürütme notları

| Öğe | Numen üzerindeki davranışı |
| --- | --- |
| `eth_getLogs` | Çağrı başına en fazla 1.024 blok tarar ve en fazla 10.000 günlük döndürür. 10.000 günlüğü aşan sonuçlar hata vermeden kesilir, bu nedenle yoğun aralıkları daha küçük blok pencereleriyle sayfalandırın |
| `eth_subscribe` | `newHeads` ve `logs` aboneliklerini destekler (`logs` GRANDPA kesinliğinde gönderilir). Filtre yoklama (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` ve `trace_*` sunulmaz |
| Yerel test RPC'leri | `evm_snapshot`, `evm_increaseTime` ve Hardhat `loadFixture` gibi geliştirme yardımcıları Numen düğümünde desteklenmez. Bunlara ihtiyaç duyan birim testlerini Hardhat Network veya Foundry Anvil üzerinde çalıştırın |
| Substrate sözleşme çağrıları | Bir Substrate `nu…` anahtarıyla imzalanan çağrılar Ethereum işlem makbuzu üretmez. Üçüncü taraf EVM indeksleyicileri bunları görmezken Numen blok gezgini bu çağrıların günlüklerini ve token transferlerini indeksler |
| `gas` içeren `eth_call` | `eth_call` içinde açıkça bir `gas` alanı geçildiğinde `from` adresinin en az `gas` çarpı taban ücret kadar bakiyeye sahip olup olmadığı kontrol edilir. Bakiyesiz adreslerden yapılan deneme çağrılarında `gas` alanını boş bırakın |
| Blok başına kontrol noktası gas tahmini | `eth_estimateGas` en son blok üzerinde çalışır. Blok başına bir kontrol noktası yazan tokenlar (örneğin `ERC20Votes`), söz konusu blokta zaten bir kontrol noktası varsa daha düşük tahmin verir. Ardışık bloklarda işlem gönderirken 1,7 kat gas payı ekleyin |
| İlk `CREATE` çakışması | Daha önce hiç işlem imzalamamış bir adres bir `CREATE` dağıtımında mevcut bir adrese denk gelirse başarısız olan oluşturma işlemi adresin nonce değerini ilerletmez. Önce o adresten normal bir işlem gönderin |

## Uygulamalı örnekler

Bir sözleşme dağıtan, `0x0802` üzerinden transfer yapan ve bir Substrate hesabına çekim yapan Hardhat, Foundry, ethers v6 ve web3 v4 kurulumları numen deposundaki [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) dizininde bulunur. Bunları çalıştırmak için `eth-rpc` ile eşleştirilmiş yerel bir geliştirme düğümü başlatın.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Örnekler ilgili dizinde belgelenen önceden fonlanmış Ethereum geliştirme hesaplarını kullanır. Bu anahtarlar herkese açıktır, bunları mainnet veya testnet üzerinde asla kullanmayın.

---
title: Hardhat and Foundry
description: Arahkan tooling Ethereum ke Numen, verifikasi kontrak di Sourcify dan perlakukan NUMN native sebagai ERC20.
sidebar:
  order: 3
---

Numen menjalankan EVM penuh di `pallet-revive`. RPC publik melayani namespace Ethereum pada URL yang sama dengan namespace Substrate, sehingga tool Ethereum hanya memerlukan entri jaringan. Chain ID dan endpoint untuk kedua jaringan ada di halaman [Sumber Daya](/en/start/resources/).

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

## Verifikasi source kontrak

Mainnet Numen (`32026`) dan testnet (`320261`) keduanya terdaftar di [Sourcify](https://sourcify.dev). Verifikasi dengan Hardhat, Foundry, atau UI web dengan mengikuti [panduan verifikasi Sourcify](https://docs.sourcify.dev/docs/how-to-verify/). Setelah Sourcify mencocokkan source Anda, [explorer](https://explorer.numen-network.org) menampilkan file kontrak yang disorot secara otomatis di bawah tab **Contract** pada halaman kontrak atau token.

## NUMN native sebagai ERC20

Koin native terekspos di `0x0000000000000000000000000000000000000802` dengan antarmuka ERC20 standar (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` dan `allowance`), dirutekan langsung ke balances pallet. Kontrak memindahkan NUMN native melaluinya tanpa token wrapped. `balanceOf` cocok dengan `eth_getBalance` untuk akun yang sama, dan `totalSupply` cocok dengan total issuance native.

Kontrak yang sama menambahkan `deposit()` bergaya WETH9 (mengembalikan `msg.value` sehingga saldo bersih tetap tidak berubah sambil meng-emit `Deposit`) dan `permit` EIP-2612 (`permit`, `nonces` dan `DOMAIN_SEPARATOR`). Kontrak ini juga mengekspos `withdraw(bytes32 dest, uint256 amount)` untuk [memindahkan NUMN ke akun Substrate](/en/wallet/transfer/#send-numn-from-an-evm-extension-account).

Precompile standar Ethereum berada di `0x1` hingga `0x8`, sehingga bytecode yang dikompilasi untuk Ethereum bekerja tanpa perubahan.

## Gas, biaya, dan deposit penyimpanan

Transaksi EVM dan Substrate berbagi satu pengali biaya kongesti, dipatok pada 1000 gwei dan diskalakan agar transfer native tetap dalam 21.000 gas. Satu transaksi dibatasi maksimal 16.777.216 gas (EIP-7825).

Men-deploy bytecode dan menulis storage kontrak baru mengunci deposit NUMN yang dapat dikembalikan (refundable) yang ukurannya ditentukan oleh byte dan jumlah item trie. Men-deploy kontrak baru yang besar (16 hingga 24 KB) membutuhkan sekitar 4,4 hingga 6,2 NUMN saat kodenya belum ada di chain, dan jauh lebih sedikit saat menggunakan kembali kode yang sudah ada. Saat sebuah call membebaskan storage yang cukup sehingga deposit yang dikembalikan melebihi biaya eksekusi, receipt melaporkan `gasUsed` sebagai `0`.

## Catatan RPC dan eksekusi

| Item | Perilaku di Numen |
| --- | --- |
| `eth_getLogs` | Memindai paling banyak 1.024 block per panggilan dan mengembalikan paling banyak 10.000 log. Hasil di atas 10.000 log terpotong tanpa error, jadi lakukan paging pada rentang block yang sibuk dalam jendela block yang lebih kecil |
| `eth_subscribe` | Mendukung `newHeads` dan `logs` (`logs` di-push pada finalitas GRANDPA). Polling filter (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` dan `trace_*` tidak disediakan |
| RPC test lokal | Helper dev seperti `evm_snapshot`, `evm_increaseTime` dan `loadFixture` milik Hardhat tidak didukung pada node Numen. Jalankan unit test yang membutuhkannya di Hardhat Network atau Foundry Anvil |
| Panggilan kontrak Substrate | Panggilan yang ditandatangani oleh key Substrate `nu…` tidak menghasilkan receipt transaksi Ethereum. Indexer EVM pihak ketiga tidak akan melihatnya, sementara explorer Numen mengindeks log dan transfer tokennya |
| `eth_call` dengan `gas` | Melewatkan field `gas` secara eksplisit dalam `eth_call` memeriksa bahwa `from` memiliki setidaknya `gas` dikali base fee. Hilangkan `gas` pada dry run dari alamat yang tidak didanai |
| Gas checkpoint per block | `eth_estimateGas` berjalan pada block terbaru. Token yang menulis satu checkpoint per block (seperti `ERC20Votes`) mengestimasi lebih rendah saat block tersebut sudah memiliki checkpoint. Tambahkan buffer gas 1,7x saat mengirim dalam block berurutan |
| Tabrakan `CREATE` pertama | Jika alamat yang belum pernah menandatangani transaksi mengenai alamat yang sudah ada pada deployment `CREATE`, create yang gagal tidak memajukan nonce-nya. Kirim satu transaksi reguler dari alamat tersebut terlebih dahulu |

## Contoh yang sudah dikerjakan

Setup Hardhat, Foundry, ethers v6, dan web3 v4 yang men-deploy kontrak, melakukan transfer melalui `0x0802`, dan withdraw ke akun Substrate ada di repo numen di bawah [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling). Mulai node dev lokal yang dipasangkan dengan `eth-rpc` untuk menjalankannya.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Contoh-contoh tersebut menggunakan akun dev Ethereum yang sudah didanai (pre-funded) yang didokumentasikan di direktori tersebut. Key tersebut bersifat publik, jangan pernah menggunakannya di mainnet atau testnet.

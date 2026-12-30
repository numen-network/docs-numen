---
title: "Hardhat và Foundry"
description: "Kết nối công cụ Ethereum với Numen, xác minh hợp đồng trên Sourcify và dùng NUMN gốc qua giao diện ERC20."
sidebar:
  order: 3
---

Numen chạy EVM đầy đủ trên `pallet-revive`. RPC công khai cung cấp cả không gian tên Ethereum và Substrate tại cùng một URL. Bạn chỉ cần thêm cấu hình mạng vào công cụ Ethereum. Xem ID chuỗi và điểm cuối của cả hai mạng trên trang [Tài nguyên](/vi/start/resources/).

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

## Xác minh mã nguồn hợp đồng

Cả mạng chính (`32026`) và mạng thử nghiệm (`320261`) của Numen đều đã đăng ký trên [Sourcify](https://sourcify.dev). Làm theo [hướng dẫn xác minh của Sourcify](https://docs.sourcify.dev/docs/how-to-verify/) để xác minh bằng Hardhat, Foundry hoặc giao diện web. Khi Sourcify xác nhận mã nguồn khớp với hợp đồng, [trình khám phá khối](https://explorer.numen-network.org) tự động hiển thị các tệp mã nguồn có tô màu cú pháp trên thẻ **Contract** của trang hợp đồng hoặc token.

## Dùng NUMN gốc qua giao diện ERC20

Tại địa chỉ `0x0000000000000000000000000000000000000802`, bạn có thể dùng đồng tiền gốc qua giao diện ERC20 tiêu chuẩn (`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve` và `allowance`). Các lời gọi được chuyển thẳng đến pallet quản lý số dư. Nhờ đó, hợp đồng có thể chuyển NUMN gốc mà không cần token bọc. Với cùng một tài khoản, `balanceOf` trả về kết quả giống `eth_getBalance` và `totalSupply` bằng tổng lượng tiền gốc đã phát hành.

Hợp đồng này còn có `deposit()` theo kiểu WETH9. Hàm hoàn lại `msg.value` để số dư ròng không đổi nhưng vẫn phát sự kiện `Deposit`. Hợp đồng hỗ trợ `permit` theo EIP-2612 (`permit`, `nonces` và `DOMAIN_SEPARATOR`) cùng với `withdraw(bytes32 dest, uint256 amount)` để [chuyển NUMN sang tài khoản Substrate](/vi/wallet/transfer/#gửi-numn-từ-tài-khoản-của-tiện-ích-ví-evm).

Các hợp đồng biên dịch sẵn tiêu chuẩn của Ethereum nằm ở các địa chỉ từ `0x1` đến `0x8`. Mã byte biên dịch cho Ethereum chạy nguyên trạng trên Numen.

## Gas, phí và tiền đặt cọc lưu trữ

Giao dịch EVM và Substrate dùng chung hệ số điều chỉnh phí theo mức độ tắc nghẽn. Hệ số lấy mốc 1.000 gwei và được điều chỉnh để một giao dịch chuyển tiền gốc không vượt quá 21.000 gas. Mỗi giao dịch có giới hạn 16.777.216 gas (EIP-7825).

Khi triển khai mã byte hoặc ghi dữ liệu mới vào kho lưu trữ hợp đồng, một khoản đặt cọc có thể hoàn lại bằng NUMN sẽ bị khóa. Mức cọc phụ thuộc vào số byte và số mục trong cây trie. Triển khai một hợp đồng lớn (16 đến 24 KB) có mã chưa từng xuất hiện trên chuỗi cần khoảng 4,4 đến 6,2 NUMN. Dùng lại mã có sẵn sẽ tốn ít hơn nhiều. Nếu lời gọi giải phóng đủ dung lượng để tiền cọc hoàn lại vượt phí thực thi, biên nhận sẽ ghi `gasUsed` bằng `0`.

## Lưu ý về RPC và thực thi

| Mục | Cách hoạt động trên Numen |
| --- | --- |
| `eth_getLogs` | Mỗi lần gọi quét tối đa 1.024 khối và trả về tối đa 10.000 bản ghi nhật ký. Phần vượt quá 10.000 bị cắt bỏ mà không báo lỗi. Với các khoảng có nhiều hoạt động, hãy chia nhỏ phạm vi khối để phân trang |
| `eth_subscribe` | Hỗ trợ `newHeads` và `logs`. Thông báo `logs` được gửi khi GRANDPA xác nhận khối lần cuối. Không hỗ trợ truy vấn định kỳ qua bộ lọc (`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*` và `trace_*` |
| RPC kiểm thử cục bộ | Nút Numen không hỗ trợ các tiện ích như `evm_snapshot`, `evm_increaseTime` hay `loadFixture` của Hardhat. Chạy các bài kiểm thử đơn vị cần những tiện ích này trên Hardhat Network hoặc Foundry Anvil |
| Gọi hợp đồng qua Substrate | Lời gọi ký bằng khóa Substrate `nu…` không tạo biên nhận giao dịch Ethereum. Trình lập chỉ mục EVM bên thứ ba không thấy các lời gọi này, nhưng trình khám phá khối của Numen vẫn lập chỉ mục nhật ký và giao dịch chuyển token của chúng |
| `eth_call` có `gas` | Khi bạn truyền rõ trường `gas` vào `eth_call`, nút kiểm tra xem số dư của `from` có ít nhất bằng `gas` nhân với phí cơ sở hay không. Khi chạy thử từ địa chỉ không có tiền, hãy bỏ `gas` |
| Gas cho token ghi điểm kiểm tra theo khối | `eth_estimateGas` ước tính trên khối mới nhất. Với token ghi một điểm kiểm tra mỗi khối như `ERC20Votes`, mức ước tính sẽ thấp hơn nếu khối đó đã có điểm kiểm tra. Khi gửi giao dịch trong các khối liên tiếp, hãy dành 1,7 lần lượng gas ước tính |
| Trùng địa chỉ khi `CREATE` lần đầu | Nếu địa chỉ chưa từng ký giao dịch triển khai hợp đồng bằng `CREATE` nhưng trùng với địa chỉ đã có, lần triển khai thất bại không làm tăng nonce của người gửi. Hãy gửi một giao dịch thông thường từ địa chỉ đó trước |

## Ví dụ thực hành

Thư mục [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) trong kho numen có các ví dụ dùng Hardhat, Foundry, ethers v6 và web3 v4 để triển khai hợp đồng, chuyển qua `0x0802` và rút về tài khoản Substrate. Để chạy ví dụ, hãy khởi động nút phát triển cục bộ cùng với `eth-rpc`.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

Các ví dụ dùng tài khoản phát triển Ethereum có sẵn số dư được mô tả trong thư mục đó. Khóa của những tài khoản này đã công khai. Tuyệt đối không dùng chúng trên mạng chính hay mạng thử nghiệm.

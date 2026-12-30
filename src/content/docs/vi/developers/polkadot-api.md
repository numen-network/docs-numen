---
title: "Polkadot API"
description: "Truy cập mọi pallet, lời gọi và hằng số trong TypeScript với đầy đủ thông tin kiểu dữ liệu."
sidebar:
  order: 1
---

[Polkadot-API](https://papi.how) tạo bộ mô tả TypeScript từ siêu dữ liệu hiện tại của chuỗi. Mã của bạn có đầy đủ thông tin kiểu cho từng pallet, mục lưu trữ, lời gọi và hằng số. Bạn có thể đọc trực tiếp từ chuỗi các hạn mức chi tiêu, mức tiền đặt cọc, chuỗi ký tự nhận dạng giao thức PoScan và địa chỉ hợp đồng biên dịch sẵn ERC20 mà không cần ghi cố định trong mã.

## Tạo bộ mô tả

```bash
npm install polkadot-api
npx papi add numen -w wss://rpc.numen-network.org
```

Lệnh `papi add` lưu thông tin chuỗi dưới khóa `numen` trong `.papi/polkadot-api.json` và dùng thông tin đó để tạo gói `@polkadot-api/descriptors`. Sau khi nâng cấp runtime, chạy lại `npx papi` để cập nhật bộ mô tả.

## Kết nối

```ts
import { createClient } from "polkadot-api";
import { getWsProvider } from "polkadot-api/ws";
import { numen } from "@polkadot-api/descriptors";

const client = createClient(getWsProvider("wss://rpc.numen-network.org"));
const api = client.getTypedApi(numen);

const { data } = await api.query.System.Account.getValue(address);
console.log(data.free);

const protocol = await api.constants.Poscan.Protocol();
const caps = await api.constants.Origins.SpendCaps();
```

Khi truy vấn kho lưu trữ, dùng `getValue` để đọc một lần, `watchValue` để theo dõi thay đổi theo thời gian thực và `getEntries` để lấy toàn bộ bảng ánh xạ. Tạo lời gọi bằng `api.tx.Balances.transfer_keep_alive({ dest, value })` rồi ký bằng bất kỳ công cụ ký nào tương thích với PAPI. Bạn cũng có thể dùng tiện ích kiểu polkadot-js thông qua `polkadot-api/pjs-signer`.

## Polkadot.js

[Polkadot.js Apps](https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Frpc.numen-network.org) kết nối với RPC công khai mà không cần cấu hình. Trong mục Developer, bạn có thể truy cập mọi extrinsic và mục lưu trữ.

---
title: "API GraphQL"
description: "Tra cứu khối, giao dịch chuyển tiền, tài khoản và các dữ liệu khác trong chỉ mục của trình khám phá khối."
sidebar:
  order: 2
---

Trình khám phá khối lập chỉ mục dữ liệu trên chuỗi trong cơ sở dữ liệu và cung cấp dữ liệu qua GraphQL. Ai cũng có thể dùng điểm cuối công khai mà không cần khóa API hay tự chạy trình lập chỉ mục. Bạn có thể tra cứu khối, extrinsic, sự kiện, giao dịch chuyển tiền, tài khoản, danh tính, giao dịch EVM, token, hoạt động quản trị và khai thác.

## Điểm cuối

| Mạng | Điểm cuối |
| ------- | --------------------------------------------------- |
| Mạng chính | `https://graphql.numen-network.org/graphql` |
| Mạng thử nghiệm | `https://testnet.graphql.numen-network.org/graphql` |

Mở một điểm cuối trong trình duyệt để dùng GraphiQL. Bảng Docs liệt kê tất cả truy vấn, trường và bộ lọc. Trong bảng Explorer, đánh dấu các trường cần lấy để tạo truy vấn.

Cấu hình CORS cho phép trang web gọi API trực tiếp từ trình duyệt.

## Truy vấn đầu tiên

Trước hết, hãy kiểm tra xem chỉ mục đã đồng bộ đến khối nào.

```bash
curl https://graphql.numen-network.org/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ squidStatus { height finalizedHeight } }"}'
```

Mỗi loại thực thể có ba truy vấn. Lấy khối làm ví dụ. `blocks` trả về một danh sách và nhận các tham số `where`, `orderBy`, `limit` và `offset`. `blockById` trả về một dòng. `blocksConnection` phân trang bằng `first` và `after`, đồng thời yêu cầu có `orderBy`.

API không hỗ trợ đăng ký nhận cập nhật. Để phát hiện khối mới, hãy truy vấn `squidStatus` định kỳ.

## Tra cứu tài khoản

ID tài khoản là khóa công khai dài 32 byte ở dạng thập lục phân. Nếu bạn có địa chỉ SS58, hãy dùng [Polkadot-API](/vi/developers/polkadot-api/) chuyển địa chỉ thành ID trước khi truy vấn.

```ts
import { AccountId } from "polkadot-api";
import { toHex } from "polkadot-api/utils";

const address = "nu3oNksEGXV3Tsr4sBeRUpcfA5zYp4VvZ7t9uKVPMAe2UCo98";
const account = toHex(AccountId().enc(address));

const query = `query ($account: String!) {
  transfers(
    limit: 20
    orderBy: timestamp_DESC
    where: {
      OR: [{ from: { id_eq: $account } }, { to: { id_eq: $account } }]
    }
  ) {
    timestamp
    amount
    from { id }
    to { id }
    block { height finalized }
  }
}`;

const res = await fetch("https://graphql.numen-network.org/graphql", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ query, variables: { account } }),
});
const { data, errors } = await res.json();
```

Giá trị `amount` được trả về dưới dạng chuỗi theo đơn vị nhỏ nhất. NUMN có 18 chữ số thập phân.

## Giới hạn

| Hạng mục | Giới hạn | Khi vượt giới hạn |
| ------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Số yêu cầu | 30 yêu cầu mỗi phút cho mỗi địa chỉ IP, với IPv6 tính theo từng tiền tố /64 | HTTP 429 kèm tiêu đề `Retry-After` |
| Nội dung yêu cầu | 8 KB | HTTP 413 |
| Trường cấp gốc | 10 trường mỗi yêu cầu | HTTP 400 |
| Kích thước phản hồi | 10.000 nút mỗi yêu cầu, ước tính trước khi chạy truy vấn | `response might exceed the size limit` |
| Thời gian xử lý trong cơ sở dữ liệu | 3 giây cho mỗi câu lệnh SQL | `canceling statement due to statement timeout` |

Để ước tính kích thước, nhân số dòng với số trường. Mỗi đối tượng lồng nhau tính thêm một nút. Ví dụ, `blocks(limit: 1000) { height hash timestamp }` tốn khoảng 3.000 nút. Máy chủ coi danh sách thiếu `limit` là không giới hạn và từ chối truy vấn, trừ khi `where` lọc theo `id_eq` hoặc `id_in`. Kết nối không có `first` được tính là 100 dòng. Dữ liệu hình học của lưới rất lớn. `MinedObject.vertices` được tính là 1.000 nút và `MeshTopology.faces` là 400 nút. Vì vậy mỗi yêu cầu chỉ lấy được các đỉnh của tối đa chín đối tượng đã khai thác.

Các yêu cầu giống hệt nhau dùng chung kết quả trong bộ nhớ đệm trong thời gian ngắn. Phản hồi có thể chậm hơn dữ liệu mới nhất đến 5 giây.

## Xác nhận cuối cùng của khối

Chỉ mục cập nhật theo các khối mới nhất, kể cả khối chưa được GRANDPA xác nhận lần cuối. Khi chuỗi được tổ chức lại, các dòng thuộc những khối này có thể thay đổi hoặc biến mất. Trong kết quả `squidStatus`, `height` là độ cao của khối mới nhất đã lập chỉ mục, còn `finalizedHeight` là độ cao của khối mới nhất đã được xác nhận cuối cùng. Mỗi khối cũng có cờ `finalized`. Thêm `block { finalized }` vào truy vấn và chỉ xử lý dòng dữ liệu khi cờ có giá trị `true`.

## Phân trang khi tra cứu lịch sử

Giá trị `offset` càng lớn thì truy vấn càng chậm. Để duyệt danh sách dài, hãy sắp xếp theo một trường rồi tiếp tục từ giá trị cuối cùng đã nhận. Truy vấn dưới đây lấy 100 khối ngay trước độ cao 340.000. Để lấy trang tiếp theo, truyền độ cao thấp nhất của trang này vào `height_lt`.

```graphql
{
  blocks(
    limit: 100
    orderBy: height_DESC
    where: { height_lt: 340000 }
  ) {
    height
    hash
  }
}
```

Nếu vẫn còn nhiều kết quả sau khi lọc, việc tính `totalCount` có thể mất quá 3 giây và khiến truy vấn thất bại.

## Thay đổi lược đồ

Lược đồ không đảm bảo khả năng tương thích. Các trường và thực thể có thể bị thay đổi, đổi tên hoặc xóa mà không báo trước. Truy vấn hiện có vì thế có thể ngừng hoạt động. Xem lược đồ hiện tại trong [`squid/schema.graphql`](https://github.com/numen-network/explorer/blob/master/squid/schema.graphql) ở kho mã nguồn của trình khám phá khối.

## Tự chạy trình lập chỉ mục

Mọi người cùng sử dụng điểm cuối công khai. Nếu cần chạy truy vấn nặng hoặc liên tục, hãy chạy [các dịch vụ của trình khám phá khối](https://github.com/numen-network/explorer) trên nút lưu trữ toàn bộ lịch sử của bạn và tự đặt giới hạn.

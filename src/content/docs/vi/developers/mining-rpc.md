---
title: "RPC của nút đào"
description: "Các phương thức JSON-RPC của nút đào và cách mã hóa dấu niêm phong khối."
sidebar:
  order: 4
---

| Phương thức | Chức năng |
| --- | --- |
| `mining_getTask` | Trả về tác vụ hiện tại |
| `mining_subscribeTask` | Gửi tác vụ mới mỗi khi có thay đổi, khoảng một lần mỗi giây |
| `mining_submitSeal(preHash, seal)` | Nhận dấu niêm phong tìm được cho `preHash` và trả về `true` khi đã nhập khối |

Mỗi tác vụ có bốn trường.

| Trường | Ý nghĩa |
| --- | --- |
| `preHash` | Giá trị băm sơ bộ của khối dùng để tìm dấu niêm phong. Địa chỉ nhận thưởng của thợ đào đã được ràng buộc vào giá trị này thông qua digest trước khi chạy runtime |
| `difficulty` | Mức độ khó mà kết quả tính toán phải đạt |
| `miner` | Địa chỉ nhận thưởng ở định dạng SS58 |
| `protocol` | Giao thức `poscan-v1` quy định thuật toán, độ phân giải và cách lượng tử hóa khi tạo dấu niêm phong |

Nếu chuỗi đã tiến sang khối mới mà bạn gửi kết quả cho `preHash` cũ, nút trả về `false`. Khi chưa tạo xong tác vụ đầu tiên, nút trả về mã lỗi `9001`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"mining_getTask","params":[]}' \
  http://127.0.0.1:9944
```

## Dấu niêm phong khối

Dấu niêm phong gồm nonce và kết quả tính toán từ nonce đó, được mã hóa bằng SCALE.

```rust
pub struct Seal {
    pub nonce: U256,
    pub work: H256,
}
```

Nút giải mã dấu niêm phong, quét lại với cùng nonce rồi kiểm tra xem kết quả có khớp và đạt độ khó yêu cầu hay không. Nếu gửi sai kết quả, bạn chỉ mất khối đó. Sai lệch trong quá trình đào không bao giờ làm phân nhánh chuỗi.

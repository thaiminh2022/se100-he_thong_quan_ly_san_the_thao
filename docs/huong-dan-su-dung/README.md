# Hướng dẫn sử dụng – Hệ thống Quản lý Sân Thể thao (Issue `#50`, mục 4.3)

Mỗi vai trò có một trang hướng dẫn các việc chính, kèm ảnh chụp màn hình từ bản chạy với dữ liệu mẫu
(`npm run db:reset`, ngày chụp 21/12/2026).

| Vai trò                  | Trang hướng dẫn                              | Tài khoản mẫu                               |
| ------------------------ | -------------------------------------------- | ------------------------------------------- |
| Khách vãng lai           | [khach-vang-lai.md](khach-vang-lai.md)       | không cần đăng nhập                         |
| Khách có tài khoản       | [khach-hang.md](khach-hang.md)               | `khach01@test.local` … `khach30@test.local` |
| Lễ tân                   | [le-tan.md](le-tan.md)                       | `letan@test.local`                          |
| Chủ trung tâm            | [chu-trung-tam.md](chu-trung-tam.md)         | `chutrungtam@test.local`                    |
| Kế toán                  | [ke-toan.md](ke-toan.md)                     | `ketoan@test.local`                         |
| Quản lý vật tư / Canteen | [quan-ly-vat-tu.md](quan-ly-vat-tu.md)       | `vattu@test.local`                          |
| Nhân viên vệ sinh        | [nhan-vien-ve-sinh.md](nhan-vien-ve-sinh.md) | `vesinh@test.local`                         |

Mật khẩu chung của mọi tài khoản mẫu: `MatKhau123!`.

## Dùng chung cho mọi vai trò

- **Đăng nhập:** bấm **Đăng nhập** ở góc phải, nhập email và mật khẩu. Nhân viên được đưa vào
  **Cổng vận hành** (`/quan-ly`) với menu bên trái chỉ gồm các phân hệ của vai trò mình; khách hàng
  quay về trang công khai.
- **Quên mật khẩu:** trang đăng nhập → **Quên mật khẩu**, nhận email đặt lại.
- **Không có quyền:** mở một trang ngoài vai trò (kể cả gõ thẳng địa chỉ) sẽ ra màn hình
  "Bạn không có quyền truy cập trang này" (HTTP 403). Quyền được kiểm tra ở máy chủ, không chỉ ẩn nút.
- **Giờ hiển thị:** mọi thời gian là giờ Việt Nam (GMT+7). Tiền là VNĐ, số nguyên.
- **Thanh toán:** cổng thanh toán là bản giả lập, mọi màn hình thanh toán có nhãn **Thanh toán thử nghiệm**.
- **Thông báo:** nút **Thông báo** trên thanh trên cùng của nhân viên hiện số tin chưa đọc
  (ví dụ cảnh báo tồn kho, sự cố mới).

![Màn hình không có quyền](../images/huong-dan/ke-toan-5-khong-co-quyen-dat-san.jpg)

## Tái tạo ảnh chụp

Ảnh nằm ở `docs/images/huong-dan/`. Để chụp lại sau khi đổi giao diện: `npm run db:reset`,
`npm run build && npm start`, rồi đăng nhập từng tài khoản mẫu và chụp ở cửa sổ 1440×900.

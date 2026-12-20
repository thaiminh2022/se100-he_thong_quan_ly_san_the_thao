# Hướng dẫn cho Quản lý vật tư / Canteen

Bạn **làm được:** lập phiếu nhập / xuất / báo hỏng kho, theo dõi dụng cụ đang cho thuê, xử lý dụng cụ
hư hỏng / mất, nhận cảnh báo tồn và tạo yêu cầu bổ sung kho, báo sự cố sân.
Bạn **không được:** xem báo cáo doanh thu, đổi giá sân.

Tài khoản mẫu: `vattu@test.local`, mật khẩu `MatKhau123!`.

[← Mục lục hướng dẫn](README.md)

## 1. Tổng quan kho

Menu có **Tổng quan kho**, **Kho & vật tư** và **Báo sự cố sân**. Nút **Thông báo** hiện cảnh báo khi một
mặt hàng xuống dưới mức tồn tối thiểu.

![Tổng quan kho](../images/huong-dan/vat-tu-1-tong-quan.jpg)

## 2. Nhập, xuất, báo hỏng

Menu **Kho & vật tư** → **Lập phiếu biến động kho**:

1. Chọn **Loại phiếu**: Phiếu nhập kho, Phiếu xuất kho hoặc Báo hỏng.
2. Chọn mặt hàng / dụng cụ (danh sách hiện tồn và số khả dụng), nhập số lượng, đơn giá, ghi chú.
3. Bấm **Ghi nhận phiếu kho**. Hệ thống không cho tồn kho âm; mọi biến động đều có phiếu truy vết.

Bảng **Tồn kho hàng hóa & dụng cụ** phân biệt **Tồn kho** (tổng) và **Khả dụng** (trừ phần đang cho thuê).

![Kho và vật tư](../images/huong-dan/vat-tu-2-kho-vat-tu.jpg)

## 3. Dụng cụ cho thuê, hư hỏng và đền bù

Kéo xuống trên cùng trang **Kho & vật tư**:

- **Dụng cụ đang cho thuê**: phiếu thuê đang mở theo lượt đặt.
- **Xử lý dụng cụ hư hỏng / mất**: chọn mức độ (nhẹ / nặng / mất); hệ thống đề xuất mức đền bù theo khấu
  hao, bạn xác nhận mức cuối. Khoản đền bù được cộng vào hóa đơn của lượt.
- **Cảnh báo tồn tối thiểu & Yêu cầu bổ sung kho**: tạo yêu cầu nhập thêm cho mặt hàng sắp hết.

> **Lưu ý:** việc bán F&B và cho thuê dụng cụ **gắn vào một lượt đặt** hiện thao tác trên trang hóa đơn
> của lễ tân (`/le-tan/hoa-don/<mã đặt>`), trang này chưa mở cho vai trò Quản lý vật tư.

## 4. Không có quyền xem doanh thu

Mở **Kế toán & doanh thu** bằng tài khoản vật tư sẽ ra màn hình không có quyền.

![Không có quyền xem doanh thu](../images/huong-dan/vat-tu-3-khong-co-quyen-doanh-thu.jpg)

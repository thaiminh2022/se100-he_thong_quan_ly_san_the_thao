# Hướng dẫn cho Kế toán

Bạn **làm được:** đối soát ca, theo dõi công nợ khách cố định, nhập chi phí vận hành, xem báo cáo tài
chính và sổ cái, theo dõi hoàn tiền.
Bạn **không được:** tạo / hủy lịch đặt sân (trang Đặt sân tại quầy trả về "không có quyền").

Tài khoản mẫu: `ketoan@test.local`, mật khẩu `MatKhau123!`.

[← Mục lục hướng dẫn](README.md)

## 1. Tổng quan kế toán

Menu bên trái chỉ có 4 mục: **Tổng quan kế toán**, **Đối soát ca làm**, **Kế toán & doanh thu**,
**Theo dõi hoàn tiền**.

![Tổng quan kế toán](../images/huong-dan/ke-toan-1-tong-quan.jpg)

## 2. Báo cáo doanh thu và lấp đầy

Menu **Kế toán & doanh thu**, thẻ **Doanh thu**:

1. Chọn **Từ ngày / Đến ngày** và **Nhóm theo**, hoặc bấm kỳ nhanh (Hôm nay, 7 ngày qua, Tháng này,
   **Tuần mẫu 16–22/11/2026**…), rồi **Xem báo cáo**.
2. Đọc: doanh thu tiền sân (chỉ lượt **Hoàn thành**), giờ bán và tỷ lệ lấp đầy, tách thấp điểm / cao điểm,
   doanh thu theo môn, dòng tiền theo phương thức (thu, hoàn, thực thu).

Với dữ liệu mẫu, kỳ **Tuần mẫu** cho doanh thu **17.420.000 đ** và lấp đầy **5%**, khớp số tính tay ở
[t16-du-lieu-mau.md](../t16-du-lieu-mau.md) (ca T16).

![Báo cáo doanh thu](../images/huong-dan/ke-toan-2-bao-cao-doanh-thu.jpg)

Các thẻ khác:

- **Công nợ & Ca**: công nợ khách cố định (lịch lặp lại chưa thu đủ) và thu / hoàn theo từng nhân viên thu ngân;
  hỗ trợ nút **Xuất CSV công nợ**.
- **Chi phí & Kho**: **Nhập chi phí vận hành** (điện nước, bảo trì, khác) và biên lợi nhuận.
- **Sổ cái**: toàn bộ giao dịch thu / hoàn / điều chỉnh, chỉ đọc; hỗ trợ **Xuất CSV** theo bộ lọc hiện tại (tối đa 5.000 dòng).

Ở thẻ **Doanh thu**, bấm **Xuất CSV** cạnh nút **Xem báo cáo** để tải số liệu kỳ đang chọn. Kế toán cũng có thể
mở **Nhật ký thao tác** (`/quan-ly/nhat-ky`, chỉ đọc) để đối chiếu lịch sử chỉnh sửa dữ liệu.

## 3. Đối soát ca

Menu **Đối soát ca làm**: mỗi ca có dự kiến và thực tế theo tiền mặt / POS / QR, chênh lệch và lý do do lễ
tân ghi. Kiểm tra xong, đánh dấu ca **Đã xử lý chênh lệch**.

![Đối soát ca](../images/huong-dan/ke-toan-3-doi-soat-ca.jpg)

## 4. Theo dõi hoàn tiền

Menu **Theo dõi hoàn tiền**: xem các yêu cầu hoàn tiền, trạng thái duyệt và chứng từ chi hoàn. Kế toán chỉ
theo dõi; việc duyệt thuộc Chủ trung tâm.

![Theo dõi hoàn tiền](../images/huong-dan/ke-toan-4-theo-doi-hoan-tien.jpg)

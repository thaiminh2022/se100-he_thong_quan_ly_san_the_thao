# Hướng dẫn cho Lễ tân

Bạn **làm được:** đặt / dời / hủy lịch, đặt hộ khách vãng lai, lịch lặp lại hằng tuần, check-in /
check-out, thu tiền tại quầy, lập hóa đơn gộp (F&B, thuê dụng cụ, giảm giá, voucher), tạo yêu cầu
hoàn tiền, mở / chốt ca, tạo và xác nhận ticket sự cố.
Bạn **không được:** sửa bảng giá, tự duyệt hoàn tiền, xem lãi lỗ toàn trung tâm.

Tài khoản mẫu: `letan@test.local`, mật khẩu `MatKhau123!`.

[← Mục lục hướng dẫn](README.md)

Sau khi đăng nhập, **Bảng điều phối quầy lễ tân** cho biết ca làm hiện tại (đã mở hay chưa), số lượt đang chờ,
số lượt chưa thu đủ hôm nay, thông báo chưa đọc và các lượt sắp check-in / thu tiền.

![Tổng quan quầy lễ tân](../images/huong-dan/le-tan-1-tong-quan.jpg)

## 1. Bắt đầu ca: mở ca làm

Mọi khoản thu tại quầy gắn với ca đang mở; chưa mở ca thì không thu tiền được.

1. Menu **Ca làm & Chốt ca**.
2. Nhập **Tiền mặt đầu ca** và ghi chú, bấm **Mở ca làm**.

![Ca làm và chốt ca](../images/huong-dan/le-tan-5-ca-lam.jpg)

## 2. Đặt sân tại quầy (đặt hộ)

1. Menu **Đặt sân tại quầy**. Lưới lịch và quy tắc giá / cọc 30% giống hệt đặt online (cùng một bước
   kiểm tra trùng lịch).
2. Chọn ô **Trống** trên lưới.
3. Ở khung **Thông tin khách đặt tại quầy** chọn **Khách vãng lai** (nhập họ tên, số điện thoại) hoặc
   **Khách có tài khoản** (tìm khách).
4. Xác nhận để tạo mã đặt ở trạng thái **Chờ cọc**, rồi thu cọc ngay tại quầy (mục 4).

![Đặt sân tại quầy](../images/huong-dan/le-tan-2-dat-san-tai-quay.jpg)

**Lịch lặp lại** (khách cố định): menu **Lịch lặp lại** → **Tạo chuỗi lịch lặp lại hằng tuần**
(sân, thứ, giờ, số tuần). Các tuần bị trùng được báo riêng. **Hủy chuỗi tương lai** hủy các buổi chưa chơi.

![Lịch lặp lại](../images/huong-dan/le-tan-6-lich-lap-lai.jpg)

## 3. Lịch hôm nay, check-in, check-out

Menu **Lịch hôm nay & Check-in** liệt kê lượt trong ngày theo giờ, kèm trạng thái lượt và thanh toán.

- Khách đến: bấm **Check-in** (lượt **Đã xác nhận** → **Đang sử dụng**).
- Khách chơi xong: bấm **Check-out & Chốt** để mở hóa đơn gộp. Nếu quá giờ kết thúc vượt ngưỡng cho phép,
  màn hình hiện cảnh báo **đề xuất phụ phí quá giờ** để nhân viên xác nhận thủ công (hệ thống không tự cộng).
- Quá giờ mà khách không đến, hệ thống tự đánh dấu **Vắng mặt** (mất cọc, cộng điểm phạt).

![Lịch hôm nay](../images/huong-dan/le-tan-3-lich-hom-nay-check-in.jpg)

## 4. Hóa đơn gộp và thu tiền

Nút **Hóa đơn** trên lịch hôm nay mở **Phiếu thanh toán nội bộ** theo bố cục 2 cột (cột trái ghim phiếu thu
có thể in, cột phải gồm 3 tab **Thu tiền** | **F&B & Thuê** | **Giảm giá & Điểm**):

1. Thêm dịch vụ phát sinh: **Bán nước / F&B**, **Cho thuê dụng cụ** (kèm cọc dụng cụ theo dõi riêng),
   **Áp dụng giảm giá**, **Áp dụng mã Voucher đã duyệt**.
2. Hệ thống tính **Tổng phải trả = Tiền sân + Dịch vụ + Phí phát sinh − Giảm giá** và
   **Còn phải thu = Tổng phải trả − (Đã thu − Đã hoàn)**.
3. Ở **Thu tiền tại quầy** chọn phương thức (tiền mặt, POS, QR tĩnh), nhập số tiền. Tiền mặt nhập
   **tiền khách đưa** để tính tiền thối; POS và QR tĩnh bắt buộc **mã tham chiếu**. (Ở màn hình thanh toán
   thử nghiệm và chi tiết lượt đặt có sẵn nút **Sao chép mã** / **Sao chép số tiền**.)
4. Sau khi thu đủ, bấm **Chốt tích điểm hội viên** để cộng điểm cho khách.

![Hóa đơn gộp](../images/huong-dan/le-tan-4-hoa-don-gop.jpg)

Giao dịch đã ghi **không sửa, không xóa** được. Nhập nhầm thì tạo giao dịch điều chỉnh hoặc yêu cầu hoàn.

## 5. Yêu cầu hoàn tiền

Menu **Yêu cầu hoàn tiền**: chọn lượt đặt, số tiền, lý do, bấm **Gửi yêu cầu hoàn tiền**. Yêu cầu ở trạng
thái **Chờ duyệt** cho tới khi Chủ trung tâm duyệt; bạn không tự duyệt được. Số hoàn không được vượt số đã
thu thành công.

## 6. Chốt ca

Cuối ca, ở **Ca làm & Chốt ca** nhập số **thực tế** tiền mặt / POS / QR. Hệ thống so với **dự kiến**
(đã trừ tiền hoàn trong ca). Có chênh lệch thì bắt buộc ghi **lý do** và người phụ trách; ca chuyển
**Chờ xử lý chênh lệch** để Kế toán đối soát.

## 7. Sự cố và đóng sân

Menu **Sự cố & Đóng sân**:

- **Báo cáo sự cố sân**: chọn sân, mức độ, vị trí, mô tả. Tích **Chuyển sân sang Bảo trì & chặn đặt mới**
  để khóa sân ngay.
- Ticket do khách báo: kiểm tra tại sân rồi bấm **Xác nhận & chặn sân** (sân chỉ chuyển Bảo trì sau bước này).
- **Tiếp nhận**: nhận xử lý ticket (chuyển **Đang xử lý**).
- Khi sân bảo trì, các lượt tương lai bị ảnh hưởng hiện ở cuối trang: chọn **đổi sân / giờ**,
  **hủy và hoàn tiền**, hoặc **cộng điểm bù** cho từng lượt.
- Sửa xong bấm **Đã khắc phục**; sân mở lại khi mọi ticket trên sân đã khắc phục.

![Sự cố và đóng sân](../images/huong-dan/le-tan-7-su-co.jpg)

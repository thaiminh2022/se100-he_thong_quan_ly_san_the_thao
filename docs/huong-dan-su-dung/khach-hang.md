# Hướng dẫn cho Khách hàng có tài khoản

Bạn **làm được:** đặt sân online, thanh toán cọc, dời / hủy lịch theo chính sách, xem lịch sử,
xem hạng hội viên và điểm, đánh giá sau khi chơi, báo sự cố.
Bạn **không xem được** lượt đặt của người khác.

Tài khoản mẫu: `khach01@test.local` … `khach30@test.local`, mật khẩu `MatKhau123!`.

[← Mục lục hướng dẫn](README.md)

## 1. Đặt sân online

1. Vào **Lịch trống**, chọn ngày (nút **Hôm nay** / **Ngày mai** hoặc ô lịch) và lọc theo môn.
2. Bấm một ô **Trống** để chọn giờ bắt đầu; bấm thêm ô kế tiếp cùng sân để kéo dài (bước 30 phút).
   Ô đang chọn hiện chữ **Chọn**.
3. Khung **Xác nhận khung giờ & báo giá** bên phải hiện tiền sân dự kiến, **cọc tối thiểu 30%** và
   chính sách hủy: hủy trước ≥ 24 giờ được hoàn cọc; hủy muộn hoặc vắng mặt mất cọc.
4. Tích **Tôi xác nhận đã xem giá sân, mức cọc 30%, chính sách hủy…** rồi bấm xác nhận.
5. Hệ thống tạo **mã đặt** (dạng `LD-…`) ở trạng thái **Chờ cọc** và giữ chỗ **10 phút**.
   Nếu khung vừa bị người khác đặt, bạn nhận thông báo trùng lịch kèm gợi ý khung khác.

![Chọn khung giờ và xem báo giá](../images/huong-dan/khach-hang-1-lich-trong-dat-san.jpg)

## 2. Thanh toán cọc (thử nghiệm)

1. Ở trang chi tiết lượt đặt, bấm **Thanh toán cọc (Thanh toán thử nghiệm)**.
2. Chọn **Đặt cọc tối thiểu** hoặc **Thanh toán toàn bộ**.
3. Bấm **Thanh toán thành công** để mô phỏng cổng trả về thành công. Lượt chuyển **Đã xác nhận**,
   trạng thái thanh toán đổi theo số đã trả, và hệ thống gửi email xác nhận (khi máy chủ đã cấu hình email).
   - **Thanh toán thất bại**: lượt vẫn Chờ cọc, bạn thử lại được trong thời gian giữ chỗ.
   - **Giao dịch treo**: giao dịch chờ xử lý; lễ tân đối soát sau.
   - **Gửi lại webhook cùng mã**: minh họa chống ghi trùng (T7), không tạo thêm giao dịch.
4. Quá 10 phút chưa cọc, lượt tự chuyển **Hết hạn** và khung giờ được giải phóng.

![Trang thanh toán thử nghiệm](../images/huong-dan/khach-hang-3-thanh-toan-thu-nghiem.jpg)

## 3. Dời lịch hoặc hủy

Trang chi tiết lượt đặt (`/dat-san/<mã đặt>`) có khối **Thao tác lượt đặt (C4)**:

- **Dời lịch / Đổi sân:** chọn sân, ngày, giờ mới rồi **Xác nhận dời lịch**. Lịch mới đi qua cùng kiểm tra
  trùng lịch. Khách không tự dời được khi đã vào khung hủy muộn (< 24 giờ) hoặc sang khung cần cọc cao
  hơn số đã trả; khi đó hãy liên hệ lễ tân.
- **Hủy lượt đặt:** hệ thống tính phí hủy theo chính sách đã chụp lúc đặt; khoản được hoàn tạo yêu cầu
  hoàn tiền chờ Chủ trung tâm duyệt.

![Chi tiết lượt đặt, dời và hủy](../images/huong-dan/khach-hang-2-chi-tiet-luot-dat.jpg)

## 4. Xem lịch sử đặt sân và đánh giá

Menu **Lịch sử đặt**: mọi lượt của bạn với hai nhãn riêng: trạng thái lượt (Chờ cọc, Đã xác nhận,
Hoàn thành…) và trạng thái thanh toán (Chưa thu, Đã thu đủ…). Lượt **Hoàn thành** có nút
**Đánh giá lượt chơi (1–5 sao)**.

![Lịch sử đặt sân](../images/huong-dan/khach-hang-4-lich-su-dat-san.jpg)

## 5. Hội viên, điểm và quyền riêng tư

Bấm tên của bạn trên thanh trên cùng để mở **Tài khoản của tôi**:

- Hạng hội viên (Thường / Đồng / Bạc / Vàng), điểm tích lũy, điểm phạt vắng mặt (quá 3 điểm thì bắt buộc
  cọc khi đặt online).
- Bật / tắt **nhắc lịch trước 60 phút** và **tin khuyến mãi** (hai lựa chọn độc lập).
- **Gửi yêu cầu xóa dữ liệu**: thông tin cá nhân được ẩn danh khi Chủ trung tâm xử lý; giao dịch thanh
  toán vẫn được giữ theo quy định kế toán.

![Tài khoản và hội viên](../images/huong-dan/khach-hang-5-tai-khoan-hoi-vien.jpg)

## 6. Báo sự cố sân

Bấm **Báo sự cố** trên thanh điều hướng (trên điện thoại: mở menu ☰) hoặc ở chân trang: chọn sân, mức độ, mô tả, bấm **Gửi ticket sự cố**. Ticket của khách chờ Lễ tân hoặc Chủ
trung tâm xác nhận rồi mới chuyển sân sang Bảo trì.

![Báo sự cố](../images/huong-dan/khach-hang-6-bao-su-co.jpg)

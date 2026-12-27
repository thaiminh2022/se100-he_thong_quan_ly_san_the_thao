# Hướng dẫn cho Chủ trung tâm

Bạn **làm được:** mọi việc của lễ tân, cộng thêm quản lý sân và giờ mở cửa, đặt bảng giá, cấp và thu hồi
quyền nhân viên, duyệt hoàn tiền, duyệt voucher, xác nhận sự cố, xem mọi báo cáo tài chính.

Tài khoản mẫu: `chutrungtam@test.local`, mật khẩu `MatKhau123!`.

[← Mục lục hướng dẫn](README.md)

## 1. Tổng quan điều hành

**Tổng quan quản lý** (`/quan-ly`) hiện thu ròng hôm nay, tình trạng mặt sân, số yêu cầu hoàn tiền chờ
duyệt, sự cố đang mở và các lượt nổi bật trong ngày. Cột phải là lối tắt tới 17 phân hệ.

![Tổng quan chủ trung tâm](../images/huong-dan/chu-1-tong-quan.jpg)

## 2. Quản lý sân và giờ mở cửa

- **Quản lý sân**: thêm / sửa sân (mã, môn, vị trí, sức chứa, ảnh, **đệm vệ sinh** giữa hai lượt), đổi
  trạng thái.
- **Giờ mở cửa**: giờ mở / đóng theo thứ trong tuần và theo mùa. Không đặt được lượt ngoài giờ mở cửa.
- **Lịch bảo trì**: lên lịch bảo trì (có thể định kỳ hằng tuần); khung bảo trì chặn đặt sân.

![Quản lý sân](../images/huong-dan/chu-2-quan-ly-san.jpg)

## 3. Bảng giá

Menu **Bảng giá** → **Thêm quy tắc bảng giá mới**: mã, môn, loại ngày (thường / cuối tuần / lễ), khung giờ,
đơn giá VNĐ/giờ, ngày hiệu lực và (tùy chọn) ngày hết hạn. Hệ thống chặn hai dòng chồng khung giờ cùng
môn, loại ngày và thời gian hiệu lực. Lượt đã đặt **giữ giá cũ** (giá được chụp lúc đặt). Mọi thay đổi
được ghi nhật ký thao tác.

![Bảng giá](../images/huong-dan/chu-3-bang-gia.jpg)

## 4. Nhân viên và phân quyền

Menu **Nhân viên & phân quyền**:

- **Tạo nhân viên**: mã, họ tên, số điện thoại, CCCD, tên đăng nhập, email, mật khẩu tạm, vai trò.
- **Đổi vai trò**: chọn vai trò mới rồi bấm **Đổi vai trò**, có hiệu lực ngay.
- **Thu hồi quyền**: khóa đăng nhập và đăng xuất mọi phiên đang mở của nhân viên đó. Tên người thao tác
  vẫn giữ trong nhật ký.

![Nhân viên và phân quyền](../images/huong-dan/chu-4-nhan-vien-phan-quyen.jpg)

## 5. Duyệt hoàn tiền

Menu **Duyệt hoàn tiền**: danh sách yêu cầu do lễ tân / khách tạo. Bấm **Duyệt** (nhập phương thức và mã
chứng từ chi hoàn) hoặc **Từ chối** (ghi lý do). Hệ thống chặn hoàn vượt số đã thu thành công. Hoàn tiền
được ghi thành giao dịch **hoàn** mới, không sửa giao dịch thu cũ.

![Duyệt hoàn tiền](../images/huong-dan/chu-5-duyet-hoan-tien.jpg)

## 6. Hội viên và voucher

Menu **Hội viên & Voucher**: **Tạo voucher / khuyến mãi mới** (giảm % hoặc số tiền, giảm tối đa, đơn tối
thiểu, hạng tối thiểu, số lượt, hiệu lực). Voucher chỉ dùng được sau khi bạn bấm **Duyệt**.

![Voucher và hội viên](../images/huong-dan/chu-6-voucher-hoi-vien.jpg)

## 7. Báo cáo

Menu **Kế toán & doanh thu**: doanh thu tiền sân, tỷ lệ lấp đầy, doanh thu thấp điểm / cao điểm, dòng tiền
theo phương thức, công nợ khách cố định, chi phí và sổ cái. Chọn kỳ bằng **Từ ngày / Đến ngày** hoặc
nút chọn nhanh. Chi tiết xem [hướng dẫn Kế toán](ke-toan.md).

![Báo cáo](../images/huong-dan/chu-7-bao-cao.jpg)

## 8. Sự cố, đánh giá, quyền riêng tư

- **Sự cố & Đóng sân**: như lễ tân (xem [le-tan.md](le-tan.md#7-sự-cố-và-đóng-sân)); ticket của khách cần
  bạn hoặc lễ tân xác nhận.
- **Đánh giá & Riêng tư**: ẩn / hiện và trả lời đánh giá của khách; xử lý yêu cầu xuất / xóa dữ liệu
  cá nhân.
- **Lịch vệ sinh sân**: giao nhiệm vụ vệ sinh cho nhân viên vệ sinh (lễ tân cũng giao được).

## 9. Cấu hình tham số hệ thống và nhật ký thao tác

- **Cấu hình tham số** (`/quan-ly/cau-hinh`, chỉ Chủ trung tâm): xem và chỉnh 20 tham số nghiệp vụ mục 6.1
  (thời gian giữ chỗ, tỷ lệ cọc, mốc hủy miễn phí, ngưỡng điểm phạt, hạng hội viên Đồng < Bạc < Vàng,
  tỷ lệ khấu hao Nhẹ ≤ Nặng ≤ Mất). Hệ thống tự kiểm tra ràng buộc chéo trước khi lưu.
- **Nhật ký thao tác** (`/quan-ly/nhat-ky`): tra cứu lịch sử bất biến (chỉ thêm, 40 dòng/trang) của 19 bảng
  nghiệp vụ theo bảng, mã bản ghi và khoảng ngày theo giờ Việt Nam; xem chênh lệch JSON cũ/mới (đã ẩn trường
  nhạy cảm). Có lối tắt **Tra nhật ký thao tác** ngay trong trang chi tiết lượt đặt (`/dat-san/[maDat]`).

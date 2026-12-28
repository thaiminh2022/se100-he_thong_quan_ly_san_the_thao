# Kịch bản demo 20 phút theo 6 luồng (Issue `#52`, mục 4.5)

Kịch bản chạy đủ 6 luồng nghiệp vụ của đặc tả mục 5, **đúng thứ tự**, trên URL demo
<https://se100-he-thong-quan-ly-san-the-thao.vercel.app>, không sửa dữ liệu bằng tay giữa chừng.
Mỗi bước ghi ca kiểm thử (T1–T16, đặc tả mục 10) mà nó chứng minh. Slide đi kèm:
[`docs/slide/slide-thuyet-trinh.pptx`](slide/slide-thuyet-trinh.pptx).

## 0. Chuẩn bị (trước giờ demo, không tính vào 20 phút)

- **Dữ liệu:** trưởng nhóm nạp lại dữ liệu mẫu sạch **trong sáng ngày demo** (xem
  [tong-duyet-demo.md](tong-duyet-demo.md)). Dữ liệu mẫu có ngày tương đối: gọi ngày nạp là **N**.
  Khi đó `LD-SEED-094`, `LD-SEED-095` đang chơi hôm nay; `LD-SEED-086` (khách 02) ở ngày N+3;
  sân `PB-03` có 1 lượt lẻ và một chuỗi lịch lặp lại 8 tuần của khách 10.
- **Ba cửa sổ trình duyệt** (dùng profile hoặc cửa sổ ẩn danh riêng để không lẫn phiên):

  | Cửa sổ | Người dùng             | Email                                                |
  | ------ | ---------------------- | ---------------------------------------------------- |
  | A      | Khách hàng             | `khach02@test.local`                                 |
  | B      | Lễ tân                 | `letan@test.local`                                   |
  | C      | Chủ trung tâm, Kế toán | `chutrungtam@test.local`, sau đó `ketoan@test.local` |

  Mật khẩu chung `MatKhau123!`. Đăng nhập sẵn A, B, C trước giờ demo; cửa sổ A mở ẩn danh thêm một tab
  chưa đăng nhập cho luồng 1.

- Zoom trình duyệt 90–100%, tắt thông báo hệ điều hành, mở sẵn slide ở màn hình thứ hai.

## 1. Phân bổ thời gian

| Thời điểm   | Phần                                                    | Người trình bày | Ca chứng minh             |
| ----------- | ------------------------------------------------------- | --------------- | ------------------------- |
| 00:00–02:00 | Slide: vấn đề, giải pháp, kiến trúc                     | Sỹ              | —                         |
| 02:00–03:00 | **Luồng 1** Tham khảo thông tin                         | Thịnh           | luồng 1                   |
| 03:00–07:00 | **Luồng 2** Đặt sân online và tại quầy                  | Thịnh           | T1, T3, T4, T7, T13       |
| 07:00–09:30 | **Luồng 3** Xử lý đơn trong ngày                        | Hiệp            | luồng 3, T5 (giải thích)  |
| 09:30–13:30 | **Luồng 4** Thanh toán, hóa đơn gộp, hoàn tiền, chốt ca | Thái            | T6, T8, T11, T15          |
| 13:30–16:00 | **Luồng 5** Sự cố và ngoại lệ                           | Khoa            | T9 (giải thích), T10, T12 |
| 16:00–17:30 | **Luồng 6** Báo cáo                                     | Khoa            | T16                       |
| 17:30–20:00 | Slide: kết quả kiểm thử, hạn chế, hỏi đáp ngắn          | Sỹ              | —                         |

Phần demo trực tiếp (luồng 1–6) chiếm 15 phút 30 giây; tổng cả slide là 20 phút.

## 2. Kịch bản chi tiết

### Luồng 1 – Tham khảo thông tin (1 phút)

| Bước | Cửa sổ      | Thao tác       | Kết quả cần chỉ ra                                    |
| ---- | ----------- | -------------- | ----------------------------------------------------- |
| 1.1  | A (ẩn danh) | Mở trang chủ   | 20 sân, giờ mở cửa, giữ chỗ 10 phút, cọc 30%          |
| 1.2  | A (ẩn danh) | **Bảng giá**   | Giá theo môn × thấp điểm / cao điểm × loại ngày       |
| 1.3  | A (ẩn danh) | **Lịch trống** | Khách vãng lai xem lịch trống **không cần đăng nhập** |

Lời dẫn: "Khách vãng lai xem lịch trống không cần đăng nhập và có thể đặt nhanh online (trả trước 100%); đăng ký tài khoản hội viên để chỉ cần cọc 30%, tích điểm và chủ động quản lý lịch sử."

### Luồng 2 – Đặt sân online và tại quầy (4 phút)

| Bước | Cửa sổ | Thao tác                                                                                                                                                               | Kết quả cần chỉ ra                                                                                                         |
| ---- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 2.1  | A      | **Lịch trống**, chọn **Hôm nay**, bấm 2 ô **Trống** liên tiếp của `CL-05` gần giờ hiện tại nhất                                                                        | Báo giá: tiền sân, cọc 30%, chính sách hủy 24 giờ                                                                          |
| 2.2  | B      | (Đảm bảo lễ tân đã **Mở ca làm**) **Đặt sân tại quầy**, bấm **đúng ô đó**, chọn **Khách vãng lai**, nhập tên, tích ô **Khách hàng đã được thông báo…** và chờ bước 2.4 | Hai phiên cùng nhắm một khung                                                                                              |
| 2.3  | A      | Tích đồng ý điều khoản, **Xác nhận đặt sân**                                                                                                                           | Mã đặt `LD-…`, **Chờ cọc**, đồng hồ giữ chỗ 10 phút; ô ở cửa sổ B đổi **Đang giữ chỗ** (Realtime)                          |
| 2.4  | B      | Bấm **Tạo lượt đặt tại quầy**                                                                                                                                          | Bị từ chối: "Khung giờ này đã có người đặt hoặc đang giữ chỗ…" kèm **gợi ý sân / khung trống thay thế** (T3)               |
| 2.5  | A      | **Thanh toán cọc (Thanh toán thử nghiệm)** → **Đặt cọc tối thiểu** → **Thanh toán thành công**                                                                         | Nhãn "Thanh toán thử nghiệm"; lượt **Đã xác nhận**, thanh toán **Đã thu cọc** (T1)                                         |
| 2.6  | A      | Bấm **Gửi lại webhook cùng mã (kiểm tra T7)**                                                                                                                          | Lịch sử giao dịch vẫn **1 dòng**: tiền chỉ ghi một lần (T7)                                                                |
| 2.7  | A      | Về chi tiết lượt, **Dời lịch / Đổi sân** sang giờ khác trong hôm nay                                                                                                   | Bị chặn: lượt còn dưới 24 giờ, khách được hướng dẫn **liên hệ lễ tân** (chính sách C4)                                     |
| 2.8  | B      | Mở `/dat-san/<mã đặt của A>` → **Dời lịch**: giờ kết thúc **trước** giờ bắt đầu; rồi dời sang `CL-01`, ngày N+3, 08:00–09:00 (trùng `LD-SEED-086`)                     | Lần 1: "Giờ bắt đầu phải nhỏ hơn giờ kết thúc" (T4); lần 2: "Khung giờ mới đã có người đặt… Lịch cũ được giữ nguyên" (T13) |

Lời dẫn ở 2.4: "Đặt online và đặt tại quầy đi qua **cùng một hàm `dat_san`** trong Postgres; trùng lịch bị
chặn bởi ràng buộc `EXCLUDE` ở CSDL, nên hai người bấm cùng lúc cũng chỉ một người thắng."
Nếu còn thời gian, nhắc T2: lượt không cọc trong 10 phút được `pg_cron` chuyển **Hết hạn** mỗi phút.

### Luồng 3 – Xử lý đơn trong ngày (2 phút 30 giây)

| Bước | Cửa sổ | Thao tác                                                                                  | Kết quả cần chỉ ra                                                |
| ---- | ------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 3.1  | B      | **Ca làm & Chốt ca** → nhập 500000 → **Mở ca làm**                                        | Lễ tân vào ca (chưa mở ca thì không thu tiền được)                |
| 3.2  | B      | **Lịch hôm nay & Check-in**                                                               | Lượt khách A vừa đặt (Đã xác nhận) và `LD-SEED-094/095` đang chơi |
| 3.3  | B      | Bấm **Check-in** lượt của khách A                                                         | **Đang sử dụng**; lưới lịch ở cửa sổ A đổi theo                   |
| 3.4  | B      | Bấm **Hóa đơn**; **Bán nước / F&B**: 2 chai Aquafina; **Cho thuê dụng cụ**: 1 vợt `DC-01` | Dịch vụ phát sinh vào hóa đơn gộp; cọc dụng cụ theo dõi riêng     |

Lời dẫn: "Trạng thái lượt và trạng thái thanh toán là **hai trường riêng**. Quá 15 phút không check-in, bộ
hẹn giờ tự đánh dấu **Vắng mặt**, giải phóng sân và cộng 1 điểm phạt (T5); khách 29 trong dữ liệu mẫu đã có
4 điểm phạt nên bắt buộc cọc. Nhắc lịch 60 phút (C8) chạy bằng `pg_cron` mỗi 5 phút."

### Luồng 4 – Thanh toán (4 phút)

| Bước | Cửa sổ | Thao tác                                                                                                                                                                                                | Kết quả cần chỉ ra                                                                                           |
| ---- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 4.1  | B      | Trên hóa đơn, **Áp dụng mã Voucher đã duyệt**: `CHAOMUNG10`                                                                                                                                             | Tổng phải trả = sân + dịch vụ − giảm; còn phải thu đã trừ cọc online (T8, công thức mục 6.3)                 |
| 4.2  | B      | **Thu tiền tại quầy**: tiền mặt, nhập tiền khách đưa lớn hơn số phải thu                                                                                                                                | Tiền thối; thanh toán **Đã thu đủ**                                                                          |
| 4.3  | B      | Về **Lịch hôm nay**, bấm **Check-out & Chốt**                                                                                                                                                           | Lượt **Hoàn thành**: đi hết vòng đời                                                                         |
| 4.4  | A      | **Lịch sử đặt** → `LD-SEED-086` (ngày N+3) → **Hủy lượt đặt**                                                                                                                                           | Hủy trước 24 giờ: hoàn toàn bộ cọc, tạo yêu cầu hoàn **Chờ duyệt** (T6)                                      |
| 4.5  | B      | Mở **Yêu cầu hoàn tiền**                                                                                                                                                                                | Lễ tân không có nút duyệt                                                                                    |
| 4.6  | C      | (Chủ) **Duyệt hoàn tiền** → **Duyệt**, nhập mã chứng từ                                                                                                                                                 | Giao dịch **hoàn** mới; không sửa giao dịch thu cũ                                                           |
| 4.7  | B      | **Chốt ca**: nhập thực tế tiền mặt **thiếu 20.000**                                                                                                                                                     | Bắt buộc **lý do** và người phụ trách (T11)                                                                  |
| 4.8  | B      | **Đặt tại quầy** → ô trống **Ngày mai** → khách vãng lai "Khách demo T15" → tích ô **Khách hàng đã được thông báo…** → **Tạo lượt đặt tại quầy** → **Thanh toán cọc** → **Bật mô phỏng cổng lỗi (T15)** | Ẩn thanh toán online, hiện **Giữ chỗ & trả tiền mặt tại quầy** (T15); xong bấm **Khôi phục cổng thanh toán** |

Lời dẫn ở 4.4: "Hủy muộn dưới 24 giờ thì mất cọc; chính sách lấy theo **bản chụp lúc đặt**, nên đổi chính
sách sau đó không ảnh hưởng lượt cũ (giống T14 cho bảng giá)." Voucher phải áp **trước** check-out: hệ thống
chặn giảm giá trên lượt đã kết thúc.

### Luồng 5 – Sự cố và ngoại lệ (2 phút 30 giây)

| Bước | Cửa sổ | Thao tác                                                                                    | Kết quả cần chỉ ra                                                                                                            |
| ---- | ------ | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 5.1  | B      | **Sự cố & Đóng sân** → sân `PB-03`, mức Nghiêm trọng, tích **Chuyển sân sang Bảo trì**, gửi | `PB-03` sang **Bảo trì**, lưới lịch không nhận đặt mới                                                                        |
| 5.2  | B      | Kéo xuống **Lượt đặt tương lai bị ảnh hưởng**                                               | Liệt kê các lượt tương lai trên `PB-03` (≥ 3 lượt); xử lý một lượt: chọn `PB-04` ở cột sân thay thế rồi bấm **Đổi sân** (T10) |
| 5.3  | B      | Gõ thẳng địa chỉ `/ke-toan`                                                                 | Màn hình **không có quyền** (T12)                                                                                             |
| 5.4  | B      | Bấm **Đã khắc phục** trên ticket                                                            | Sân mở lại                                                                                                                    |

Lời dẫn: "Trả vợt hỏng (T9): quản lý vật tư chọn mức hư hỏng, hệ thống đề xuất mức đền theo khấu hao, nhân
viên xác nhận; ca này có test tự động, không demo trực tiếp để giữ thời gian."

### Luồng 6 – Báo cáo (1 phút 30 giây)

| Bước | Cửa sổ | Thao tác                                                               | Kết quả cần chỉ ra                                                       |
| ---- | ------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 6.1  | C      | Đăng xuất chủ, đăng nhập `ketoan@test.local` → **Kế toán & doanh thu** | Menu kế toán chỉ có 4 mục                                                |
| 6.2  | C      | Bấm kỳ nhanh **Tuần mẫu (16–22/11/2026)**                              | Doanh thu tiền sân **17.420.000 đ**, lấp đầy **5%**, khớp tính tay (T16) |
| 6.3  | C      | Menu **Đối soát ca làm**                                               | Ca vừa chốt ở 4.7 có chênh lệch **Chờ xử lý**; kế toán đánh dấu đã xử lý |

## 3. Kế hoạch dự phòng

| Sự cố khi demo                        | Xử lý                                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Mạng chậm / URL demo không tải        | Chuyển sang **video demo dự phòng** (xem [tong-duyet-demo.md](tong-duyet-demo.md)), tiếp tục lời dẫn |
| Khung `CL-05` gần giờ đã bị đặt       | Chọn sân `CL-06`…`CL-08` cùng giờ                                                                    |
| Demo sau 21:00 (hết khung trong ngày) | Đặt khung đầu tiên của **Ngày mai**; ở 3.1 chọn ngày mai trong ô **Ngày vận hành**                   |
| Bước nào lỗi                          | Nói rõ lỗi, bỏ qua sang bước kế, quay lại ở phần hỏi đáp; không sửa dữ liệu bằng tay                 |

## 4. Kết quả chạy thử

Ngày 21/12/2026 kịch bản được chạy thử tự động (Playwright) trên bản build production với Supabase local
vừa `db:reset`, theo đúng thứ tự mục 2 (gộp thành 26 lần kiểm): 22 lần đạt ngay; 4 lần lỗi do bộ chọn của
script chạy thử (tên nút, liên kết) và đã kiểm lại riêng, hệ thống cho đúng kết quả ở cột "Kết quả cần chỉ ra".
Tổng thời gian máy chạy 69 giây. Thời gian thực tế với người trình bày và lời dẫn phải đo ở buổi tổng duyệt
([tong-duyet-demo.md](tong-duyet-demo.md)).

Lưu ý rút ra khi chạy thử:

- Khách **không tự dời** được lượt còn dưới 24 giờ (C4), nên bước T4 / T13 làm ở cửa sổ lễ tân (2.8).
- Bước 2.8 phải làm **trước** bước 4.4: hủy `LD-SEED-086` sẽ giải phóng khung dùng để minh họa xung đột.
- Voucher phải áp **trước** check-out (4.1 trước 4.3).
- Bước 4.8 tạo một lượt tại quầy mới: 5 lượt Chờ cọc của dữ liệu mẫu chỉ giữ chỗ 10 phút sau khi nạp nên
  đã hết hạn lúc demo. Bước này đã chạy lại riêng sau khi sửa (R12).

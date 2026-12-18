# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

### Primary Users

- **Khách hàng đặt sân (Khách có tài khoản & Khách vãng lai):** Người chơi cầu lông, pickleball và tennis cần xem nhanh lịch trống thực tế trên điện thoại, tra cứu bảng giá theo khung giờ, tự đặt sân trực tuyến với cơ chế giữ chỗ 10 phút và cọc 30%, theo dõi lịch sử đặt, điểm thưởng/hội viên, đánh giá sau khi chơi và đăng ký giải đấu. Khách vãng lai xem thông tin công khai không cần tài khoản và được lễ tân đặt hộ tại quầy.
- **Lễ tân:** Nhân viên trực quầy vận hành trên máy tính/tablet trong suốt ca làm việc: mở ca/chốt ca, đặt hộ cho khách vãng lai hoặc lịch lặp lại cho khách cố định, check-in/check-out trong ngày, lập hóa đơn gộp (tiền sân + F&B + thuê dụng cụ - giảm giá/cọc), thu tiền tại quầy (tiền mặt, POS, QR tĩnh) và nhận cảnh báo sự cố theo thời gian thực.
- **Chủ trung tâm:** Người quản trị toàn bộ trung tâm trên máy tính: cấu hình sân, bảng giá theo phiên bản/khung giờ, giờ mở cửa, phân quyền nhân viên, phê duyệt hoàn tiền và khuyến mãi/voucher, lập lịch bảo trì định kỳ, quản lý giải đấu, phản hồi đánh giá và xem toàn bộ báo cáo doanh thu, tỷ lệ lấp đầy, hiệu quả vận hành.

### Secondary Users

- **Kế toán:** Đối soát ca làm và chênh lệch tiền mặt/chuyển khoản/POS, theo dõi công nợ khách cố định, nhập chi phí vận hành và xem báo cáo tài chính, biên lợi nhuận.
- **Quản lý vật tư / Canteen:** Bán đồ uống/F&B, quản lý cho thuê dụng cụ (vợt, giày, bóng), xử lý hư hỏng/đền bù theo đề xuất khấu hao có xác nhận nhân viên, lập phiếu nhập/xuất kho và xử lý cảnh báo tồn tối thiểu.
- **Nhân viên vệ sinh:** Xem lịch sử dụng sân, nhận chỉ thị/nhiệm vụ vệ sinh theo thời gian thực và báo cáo sự cố sân (không xem dữ liệu khách hàng hay tài chính).
- **Giảng viên / Hội đồng đánh giá SE100.R11 (bối cảnh nghiệm thu):** Trực tiếp kiểm tra 6 luồng nghiệp vụ chính, các quy tắc ràng buộc cứng và 16 ca kiểm thử (T1–T16) trong buổi demo 20 phút trên URL công khai.

## Product Purpose

Hệ thống Quản lý Sân Thể thao cho phép một trung tâm thể thao đa sân, đa môn vận hành trọn vẹn một ngày làm việc trên một nền tảng web thống nhất: từ lúc khách tìm và đặt sân, check-in, sử dụng F&B và thuê dụng cụ, xử lý sự cố/hủy/dời lịch, chốt ca đối soát, cho đến khi chủ trung tâm và kế toán đọc báo cáo.

Thành công được đo bằng bốn cổng nghiệm thu trong `docs/dac-ta.md`:

1. Chạy xuyên suốt 6 luồng nghiệp vụ chính (tham khảo, đặt sân, xử lý đơn trong ngày, thanh toán, sự cố/ngoại lệ, báo cáo) mà không phải sửa dữ liệu thủ công giữa chừng.
2. Cưỡng chế đầy đủ quy tắc nghiệp vụ và phân quyền phía máy chủ (RLS + lớp miền thuần TypeScript + ràng buộc loại trừ Postgres chống trùng lịch).
3. Đạt toàn bộ ca kiểm thử T1–T16, dữ liệu mẫu khớp số liệu đối chiếu tính tay (T16), và toàn bộ 40 bài kiểm thử E2E Playwright (desktop + mobile) cùng 112 unit test vượt qua.
4. Vận hành ổn định như một website thật trên URL công khai HTTPS (Vercel + Supabase Cloud), đủ rõ ràng và mượt mà cho cả khách đặt trên điện thoại lẫn nhân viên thao tác trong buổi demo 20 phút.

## Positioning

Khác với trang đặt sân đơn thuần chỉ giữ lịch hoặc bản mockup đồ án chỉ chạy cục bộ, Sân Thể thao SE100 là hệ thống vận hành trọn vòng đời một trung tâm thể thao đa môn (20 sân: 10 Cầu lông, 6 Pickleball, 4 Tennis) trên dữ liệu và xác thực thật, nơi cùng một cơ chế kiểm tra xung đột (`chiem_cho_san` với ràng buộc loại trừ Postgres) khóa đồng thời lịch đặt online, đặt tại quầy, lịch lặp lại, bảo trì định kỳ, giải đấu và thời gian đệm vệ sinh; tách bạch trạng thái lượt đặt và trạng thái thanh toán; và lưu bất biến giao dịch thanh toán cùng nhật ký thao tác (audit log).

## Operating Context

- **Quy mô trung tâm:** 1 trung tâm duy nhất tại Khu phố 6, phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh (quản lý nhiều chi nhánh nằm ngoài phạm vi). Gồm 20 sân thuộc 3 bộ môn: Cầu lông (`CL-01`–`CL-10`, Nhà A), Pickleball (`PB-01`–`PB-06`, Khu B có mái che) và Tennis (`TN-01`–`TN-04`, Khu C ngoài trời).
- **Thiết bị sử dụng thực tế:** Khách hàng ưu tiên thao tác nhanh bằng điện thoại di động (viewport 390px); nhân viên và chủ trung tâm thao tác chủ yếu trên máy tính và máy tính bảng tại quầy lễ tân, văn phòng kế toán hoặc khu vực sân.
- **Định hướng cân bằng:** Thiết kế và nâng cấp giao diện phải phục vụ cân bằng cả hai mặt — luồng công khai/khách tự đặt sân trên di động và cổng vận hành nội bộ 5 vai trò trong buổi demo 20 phút.
- **Môi trường kỹ thuật & dữ liệu:** Next.js 16 (App Router) + Supabase Cloud (`hxgziijehasqraxsvjww`, 19 migration, RLS, Realtime, `pg_cron`) + gửi email thật qua Resend. Toàn bộ mã nguồn chức năng qua Milestone 3 (P0, P1 và P2) đã hoàn thiện với 43 route.
- **Tài liệu nguồn sự thật:** `docs/dac-ta.md` (đặc tả yêu cầu), `docs/t16-du-lieu-mau.md` (dữ liệu mẫu & số đối chiếu), `docs/trang-thai-milestone-3.md` (trạng thái nghiệm thu), `domain/README.md` (kiến trúc lớp miền hướng đối tượng).

## Capabilities and Constraints

### Confirmed Capabilities (Implemented through Milestone 3)

- **Công khai & Khách hàng:** Trang chủ kèm thống kê sân trực tiếp, giới thiệu & giờ mở cửa, danh sách 20 sân, bảng giá theo khung giờ/loại ngày, quy định, điều khoản & chính sách bảo mật, lưới lịch trống thời gian thực, đặt sân online (giữ chỗ 10 phút, cọc 30%), dời/đổi/hủy lịch nguyên vẹn qua RPC, cổng thanh toán giả lập có webhook ký HMAC-SHA256, lịch sử đặt sân, hạng hội viên (Đồng/Bạc/Vàng) & tích điểm, đánh giá 1–5 sao, quyền riêng tư (chấp thuận quảng bá/nhắc lịch, yêu cầu cập nhật/xóa dữ liệu), đăng ký giải đấu.
- **Vận hành nội bộ (5 vai trò):** Cổng nhân viên phân quyền theo vai trò (`/quan-ly`, `/le-tan`, `/ke-toan`, `/vat-tu`, `/ve-sinh`, `/su-co`): đặt hộ tại quầy, lịch lặp lại theo chuỗi, quản lý đơn hôm nay (check-in/out, tự chuyển Vắng mặt sau 15 phút), hóa đơn gộp & thu tiền đa phương thức, mở/chốt ca đối soát, duyệt hoàn tiền, quản lý sân/bảng giá/giờ mở cửa/nhân viên/khuyến mãi/bảo trì/giải đấu/đánh giá, kho F&B & cho thuê/đền bù dụng cụ, ticket sự cố & thông báo nội bộ Realtime, báo cáo doanh thu/lấp đầy/công nợ/chi phí/phân tích nâng cao.

### Hard Constraints to Preserve

- **Ngôn ngữ & định dạng:** Toàn bộ giao diện bằng tiếng Việt (`lang="vi"`). Tiền tệ lưu và tính bằng số nguyên VNĐ (không dùng số thực). Mọi thời gian lưu `timestamptz` và hiển thị theo múi giờ `Asia/Ho_Chi_Minh`.
- **Thanh toán giả lập bắt buộc minh bạch:** Không thu tiền thật; mọi màn hình thanh toán phải hiển thị rõ nhãn **"Thanh toán thử nghiệm"**.
- **Chứng từ nội bộ:** Phiếu thanh toán/hóa đơn gộp là chứng từ nội bộ, bắt buộc có ghi chú không phải hóa đơn điện tử/VAT hợp pháp.
- **Pháp lý & minh bạch đặt sân:** Bắt buộc hiển thị giá, cọc, chính sách hủy/hoàn tiền và điều khoản trước khi khách xác nhận đặt sân; thu thập dữ liệu tối thiểu (tham chiếu Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP).
- **Toàn vẹn nghiệp vụ & kiến trúc:** Quy tắc nghiệp vụ nằm trong `domain/` (TypeScript thuần, phục vụ biểu đồ lớp SE100), không viết logic nghiệp vụ trong component. Trạng thái lượt đặt và trạng thái thanh toán là hai trường độc lập. Giao dịch thanh toán và audit log chỉ thêm (bất biến). Phân quyền cưỡng chế phía máy chủ (RLS + Server Action). Không để lộ `SUPABASE_SERVICE_ROLE_KEY` hay khóa bí mật ra client.
- **Bảo toàn kiểm thử & route:** Giữ toàn vẹn cấu trúc route hiện có và đảm bảo bộ kiểm thử (`npm run check`, `npm run build`, 40 test E2E Playwright trên desktop & mobile 390px) tiếp tục đạt sau mọi thay đổi giao diện.
- **Ngoài phạm vi:** Quản lý nhiều chi nhánh, thanh toán thật/cổng ngân hàng thật, hóa đơn VAT hợp pháp, điều khiển đèn IoT, chấm công/tính lương, ghép sân/mở lớp học, ứng dụng di động native riêng.

### Open Decisions

- **Cấu hình môi trường production bên ngoài:** Bổ sung biến môi trường gửi email và cron (`RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`) trên Vercel và xác minh tên miền gửi email khi triển khai bản demo chính thức.
- **Tài liệu bàn giao học phần:** Danh sách sơ đồ UML chi tiết và lịch nộp/demo chính thức do giảng viên quy định (không nằm trong mã nguồn).

## Brand Commitments

- **Tên hiển thị:** **Sân Thể thao SE100** / **Trung tâm Thể thao Đa sân SE100** (ký hiệu viết tắt hiện có: `S8`, gắn với bối cảnh đồ án Nhóm 8 – SE100.R11 nhưng trình bày và vận hành chân thực như một trung tâm thể thao thực thụ).
- **Giọng điệu nội dung:** Tiếng Việt rõ ràng, trực diện, minh bạch về giá cả, khung giờ, tiền cọc và quy định; ưu tiên sự chính xác nghiệp vụ cho nhân viên và sự dễ hiểu, tin cậy cho người chơi.
- **Thông tin liên hệ mẫu của trung tâm:** Khu phố 6, phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh · Điện thoại `028 3725 2002` · Email `lienhe@trungtamthethao.vn`.

## Evidence on Hand

- **Dữ liệu mẫu & kiểm chứng có sẵn:**
  - `supabase/seed.sql` và `docs/t16-du-lieu-mau.md`: 20 sân, 3 bộ môn, 5 tài khoản nhân viên (5 vai trò), 30 tài khoản khách hàng, 100 lượt đặt trải đủ trạng thái và số liệu doanh thu/lấp đầy đối chiếu tính tay (T16).
  - Bảng giá, giờ mở cửa, quy định, điều khoản và chính sách bảo mật đang có sẵn trong các trang công khai `app/(public)/`.
  - Kết quả kiểm chứng tự động: 112 unit test (`domain/`, `lib/`), 40 E2E test Playwright (`e2e/`), kiểm chứng gửi email thật qua Resend (`docs/trang-thai-milestone-3.md`).
- **Tài sản hiện CHƯA có (không được tự bịa):**
  - Chưa có ảnh chụp sân thật, ảnh cơ sở vật chất thật hoặc bộ logo/nhận diện thương hiệu thiết kế riêng (`public/` hiện chỉ chứa các tệp SVG mặc định của Next.js).
  - Chưa có lời chứng thực (testimonials), số liệu báo chí hay đánh giá từ khách hàng thật ngoài bộ dữ liệu mẫu phục vụ demo. Không tự sáng tác lời khen, chỉ số marketing hay chứng nhận không có thật.

## Product Principles

1. **Một sự thật vận hành duy nhất:** Khách đặt online, lễ tân đặt tại quầy, lịch lặp lại, bảo trì và giải đấu cùng nhìn một trạng thái lịch trống và đi qua cùng cơ chế chống xung đột.
2. **Minh bạch trước khi xác nhận:** Người chơi luôn thấy rõ tổng tiền, mức cọc 30%, thời hạn giữ chỗ 10 phút, chính sách hủy và nhãn "Thanh toán thử nghiệm" trước khi thực hiện bước tiếp theo.
3. **Nhanh cho người chơi trên di động, chặt chẽ cho nhân viên tại quầy:** Giao diện công khai tối ưu cho việc tra lịch và đặt sân gọn trên màn hình điện thoại 390px; cổng nhân viên ưu tiên khả năng quét nhanh, ít thao tác thừa và rõ ràng theo đúng vai trò.
4. **An toàn dữ liệu và dấu vết rõ ràng:** Mọi thay đổi về lịch, tiền, kho và quyền hạn đều phản ánh rõ trạng thái hiện tại, tôn trọng tính bất biến của thanh toán/nhật ký và không che giấu chênh lệch đối soát.
5. **Trung thực với phạm vi thật:** Thể hiện trọn vẹn năng lực của một trung tâm thể thao thực thụ trong phạm vi 1 cơ sở, không tô vẽ tính năng ngoài phạm vi hay tài sản/lời chứng thực giả tạo.

## Accessibility & Inclusion

- **Hỗ trợ đa thiết bị bắt buộc (`W6` / `N7`):** Luồng công khai và đặt sân của khách hàng phải sử dụng tốt, không vỡ bố cục trên màn hình điện thoại (390px trở lên); cổng vận hành nhân viên phục vụ tốt trên máy tính và máy tính bảng.
- **Ngôn ngữ & ngữ nghĩa chuẩn:** Giao diện hoàn toàn bằng tiếng Việt có dấu (`lang="vi"`), duy trì HTML ngữ nghĩa và nhãn truy cập (`aria-label`, `aria-current`, trạng thái bận/lỗi rõ ràng) tương thích với bộ kiểm thử Playwright hiện có. Chưa thiết lập tiêu chuẩn chứng nhận WCAG chính thức riêng biệt ngoài các yêu cầu khả năng sử dụng trên.

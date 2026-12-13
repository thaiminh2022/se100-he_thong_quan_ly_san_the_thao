# Kế hoạch 3 tuần – Hệ thống Quản lý Sân Thể thao

Nhóm 8 · SE100.R11 · Cập nhật 01/12/2026

> Bản gốc (luôn mới nhất): https://claude.ai/artifact/LFgbAKC3HRUZdkXYEL8g8u — file này là bản sao để đọc trong repo.

## 1. Mục tiêu và nguyên tắc

Trong 3 tuần (01/12 – 21/12/2026), nhóm làm **toàn bộ** yêu cầu P0, P1 và P2 còn lại trong [bản đặc tả](dac-ta.md), chạy trên website thật. Mốc đóng băng tính năng là 18/12; ba ngày cuối chỉ để kiểm thử, sửa lỗi và làm tài liệu.

Giả định (sửa nếu sai): cả 5 thành viên cùng code, mỗi người dùng AI để viết mã, hạn demo là 21/12.

Nguyên tắc:

- **Làm theo lát dọc:** mỗi issue đi từ cơ sở dữ liệu tới màn hình và test, xong là dùng được ngay; không có issue kiểu "làm hết giao diện".
- **P0 trước, kể cả khi muốn làm hết:** chưa xong P0 của tuần thì không mở issue P1.
- **Lớp miền trước, giao diện sau:** tuần 1, các lớp TypeScript (bảng giá, lượt đặt, hóa đơn, kho) được viết và test xong khi chưa cần cơ sở dữ liệu, nên 5 người làm song song ngay từ ngày đầu.
- **AI viết mã, người duyệt:** nút thắt sẽ là review và ghép nối, không phải tốc độ viết mã. Mỗi PR phải có test và được một người khác đọc trước khi merge.
- **Một issue = một prompt:** nội dung issue đủ để dán cho AI làm (mã yêu cầu, tiêu chí nghiệm thu, file liên quan).

## 2. Lộ trình

![Lộ trình 3 tuần](images/lo-trinh-3-tuan.png)

Cổng 14/12 là cổng quyết định: đủ P0 thì tuần 3 làm P1 và P2, chưa đủ thì tuần 3 dành để bù P0.

## 3. Phân công

Mỗi người sở hữu một mảng từ đầu đến cuối; trưởng nhóm làm phần nền tảng mà mọi người khác dựa vào. Đây là đề xuất, nhóm có thể đổi người.

| Thành viên                    | Mảng phụ trách                                                                                                | Mã yêu cầu                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Huỳnh Đăng Khoa (trưởng nhóm) | Repo, CI, Supabase, schema, đăng nhập, phân quyền, triển khai, email; quản lý sân và bảng giá; đánh giá khách | A1–A4, B1–B4, F4, F5, W1–W7 |
| Hồ Quốc Thái                  | Đặt sân và lịch: lưới lịch, đặt online/tại quầy, dời, hủy, check-in, hẹn giờ, lịch lặp, nhắc lịch; giải đấu   | C1–C8, F3, H2               |
| Nguyễn Văn Sỹ                 | Thanh toán: cổng giả, thu tại quầy, hóa đơn gộp, hoàn tiền, ca làm, đối soát, công nợ                         | D1–D7, G1, F6               |
| Nguyễn Phúc Thịnh             | Kho, F&B, cho thuê dụng cụ, bồi thường; hội viên, voucher; lịch sử đặt của khách                              | E1–E5, F1, F2               |
| Huỳnh Đăng Hiệp               | Trang công khai, nhật ký thao tác, dữ liệu mẫu; sự cố và bảo trì; báo cáo; phụ trách kiểm thử Playwright      | G2–G6, I1–I7, T1–T16        |

Ai xong sớm thì nhận issue "giúp đỡ" (nhãn `help-wanted`) của người đang chậm, thường là mảng đặt sân hoặc thanh toán vì hai mảng này nặng nhất.

## 4. Quy trình GitHub

Mọi việc đi qua issue → nhánh → PR → review → merge vào `main`; không ai đẩy thẳng lên `main`. Chi tiết thao tác xem [CONTRIBUTING.md](../CONTRIBUTING.md).

| Thứ                | Quy ước                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Milestone          | `Tuần 1` (hạn 07/12), `Tuần 2` (14/12), `Tuần 3` (18/12), `Bàn giao` (21/12)                                                       |
| Nhãn               | Ưu tiên `P0` `P1` `P2`; module `mod:A` … `mod:I`, `mod:W`; loại `feature` `bug` `test` `docs`; trạng thái `blocked`, `help-wanted` |
| Bảng               | GitHub Projects, 4 cột: Todo · In progress · Review · Done                                                                         |
| Nội dung issue     | Mã yêu cầu (vd C4), mô tả, tiêu chí nghiệm thu chép từ bản đặc tả, ca kiểm thử liên quan, phụ thuộc (`Depends on #12`)             |
| Tên nhánh          | `feat/C4-doi-lich`, `fix/D3-sai-so-du`                                                                                             |
| PR                 | Tiêu đề `C4: Dời lịch`; thân có `Closes #12`, ảnh chụp màn hình, cách test; mỗi PR ≤ khoảng 400 dòng thay đổi                      |
| Điều kiện merge    | CI xanh (lint, typecheck, Vitest, build) + 1 người duyệt + đã thử trên Vercel Preview của PR                                       |
| Kiểu merge         | Squash merge; nhánh `main` được bảo vệ                                                                                             |
| Migration Supabase | Tạo bằng `supabase migration new`; không bao giờ sửa migration đã merge; rebase lên `main` trước khi merge PR có migration         |
| Thời gian duyệt    | PR được duyệt trong vòng 12 giờ; quá hạn thì nhắn trưởng nhóm                                                                      |
| Họp                | 15 phút mỗi tối: hôm nay xong gì, mai làm gì, đang kẹt gì                                                                          |

Khi dùng AI: dán link bản đặc tả và nội dung issue vào prompt, yêu cầu viết test trước, và bắt AI giữ quy tắc nghiệp vụ trong lớp miền (`domain/`) thay vì trong component.

## 5. Tuần 1 (01–07/12): nền tảng và lõi

Cổng cuối tuần 1: trên URL thật, một khách đăng ký, đặt sân và trả cọc qua cổng giả, lễ tân thấy lượt đặt trên lưới lịch. Ngày 1–2 chỉ Khoa đụng vào schema; bốn người còn lại viết lớp miền và test, chưa cần cơ sở dữ liệu.

| #    | Issue                                                                                                         | Người | Mã         | Phụ thuộc |
| ---- | ------------------------------------------------------------------------------------------------------------- | ----- | ---------- | --------- |
| 1.1  | Khởi tạo repo Next.js + TypeScript, ESLint, Prettier, Vitest, Playwright, CI GitHub Actions                   | Khoa  | —          | —         |
| 1.2  | Một dự án Supabase cloud, migration bằng CLI, `seed.sql`                                                      | Khoa  | W2, N10    | 1.1       |
| 1.3  | Schema lõi: sân, bảng giá, giờ mở cửa, khách, nhân viên, lượt đặt + ràng buộc chống trùng lịch                | Khoa  | N4, N6     | 1.2       |
| 1.4  | Đăng ký/đăng nhập, vai trò, row-level security, chặn route theo vai trò                                       | Khoa  | A1–A3, N1  | 1.3       |
| 1.5  | Triển khai Vercel, biến môi trường, khóa bí mật chỉ ở máy chủ                                                 | Khoa  | W1, W5     | 1.1       |
| 1.6  | Màn hình Chủ: quản lý sân, bảng giá, giờ mở cửa                                                               | Khoa  | B1–B3      | 1.4       |
| 1.7  | Lớp miền: `BangGia` (tính giá theo khung giờ, loại ngày), `LuotDat` (máy trạng thái 7 trạng thái) + unit test | Thái  | B2, mục 6  | —         |
| 1.8  | Lưới lịch trống theo sân/ngày + Realtime                                                                      | Thái  | C1         | 1.3       |
| 1.9  | Đặt online và đặt tại quầy qua một hàm RPC, giữ chỗ 10 phút                                                   | Thái  | C2, C3, C5 | 1.4, 1.7  |
| 1.10 | Lớp miền: `HoaDon` (công thức mục 6.3), `ChinhSachHuy` + unit test                                            | Sỹ    | D3, C4     | —         |
| 1.11 | Cổng thanh toán giả + webhook chỉ ghi một lần                                                                 | Sỹ    | D1, N3     | 1.3       |
| 1.12 | Lớp miền: `Kho` (phiếu nhập/xuất, tồn không âm) + unit test                                                   | Thịnh | E3         | —         |
| 1.13 | Schema hàng hóa, dụng cụ, phiếu kho                                                                           | Thịnh | E1–E3      | 1.3       |
| 1.14 | Trang công khai: giới thiệu, bảng giá, quy định, chính sách bảo mật, điều khoản                               | Hiệp  | A4, W4     | 1.1       |
| 1.15 | Nhật ký thao tác bằng trigger; bảng thanh toán và nhật ký chỉ thêm                                            | Hiệp  | G4, N5     | 1.3       |
| 1.16 | Dữ liệu mẫu: 20 sân, 3 môn (cầu lông, pickleball, tennis), 30 khách, 100 lượt đặt                             | Hiệp  | N10        | 1.3       |

## 6. Tuần 2 (08–14/12): đủ P0

Cổng cuối tuần 2: 100% yêu cầu P0 chạy trên URL demo. Đây là cổng quan trọng nhất; nếu trượt, tuần 3 dùng để bù P0 chứ không mở P1 (mục 9).

| #    | Issue                                                                                      | Người | Mã         | Phụ thuộc  |
| ---- | ------------------------------------------------------------------------------------------ | ----- | ---------- | ---------- |
| 2.1  | Dời, đổi sân, gia hạn, hủy trong một giao dịch RPC                                         | Thái  | C4, T13    | 1.9        |
| 2.2  | `pg_cron`: hết hạn giữ chỗ, tự chuyển vắng mặt, điểm phạt, khóa đặt không cọc khi > 3 điểm | Thái  | C5, C6, F3 | 1.9        |
| 2.3  | Danh sách lịch hôm nay, check-in, check-out                                                | Thái  | C6         | 1.9        |
| 2.4  | Thu tại quầy: tiền mặt, POS giả, QR giả + mã tham chiếu                                    | Sỹ    | D2         | 1.11       |
| 2.5  | Hóa đơn gộp + phiếu thanh toán nội bộ có nhãn "Thanh toán thử nghiệm"                      | Sỹ    | D3, D7     | 1.10, 2.4  |
| 2.6  | Mở ca, chốt ca, đối soát chênh lệch                                                        | Sỹ    | G1, D5     | 2.4        |
| 2.7  | Hoàn tiền có người duyệt                                                                   | Sỹ    | D4         | 2.5        |
| 2.8  | Bán F&B và phụ kiện, gắn vào hóa đơn                                                       | Thịnh | E1         | 1.13, 2.5  |
| 2.9  | Cho thuê và nhận trả dụng cụ                                                               | Thịnh | E2         | 1.13       |
| 2.10 | Nhập, xuất kho có phiếu                                                                    | Thịnh | E3         | 1.12, 1.13 |
| 2.11 | Lịch sử đặt sân và trạng thái thanh toán của khách                                         | Thịnh | F1         | 1.9        |
| 2.12 | Ticket sự cố, tự chuyển sân sang bảo trì                                                   | Hiệp  | G2         | 1.3        |
| 2.13 | Sân đóng: liệt kê và xử lý các lượt bị ảnh hưởng                                           | Hiệp  | G3         | 2.1, 2.12  |
| 2.14 | Báo cáo doanh thu, tỷ lệ lấp đầy, đối soát ca                                              | Hiệp  | I1–I3      | 2.6        |
| 2.15 | Email thật: xác minh tài khoản, đặt lại mật khẩu, xác nhận đặt sân                         | Khoa  | W3         | 1.4        |
| 2.16 | Luồng khách dùng tốt trên điện thoại                                                       | Khoa  | W6, N7     | 1.9        |
| 2.17 | Phân quyền theo bảng ở mục 4 của đặc tả; test truy cập trái quyền bị từ chối               | Khoa  | A2, T12    | 1.4        |

## 7. Tuần 3 (15–18/12): P1 và P2

Cổng ngày 18/12: đóng băng tính năng. Sau mốc này chỉ merge PR sửa lỗi. Thứ tự trong bảng là thứ tự ưu tiên: P1 trước, P2 cuối.

| #    | Issue                                                               | Người | Mã      | Ưu tiên | Phụ thuộc |
| ---- | ------------------------------------------------------------------- | ----- | ------- | ------- | --------- |
| 3.1  | Lịch lặp lại cho khách cố định (tháng/quý)                          | Thái  | C7      | P1      | 1.9       |
| 3.2  | Nhắc lịch trước 60 phút qua email                                   | Thái  | C8      | P1      | 2.15      |
| 3.3  | Đồng bộ giao dịch treo; cổng lỗi thì chuyển sang trả tiền mặt       | Sỹ    | D6, T15 | P1      | 1.11      |
| 3.4  | Công nợ khách cố định                                               | Sỹ    | F6      | P1      | 2.5, 3.1  |
| 3.5  | Hội viên, tích điểm, voucher do Chủ duyệt                           | Thịnh | F2      | P1      | 2.5       |
| 3.6  | Cảnh báo tồn tối thiểu, yêu cầu bổ sung                             | Thịnh | E4      | P1      | 2.10      |
| 3.7  | Dụng cụ hư/mất: đề xuất mức đền, nhân viên xác nhận, phiếu báo hỏng | Thịnh | E5, T9  | P1      | 2.9       |
| 3.8  | Thông báo nội bộ cho lễ tân; màn hình nhân viên vệ sinh             | Hiệp  | G5      | P1      | 2.12      |
| 3.9  | Lịch bảo trì định kỳ chặn đặt sân                                   | Hiệp  | G6      | P1      | 2.12      |
| 3.10 | Báo cáo hủy/vắng mặt, tồn kho, chi phí, sự cố và khiếu nại          | Hiệp  | I4–I7   | P1      | 2.14      |
| 3.11 | Đệm vệ sinh theo sân                                                | Khoa  | B4      | P1      | 1.6       |
| 3.12 | Đánh giá 1–5 sao; đồng ý/từ chối nhận quảng bá, xóa dữ liệu         | Khoa  | F4, F5  | P1      | 2.11      |
| 3.13 | Giải đấu: tạo giải, đăng ký, thu phí, chiếm sân như lượt đặt        | Thái  | H2      | P2      | 2.1       |
| 3.14 | Phân tích khách quen, khách mới, hiệu quả khuyến mãi                | Thịnh | I7      | P2      | 3.5       |

Hạn sử dụng hàng hóa (P2 nhỏ) gộp vào 3.6 nếu còn thời gian.

## 8. Bàn giao (19–21/12)

Ba ngày cuối không viết tính năng mới; chỉ kiểm thử, sửa lỗi, tài liệu và tập demo.

| #   | Issue                                                                                                                             | Người                            | Hạn   |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ----- |
| 4.1 | Playwright chạy T1–T16 trên URL demo, ghi kết quả vào báo cáo kiểm thử                                                            | Hiệp (cả nhóm sửa lỗi)           | 19/12 |
| 4.2 | Báo cáo phân tích thiết kế: use case, biểu đồ lớp khớp `domain/`, biểu đồ trình tự cho luồng đặt sân và thanh toán, sơ đồ dữ liệu | Khoa + Thái                      | 20/12 |
| 4.3 | Hướng dẫn sử dụng, mỗi vai trò một trang                                                                                          | Mỗi người viết cho mảng của mình | 20/12 |
| 4.4 | README: cài đặt, nạp dữ liệu mẫu dưới 10 phút; một thành viên khác chạy thử                                                       | Khoa                             | 20/12 |
| 4.5 | Slide và kịch bản demo 20 phút theo 6 luồng                                                                                       | Sỹ + Thịnh                       | 20/12 |
| 4.6 | Tổng duyệt demo trên URL thật, nạp lại dữ liệu mẫu sạch                                                                           | Cả nhóm                          | 21/12 |

Các tài liệu chỉ tốn công nếu để đến cuối: nên vẽ biểu đồ lớp ngay khi lớp miền ở tuần 1 xong, rồi cập nhật dần.

## 9. Rủi ro và thứ tự cắt nếu trễ

Làm hết trong 3 tuần là khả thi với AI nhưng sát; rủi ro lớn nhất là ghép nối và review chậm, không phải viết mã.

| Rủi ro                                     | Dấu hiệu                          | Cách xử lý                                                               |
| ------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------ |
| Schema đổi liên tục làm vỡ code người khác | Nhiều PR cùng sửa migration       | Chỉ Khoa merge migration trong tuần 1; sau đó mỗi migration một PR riêng |
| PR chất đống ở cột Review                  | Quá 5 PR chờ hơn 12 giờ           | Mỗi người duyệt PR trước khi mở việc mới mỗi sáng                        |
| AI viết code chạy được nhưng sai nghiệp vụ | Test qua nhưng ca T1–T16 trượt    | Viết test từ tiêu chí nghiệm thu trước, rồi mới cho AI viết code         |
| Mảng đặt sân hoặc thanh toán trễ           | 2.1 hoặc 2.5 chưa xong ngày 12/12 | Người xong sớm nhận issue `help-wanted` của mảng đó                      |
| Supabase/Vercel lỗi ngày demo              | Website không mở được             | Kiểm tra 20/12; quay sẵn video demo dự phòng                             |

Nếu ngày 14/12 chưa đủ P0: dừng mọi việc P1/P2 cho tới khi đủ. Nếu ngày 17/12 vẫn còn việc, cắt theo thứ tự này (đầu tiên bị cắt trước):

1. 3.14 Phân tích khách và khuyến mãi (P2)
2. 3.13 Giải đấu (P2)
3. 3.4 Công nợ khách cố định
4. 3.9 Lịch bảo trì định kỳ
5. 3.12 Đánh giá và đồng ý quảng bá
6. 3.1 Lịch lặp lại

Mỗi mục bị cắt phải được ghi vào báo cáo cuối kèm lý do, theo quy định của bản đặc tả.

## 10. Việc cần làm ngay hôm nay

- [ ] Tạo repo GitHub, thêm 5 thành viên, bật bảo vệ nhánh `main` (bắt buộc PR + 1 duyệt + CI xanh)
- [ ] Tạo 4 milestone, bộ nhãn và bảng GitHub Projects theo mục 4
- [ ] Tạo toàn bộ issue từ mục 5–8, gắn người, nhãn, milestone
- [ ] Dự án Supabase (một, dùng chung) và dự án Vercel nối với repo
- [ ] Chốt 4 câu hỏi mở trong bản đặc tả (bồi thường, VAT, thời gian giữ chỗ, trạng thái Xung đột) để không phải làm lại
- [ ] Mỗi người bắt đầu issue đầu tiên của mình (1.1, 1.7, 1.10, 1.12, 1.14)

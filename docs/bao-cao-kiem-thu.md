# Báo cáo Kiểm thử Nghiệm thu T1–T16 (Issue `#48`)

Tài liệu này tổng hợp kết quả kiểm thử tự động cho dự án **Hệ thống Quản lý Sân Thể thao (SE100.R11)**, đối chiếu đủ 16 ca nghiệm thu `T1–T16` theo `docs/dac-ta.md` (mục 10) và tiêu chí nghiệm thu của Issue `#48`.

- **Ngày cập nhật:** `28/12/2026` (lập lần đầu `18/12/2026`)
- **Mã nguồn kiểm thử:** nhánh `dev` sau đợt hoàn thiện QA (`PR #101`–`#111`).
- **Môi trường local:** `Next.js 16.4.6`, `Supabase Local 127.0.0.1:54321`, `29/29` migration + `supabase/seed.sql`, nạp lại bằng `npm run db:reset` ngay trước khi chạy.
- **Môi trường demo:** <https://se100-he-thong-quan-ly-san-the-thao.vercel.app> + Supabase Cloud (`hxgziijehasqraxsvjww`), chỉ chạy nhóm ca an toàn (không ghi dữ liệu).
- **Bảo vệ dữ liệu Cloud:** Helper ghi DB (`e2e/helpers/local-supabase.ts`) chặn cứng nếu `NEXT_PUBLIC_SUPABASE_URL` không trỏ về `127.0.0.1:54321`/`localhost:54321` hoặc khi đặt `PLAYWRIGHT_BASE_URL`; các ca ghi dữ liệu mang thẻ `@local-destructive` và không chạy trên URL demo.

---

## 1. Tổng hợp Kết quả Thực thi

| Hạng mục kiểm chứng                        | Lệnh thực thi                                                | Kết quả | Chi tiết thực tế                                                              |
| :----------------------------------------- | :----------------------------------------------------------- | :-----: | :---------------------------------------------------------------------------- |
| Lint, typecheck, unit test (28/12/2026)    | `npm run check`                                              | **ĐẠT** | `0` lỗi lint/typecheck; Vitest `27/27` tệp, **`184/184` đạt**                 |
| Build production                           | `npm run build`                                              | **ĐẠT** | `44/44` route biên dịch thành công (thêm `/vat-tu/quay`)                      |
| Bất biến SQL Milestone 1                   | `supabase/tests/verify_m1_invariants.sql`                    | **ĐẠT** | `PHAN 1 DAT` (số liệu T16 khớp) + `PHAN 2 DAT`, tự `ROLLBACK`                 |
| Bất biến SQL Milestone 2                   | `supabase/tests/verify_m2_invariants.sql`                    | **ĐẠT** | `PHAN 1 DAT` + `PHAN 2 DAT`, tự `ROLLBACK`                                    |
| Bất biến SQL R12 (quầy vật tư)             | `supabase/tests/verify_r12_invariants.sql`                   | **ĐẠT** | `R12 DAT`, tự `ROLLBACK`                                                      |
| Bất biến SQL Milestone 3                   | `supabase/tests/verify_m3_invariants.sql`                    | **ĐẠT** | `PHAN 1 DAT` + `PHAN 2 DAT`, tự `ROLLBACK`                                    |
| Playwright E2E local (21/12/2026, sau R12) | `npm run db:reset` → `npx playwright test`                   | **ĐẠT** | **`76/76` đạt** (`0` lỗi, `0` bỏ qua) — `4.1 phút`                            |
| Playwright E2E local (19/12/2026)          | `npm run db:reset` → `npm run e2e`, 2 lượt (PR `#71`)        | **ĐẠT** | `70/70` và `70/70`                                                            |
| Playwright trên URL demo (19/12)           | `PLAYWRIGHT_BASE_URL=<URL demo> npm run e2e:safe` (PR `#71`) | **ĐẠT** | **`34/34` đạt**, `0` bỏ qua                                                   |
| Chạy thử kịch bản demo (21/12/2026)        | Playwright theo `docs/kich-ban-demo.md`                      | **ĐẠT** | `26` bước, hệ thống cho đúng kết quả mong đợi (chi tiết ở mục 4 của kịch bản) |

Phân bổ `76` ca Playwright theo project:

- `desktop` (nhóm an toàn, `Desktop Chrome`): `19` ca
- `mobile` (nhóm an toàn, `Pixel 7 390px`): `19` ca
- `desktop-local` (`@local-destructive`, chạy sau `desktop` & `mobile`): `19` ca
- `mobile-local` (`@local-destructive`, chạy sau `desktop-local` để tránh tranh chấp trạng thái toàn cục): `19` ca

Nhóm an toàn (`desktop` + `mobile` = `38` ca, trước R12 là `34`) là nhóm chạy được trên URL demo; nó phủ T7 (phần chữ ký HMAC), T12 và T16. Các ca còn lại của T1–T16 cần tạo, sửa dữ liệu nên chỉ chạy trên Supabase local.

---

## 2. Kết quả Chi tiết 16 Ca Nghiệm thu (`T1–T16`)

- **Tỷ lệ phủ E2E Playwright:** **16/16 (100%)**
- **Tỷ lệ đạt P0 (`14/14` ca):** **100%**
- **Tỷ lệ đạt P1 (`2/2` ca):** **100%**

|  Mã ca  | Ưu tiên | Kịch bản (`docs/dac-ta.md` mục 10)                                                               | Tệp kiểm thử Playwright (`e2e/`)                                | Kết quả Local (Desktop & Mobile) | Bằng chứng kiểm chứng chính                                                                                                                                            |
| :-----: | :-----: | :----------------------------------------------------------------------------------------------- | :-------------------------------------------------------------- | :------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **T1**  |   P0    | Khách đặt sân online, trả cọc thành công (`C2`, `D1`)                                            | `e2e/milestone-1.spec.ts:260`                                   |             **ĐẠT**              | Chọn slot trên `/lich-trong`, tạo mã `LD-*`, giữ chỗ 10 phút, thanh toán thử nghiệm → `Đã xác nhận`, đồng bộ Realtime.                                                 |
| **T2**  |   P0    | Khách đặt rồi bỏ dở, quá 10 phút tự Hết hạn và thả slot (`C5`)                                   | `e2e/acceptance-t1-t16.spec.ts:33`                              |             **ĐẠT**              | Tạo lượt `Chờ cọc`, lùi `het_han_giu_cho` về quá khứ, chạy `xu_ly_het_han_giu_cho()` → UI hiện `Hết hạn`, slot trở về `trong`.                                         |
| **T3**  |   P0    | Hai phiên đặt cùng sân cùng giờ → 1 thành công, 1 `XUNG_DOT` + gợi ý (`N4`)                      | `e2e/milestone-1.spec.ts:260`                                   |             **ĐẠT**              | Phiên khách xác nhận trước, phiên lễ tân gửi trùng slot → nhận thông báo xung đột kèm gợi ý sân/giờ trống thay thế.                                                    |
| **T4**  |   P0    | Đặt/dời ngoài giờ mở cửa hoặc `bat_dau >= ket_thuc` bị từ chối kèm lý do (`B3`)                  | `e2e/acceptance-t1-t16.spec.ts:88`                              |             **ĐẠT**              | Dời lịch `10:00 → 09:00` bị từ chối kèm lý do; gia hạn `21:00–22:00` thêm 30 phút vượt `22:00` bị từ chối `NGOAI_GIO_MO_CUA`.                                          |
| **T5**  |   P0    | Quá 15 phút không check-in → Vắng mặt, trống sân, `+1` điểm phạt (`C6`, `F3`)                    | `e2e/acceptance-t1-t16.spec.ts:135`                             |             **ĐẠT**              | Dịch `bat_dau` lùi 20 phút, chạy `xu_ly_vang_mat_tu_dong()` 2 lần → `Vắng mặt`, xóa `lich_giu_cho`, tăng đúng `+1` điểm phạt (idempotent).                             |
| **T6**  |   P0    | Hủy trước `≥ 24h` hoàn toàn bộ cọc; hủy muộn `< 24h` mất cọc (`C4`, `D4`)                        | `e2e/acceptance-t1-t16.spec.ts:195`                             |             **ĐẠT**              | Hủy sớm: phí `0 đ`, Chủ duyệt & xác nhận trên `/quan-ly/hoan-tien` → `Đã hoàn`. Hủy muộn (`+3h`): hoàn `0 đ`, giữ nguyên `Đã thu cọc`.                                 |
| **T7**  |   P0    | Webhook thanh toán gửi lặp cùng mã chỉ ghi tiền 1 lần (`D1`, `N3`)                               | `e2e/milestone-1.spec.ts:93,260`                                |             **ĐẠT**              | Từ chối `401` khi thiếu/sai chữ ký HMAC; bấm gửi lại webhook cùng mã → báo trùng và không tăng số giao dịch.                                                           |
| **T8**  |   P0    | Hóa đơn gộp: sân + 2 nước + 1 vợt thuê + cọc + 1 voucher (`D3`, `E1`, `E2`)                      | `e2e/acceptance-t1-t16.spec.ts:269`                             |             **ĐẠT**              | Tiền sân `80.000đ` + 2 nước `20.000đ` + 1 vợt `40.000đ` − voucher `15.000đ` = `125.000 đ`; đã thu `24.000 đ` → còn phải thu `101.000 đ`.                               |
| **T9**  |   P1    | Trả vợt hỏng: giảm tồn, phiếu báo hỏng, nhân viên xác nhận mức đền (`E5`)                        | `e2e/acceptance-t1-t16.spec.ts:604`                             |             **ĐẠT**              | Nút xác nhận bị khóa cho đến khi nhập lý do và tích xác nhận; sau xác nhận tồn kho giảm `1`, tạo `phieu_bao_hong_tai_san`, cộng phí `Bồi thường dụng cụ` vào hóa đơn.  |
| **T10** |   P0    | Báo sự cố trên sân có 3 lượt tương lai → Bảo trì, chặn đặt mới, xử lý đủ 3 lượt (`G2`, `G3`)     | `e2e/acceptance-t1-t16.spec.ts:368`                             |             **ĐẠT**              | Tạo 3 lượt tương lai → báo sự cố khóa sân → lưới hiện `bao_tri` → liệt kê & xử lý đủ 3 lượt trên `/su-co` → đóng ticket mở lại sân.                                    |
| **T11** |   P0    | Chốt ca có chênh lệch tiền mặt bắt buộc lý do & người phụ trách (`D5`)                           | `e2e/acceptance-t1-t16.spec.ts:442`                             |             **ĐẠT**              | Nhập lệch `-20.000đ` hiện trường bắt buộc lý do & người phụ trách; gửi lý do khoảng trắng bị máy chủ từ chối; điền đủ chốt ca thành công.                              |
| **T12** |   P0    | Lễ tân mở trang báo cáo doanh thu bị từ chối (`A2`, `N1`)                                        | `e2e/milestone-1.spec.ts:121,144`, `e2e/milestone-2.spec.ts:57` |             **ĐẠT**              | Chưa đăng nhập chuyển về `/dang-nhap`; lễ tân vào `/ke-toan`, `/quan-ly/san`, `/vat-tu` bị chuyển hướng `/khong-co-quyen`.                                             |
| **T13** |   P0    | Dời lịch sang slot đã có người / lỗi vẫn giữ nguyên lịch cũ (`C4`)                               | `e2e/acceptance-t1-t16.spec.ts:494`                             |             **ĐẠT**              | Dời lượt `08:00` sang `10:00` đang kín → báo xung đột; tải lại trang xác nhận lịch `08:00` và trạng thái `Đã xác nhận` giữ nguyên.                                     |
| **T14** |   P0    | Đổi bảng giá sau khi có lượt đã xác nhận → lượt cũ giữ giá cũ, lượt mới dùng giá mới (`B2`)      | `e2e/acceptance-t1-t16.spec.ts:538`                             |             **ĐẠT**              | Sửa `BG-TN-THUONG-TD` từ `200.000đ` lên `240.000đ` trên `/quan-ly/bang-gia` → lượt mới tính `240.000 đ`, lượt cũ vẫn giữ `200.000 đ`.                                  |
| **T15** |   P1    | Mô phỏng cổng thanh toán lỗi → ẩn online, giữ chỗ & thu tiền mặt + đồng bộ giao dịch treo (`D6`) | `e2e/acceptance-t1-t16.spec.ts:708`                             |             **ĐẠT**              | Đồng bộ giao dịch `cho_xu_ly` trên hóa đơn; bật cổng lỗi ẩn nút online, khách giữ chỗ trả quầy, lễ tân thu tiền mặt thành công → `Đã xác nhận`, sau đó khôi phục cổng. |
| **T16** |   P0    | Doanh thu & tỷ lệ lấp đầy trên dữ liệu mẫu khớp tính tay (`I1`, `I2`)                            | `e2e/milestone-2.spec.ts:81`                                    |             **ĐẠT**              | `/ke-toan?tuNgay=2026-11-16&denNgay=2026-11-22&loaiKy=ngay` hiển thị đúng `17.420.000` và `5%`.                                                                        |

---

## 3. Các Vấn đề Phát hiện & Xử lý trong Quá trình Kiểm thử

1. **Cô lập dữ liệu mẫu `T16`:** Các ca nghiệm thu tạo lượt đặt có thanh toán sử dụng các sân mẫu sẵn có trên ngày tương lai tách biệt thay vì tạo sân mới (vì bảng `thanh_toan` bất biến không cho xóa FK), đảm bảo tổng số sân luôn giữ đúng `20` sân cho `T16`.
2. **Tránh xung đột giữa `desktop-local` và `mobile-local`:** Cấu hình `mobile-local` chạy sau `desktop-local` (`dependencies: ["desktop-local"]`) trong `playwright.config.ts`, và chạy tuần tự tệp `e2e/acceptance-t1-t16.spec.ts` với `T15` ở cuối cùng để cờ toàn cục `cong_thanh_toan_dang_loi` không ảnh hưởng các ca khác.
3. **Tránh ngày lễ tự động trong helper chọn ngày thường:** `layNgayThuongTuongLaiVN()` loại trừ các ngày lễ cố định (`01-01`, `04-30`, `05-01`, `09-02`) sau khi phát hiện ngày `+14` rơi đúng `01/01/2027` (áp dụng giá ngày lễ `300.000đ`).
4. **Phân quyền RLS đúng đặc tả trên `/vat-tu` (`T9`):** Tài khoản `quan_ly_vat_tu` không đọc được `luot_dat.ma_dat` theo chính sách bảo mật PII (`A2`/`N1`); test định vị đúng dòng thuê bằng `ma_phieu_thue`.

---

## 4. Hạng mục Còn Tồn & Điều kiện Đóng Issue `#48`

- **Đã đạt:** 16/16 ca T1–T16 có E2E Playwright và đạt trên Supabase local sạch; nhóm ca an toàn đạt `34/34` trên URL demo công khai (trước R12); `N8` đo trên bản build production đạt (tải lưới 20 sân × 30 ngày dưới 400 ms, xem `docs/trang-thai-milestone-4.md`).
- **Đã sửa ở R12** (phát hiện khi viết tài liệu bàn giao, test ở `e2e/r12-ban-giao.spec.ts` và `supabase/tests/verify_r12_invariants.sql`):
  - Quản lý vật tư có trang **Quầy F&B & thuê dụng cụ** (`/vat-tu/quay`, E1, E2). Lượt đặt lấy qua RPC `danh_sach_luot_dat_quay_vat_tu()` (migration `20261220184848_r12_vat_tu_quay_ban_thue`): chỉ mã đặt, sân, giờ, trạng thái của lượt hôm nay; RLS của `luot_dat` giữ nguyên.
  - Khách hàng có liên kết **Báo sự cố** trên thanh điều hướng (từ 1280 px), menu di động và chân trang.
  - Cảnh báo `Date.now()` khi prerender trên mọi trang đã đăng nhập: do Partial Prefetching dựng sẵn nội dung phụ thuộc cookie, trong khi `supabase.auth.getUser()` so `Date.now()` với hạn token. `createClient()` phía máy chủ gọi `connection()` trước khi đọc cookie; đã kiểm tra lớp phủ `next dev` sạch trên toàn bộ route của 7 vai trò.
  - Lượt Chờ cọc trong dữ liệu mẫu giữ chỗ đúng 10 phút sau khi nạp (trước đây bị dời hạn theo ngày nạp thành vài ngày); `verify_m1_invariants.sql` chấp nhận các lượt này đã chuyển `het_han`.
  - Thanh điều hướng công khai không còn tràn ở bề rộng 1024–1279 px khi khách đăng nhập.
- **Đã bổ sung trong đợt hoàn thiện 28/12/2026 (`PR #101`–`#111`):**
  - Bổ sung 10 bộ unit test mới (nâng tổng lên **27 tệp / 184 ca Vitest** đạt 100%), bao gồm `lib/dat-san/nhom-khung-gio.test.ts` (gom nhóm đặt nhiều khung giờ không liên tiếp) và `lib/storage/anh-dinh-kem.test.ts` (chuẩn hóa URL bucket `minh-chung` và giới hạn tối đa 5 ảnh).
  - Kiểm chứng toàn bộ luồng mới trên môi trường local: đặt nhiều khung giờ, khách vãng lai đặt nhanh 100%, mở/chốt ca lễ tân, phân loại sự cố, báo hỏng dụng cụ kèm ảnh từ lễ tân & khách hàng, popup xác nhận thao tác và checkbox Ghi nhớ tôi.
- **Việc vận hành còn lại (không chặn đóng `#48`, theo dõi ở `#53`):**
  1. Áp các migration mới lên Supabase Cloud (`npx supabase db push`): `20261228065816_pr4_rbac_tournament_voucher_fixes`, `20261228093000_pr5_multi_slot_booking`, `20261228103000_pr6_guest_online_booking`, `20261228131124_pr10_image_attachments` (đủ `29/29`).
  2. Nạp lại dữ liệu mẫu trên Cloud sáng ngày demo rồi chạy lại `e2e:safe` trên URL demo, kỳ vọng `38/38` (checklist ở `docs/tong-duyet-demo.md`).

# Báo cáo Sẵn sàng Phát hành & Cổng Milestone 4 (Release Readiness Gate)

Tài liệu này ghi nhận kết quả kiểm chứng toàn diện trên môi trường local sạch, đánh giá nghiệm thu `T1–T16`, kiểm tra hiệu năng `N8`, kiểm toán bộ phát nhắc lịch tự động (`C8`), đối chiếu các issue Milestone 3 còn mở (`#34`–`#40`, `#44`–`#47`) và quyết định sẵn sàng phát hành (Go / No-Go) cho dự án **Hệ thống Quản lý Sân Thể thao (SE100.R11)**.

- **Ngày kiểm chứng:** `19/12/2026`
- **Nhánh cơ sở (`baseline`):** `feat/35-c8-nhac-lich-tu-dong` (tách từ `dev` đã tích hợp `d718855`, không dùng `main`)
- **Commit SHA đã xác minh trước đợt bổ sung E2E `T1–T16`:** `5c6cd7f` (`4.1: Bao cao san sang phat hanh Milestone 4 va sua loi hoi quy E2E/Realtime`) và `d718855` (`4.1: Hoan thien kiem thu nghiem thu E2E T1-T16 va bao cao kiem thu (#48)`)
- **Trạng thái đóng băng tính năng:** Đang áp dụng (không thêm tính năng P2 mới, không thiết kế lại UI).
- **Cập nhật đợt hoàn thiện bộ phát nhắc lịch tự động `C8` (Issue `#35`):**
  - Chọn kiến trúc **Supabase `pg_cron` + `pg_net` + Supabase Vault** (`*/5 * * * *`, chi phí `$0/tháng`) sau khi xác minh giới hạn gói **Vercel Hobby** (chỉ cho phép cron 1 lần/ngày, lỗi build nếu đặt `*/5 * * * *`) và **GitHub Actions** (repo `PRIVATE` chỉ có 2.000 phút miễn phí/tháng, chạy mỗi 5 phút tốn ~8.640 phút/tháng).
  - Migration tăng dần `supabase/migrations/20261218171907_m3_c8_auto_reminder_dispatcher.sql`: bật `pg_net`, thêm trạng thái `da_huy` + cột lease `dang_xu_ly_den`, tự hủy nhắc lịch cũ khi lượt đặt bị hủy/dời/tắt nhận tin, nhận lô nguyên tử `FOR UPDATE SKIP LOCKED` (`public.nhan_hang_doi_nhac_lich`), và hàm `public.chay_tac_vu_nhac_lich_60_phut()` chỉ gọi HTTP khi có hàng đợi cần gửi (kèm tự dọn `net._http_response` cũ hơn 7 ngày).
  - `lib/email/cron-auth.ts`, `app/api/cron/nhac-lich/route.ts`, `lib/email/mailer.ts`, `.env.example`: xác thực `CRON_SECRET` bằng `timingSafeEqual`, hỗ trợ cả `POST` và `GET`, giữ nguyên phân quyền `chu_trung_tam`/`le_tan`, không tiêu hao `so_lan_thu` khi thiếu `RESEND_API_KEY`, và bổ sung `CRON_SECRET=` vào `.env.example`.
  - Kiểm thử tự động bổ sung: `lib/email/mailer.test.ts` (5 test), `app/api/cron/nhac-lich/route.test.ts` (5 test), mở rộng `verify_m3_invariants.sql` cho `C8`, xác minh trực tiếp `pg_cron` + Vault + `pg_net` trên local và giữ nguyên `68/68` ca Playwright.
- **Cập nhật đợt hoàn thiện nghiệm thu `T1–T16` (Issue `#48`):**
  - `e2e/helpers/local-supabase.ts`: bộ helper cô lập cho Supabase local có chốt chặn cứng từ chối ghi/xóa nếu không phải `127.0.0.1:54321`/`localhost:54321` hoặc khi đặt `PLAYWRIGHT_BASE_URL`; loại trừ ngày lễ cố định khi chọn ngày thường tương lai.
  - `e2e/acceptance-t1-t16.spec.ts`: bổ sung đầy đủ 9 ca P0 (`T2`, `T4`, `T5`, `T6`, `T8`, `T10`, `T11`, `T13`, `T14`) và 2 ca P1 (`T9`, `T15`) gắn thẻ `@local-destructive`, chạy trên các sân mẫu sẵn có ở ngày tương lai tách biệt để không làm lệch mẫu số `20` sân của `T16`.
  - `playwright.config.ts`: cấu hình `mobile-local` phụ thuộc `desktop-local` (`dependencies: ["desktop-local"]`) để triệt tiêu tranh chấp cờ toàn cục (`cong_thanh_toan_dang_loi`, `bang_gia`, `ca_lam`) giữa hai viewport.
  - `docs/bao-cao-kiem-thu.md`: báo cáo kiểm thử chi tiết từng ca `T1–T16`, kết quả thực thi 2 lượt sạch liên tiếp (`68/68`) và danh mục chặn triển khai còn lại.

---

## 1. Quyết định Sẵn sàng Phát hành (Release Readiness Decision)

> **QUYẾT ĐỊNH: NO-GO (CHƯA SẴN SÀNG PHÁT HÀNH / CHƯA ĐẠT CỔNG MILESTONE 4)**

**Lý do cốt lõi:**

1. **Đã giải quyết ở Local — Phủ đủ `16/16` ca `T1–T16` trong Playwright `e2e/` (Issue `#48`):** Toàn bộ **68/68** ca Playwright đạt trên cả `desktop`, `mobile`, `desktop-local`, `mobile-local` (`0` lỗi, `0` bỏ qua) qua **2 lượt chạy liên tiếp từ DB local sạch** (`100%` ca P0 `14/14` và `100%` ca P1 `2/2` đạt).
2. **Chặn P0 — Chưa chạy kiểm chứng trên URL demo công khai (`W1`, `W7`, Issue `#48`):** Cơ sở dữ liệu Supabase Cloud (`hxgziijehasqraxsvjww`) có đủ `19/19` migration nhưng hiện chưa nạp dữ liệu mẫu demo sạch (`0` bản ghi và không được tự ý ghi đè trong đợt này), đồng thời chưa chạy `PLAYWRIGHT_BASE_URL=<URL demo> npm run e2e:safe` trên URL thật. **Issue `#48` sẵn sàng đóng ~85% (đạt 100% phần local; chỉ còn bước xác minh trên URL demo).**
3. **Chặn P0 — Bộ sản phẩm bàn giao Milestone 4 chưa hoàn tất:** Các issue `#49` (`[4.2]` báo cáo phân tích thiết kế), `#50` (`[4.3]` hướng dẫn sử dụng theo vai trò), `#51` (`[4.4]` README cài đặt dưới 10 phút), `#52` (`[4.5]` slide & kịch bản demo 20 phút), `#53` (`[4.6]` tổng duyệt demo) vẫn đang mở.
4. **Hạn chế vận hành P1 — Bộ phát nhắc lịch tự động `C8` (Issue `#35`) chờ xác minh email thật trên Production:** Đã đẩy migration `#20` lên Supabase Cloud (`20/20`), cấu hình `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` trên Vercel (`production` & `preview`), đồng bộ Supabase Vault (`se100_cron_dispatch_url`, `se100_cron_secret`) và xác minh `401` / `200` (`POST` & `GET`) trên Vercel Preview; chỉ còn xác minh 1 email nhắc lịch tự gửi sau khi bản mã được phát hành lên `main`.

---

## 2. Kết quả Kiểm thử Thực tế (Phase 1 & Phase 2)

### 2.1 Khôi phục môi trường local (Phase 1)

- Docker Desktop đã khởi động (`29.10.1`), Supabase local chạy tại `http://127.0.0.1:54321` (Postgres `127.0.0.1:54322`).
- Phát hiện và xử lý lỗi môi trường Windows: tệp `.env.local` chứa ký tự **UTF-8 BOM** (`EF BB BF`) khiến `process.loadEnvFile('.env.local')` đọc sai khóa `NEXT_PUBLIC_SUPABASE_URL` thành `undefined` và làm 22 ca E2E local bị `skip`. Đã bỏ BOM khỏi `.env.local` và gia cố bộ đọc `.env.local` trong `playwright.config.ts`.
- Không động chạm hay ghi dữ liệu vào Supabase Cloud (`hxgziijehasqraxsvjww`). Không lộ hay commit khóa bí mật.

### 2.2 Bảng kết quả kiểm thử tổng hợp (sau chỉnh sửa cuối)

| Hạng mục kiểm chứng                  | Lệnh thực thi                             | Kết quả | Chi tiết thực tế                                                                                                                                                   |
| :----------------------------------- | :---------------------------------------- | :-----: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Định dạng mã nguồn                   | `npm run format:check`                    | **ĐẠT** | `All matched files use Prettier code style!`                                                                                                                       |
| Lint (ESLint)                        | `npm run lint`                            | **ĐẠT** | `0` lỗi, `0` cảnh báo                                                                                                                                              |
| Kiểm tra kiểu TypeScript             | `npm run typecheck`                       | **ĐẠT** | `next typegen && tsc --noEmit` — `0` lỗi                                                                                                                           |
| Unit test lớp miền & tiện ích        | `npm run test` (Vitest)                   | **ĐẠT** | `17/17` tệp test, `132/132` test case đạt (`957ms`, gồm 10 test `mailer.test.ts` & `route.test.ts`)                                                                |
| Build production                     | `npm run build`                           | **ĐẠT** | Next.js `16.4.6` (Turbopack), `43/43` route biên dịch sạch (`cacheComponents: true`)                                                                               |
| Nạp migration & seed local           | `npm run db:reset`                        | **ĐẠT** | `20/20` migration + `supabase/seed.sql` nạp sạch trên `127.0.0.1:54322` (`24s`)                                                                                    |
| Bất biến SQL Milestone 1             | `verify_m1_invariants.sql`                | **ĐẠT** | `PHAN 1 DAT` (khớp 100% T16: `17.420.000đ`, `2.920.000đ`, thực thu ròng `22.806.000đ`) + `PHAN 2 DAT` (`23P01`, `42501`, `23514`, audit trigger), tự `ROLLBACK`    |
| Bất biến SQL Milestone 2             | `verify_m2_invariants.sql`                | **ĐẠT** | `PHAN 1 DAT` (7 bảng M2 + RLS) + `PHAN 2 DAT` (`T2`, `T5`, `T6`, `T10`, `T11`, `T12`, `T13`, `T16`), tự `ROLLBACK`                                                 |
| Bất biến SQL Milestone 3             | `verify_m3_invariants.sql`                | **ĐẠT** | `PHAN 1 DAT` (17 bảng M3 + RLS) + `PHAN 2 DAT` (`#34`–`#47`, gồm `T9`, `T15` và đủ kịch bản `C8`: khóa đồng thời, dời/hủy lịch, `dong_y_nhac_lich`), tự `ROLLBACK` |
| Xác minh local `pg_cron` + `pg_net`  | `chay_tac_vu_nhac_lich_60_phut()` + Vault | **ĐẠT** | `pg_net` tự gửi `POST /api/cron/nhac-lich` kèm `Authorization: Bearer <secret>` khi có hàng đợi cần gửi (`request_id = 1`, `da_kich_hoat_http = true`)             |
| Playwright E2E — Sau hoàn thiện `C8` | `npm run db:reset` → `npm run e2e`        | **ĐẠT** | **`68/68` đạt (`0` lỗi, `0` bỏ qua)** trên `desktop`, `mobile`, `desktop-local`, `mobile-local` (`4.5 phút`), bảo toàn `16/16` ca `T1–T16`                         |
| Hiệu năng lưới lịch `N8`             | `next start -p 3100` + Playwright Chrome  | **ĐẠT** | 20 sân × cửa sổ 30 ngày: tải lạnh `276 ms`, tải ấm `97–398 ms` (trung vị `385 ms`), đổi ngày `26–51 ms` (ngưỡng ≤ `2.000 ms`)                                      |

### 2.3 Phân tích nhiễu dữ liệu test và lỗi phát hiện trong Phase 2

1. **Lỗi ứng dụng thật (P1 — Đã sửa):** `components/thong-bao-noi-bo-bell.tsx` gọi `.channel().subscribe()` trước khi gọi `supabase.auth.getSession()` và `supabase.realtime.setAuth(session.access_token)`. Do đó WebSocket Realtime chạy dưới vai trò `anon`, bị chính sách RLS `thong_bao_noi_bo_select` (kiểm tra `auth.uid()`) chặn toàn bộ sự kiện `INSERT` trên bảng `thong_bao_noi_bo`. Sau khi sửa, chuông thông báo lễ tân nhận ticket mới theo thời gian thực đạt trên cả `desktop-local` và `mobile-local`.
2. **Nhiễu dữ liệu giữa các ca test (Đã sửa):** `e2e/milestone-1.spec.ts` (`B1–B3`) thêm sân tạm `CL-E2E-*` vào `public.san` mà không xóa, khiến số sân tăng từ `20` lên `21` khi `e2e/milestone-2.spec.ts` (`T16`) chạy song song, làm tỷ lệ lấp đầy tụt từ `5%` (`112 / 2240`) xuống `4.76%` (`112 / 2352`). Đã bổ sung dọn sân tạm trong `finally` và cấu hình `dependencies: ["desktop", "mobile"]` cho nhóm `@local-destructive`.
3. **Tương thích với `F12` ở ca xung đột `T3` (Đã sửa):** Sau đợt UI redesign (`F12`), các `<option>` đã kín trên `#chon-gio-bat-dau` bị `disabled`, khiến bước chọn giờ sau khi khách đặt trong `e2e/milestone-1.spec.ts` chờ vô hạn 120s. Đã điều chỉnh để phiên lễ tân chọn sẵn slot khi còn trống rồi mới gửi sau khi khách 1 xác nhận — mô phỏng chính xác kịch bản xung đột đồng thời `T3`/`N4`.
4. **Hydration race & selector cũ sau UI redesign (Đã sửa):** Trên `/quan-ly/bao-tri`, `<BaoTriPanel>` nằm trong `<Suspense>` nên `#bt-ngay` bị điền trước khi hydrate xong; trên `/ve-sinh`, thẻ nhiệm vụ không còn dùng class `div.rounded-xl` và chuỗi trạng thái là `"Đã giao chỉ thị vệ sinh sân."`. Đã xử lý triệt để mà không giảm bất kỳ assertion nào.

---

## 3. Ma trận Nghiệm thu `T1–T16` (Phase 3)

Chú thích mức phủ Playwright (`e2e/`):

- **Đầy đủ**: kịch bản người dùng đầu-cuối khớp cột "Kết quả mong đợi" trong `docs/dac-ta.md` mục 10.
- **Một phần**: chỉ kiểm tra giao diện/cấu hình liên quan, chưa kiểm chứng hành vi nghiệp vụ đầy đủ trên trình duyệt.
- **Thiếu**: chưa có ca kiểm thử Playwright trong `e2e/` (mới kiểm chứng ở Vitest và/hoặc SQL invariants).

|  Mã ca  | Ưu tiên | Kịch bản (`docs/dac-ta.md` mục 10)                                                            | Vitest (`domain/`, `lib/`)                                         | SQL Invariants (`supabase/tests/`)                                                                                               | Playwright (`e2e/`)                                                                                                                          | Mức phủ E2E |
| :-----: | :-----: | :-------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- | :---------: |
| **T1**  |   P0    | Khách đặt sân online, trả cọc thành công (`C2`, `D1`)                                         | `domain/luot-dat.test.ts` (vòng đời `cho_coc → da_xac_nhan`)       | `verify_m1_invariants.sql` (`L160–L235`: `dat_san` + `xu_ly_webhook_thanh_toan`)                                                 | `e2e/milestone-1.spec.ts:275` (`@local-destructive`: chọn slot → tạo mã `LD-*` → thanh toán thử nghiệm → `Đã xác nhận`)                      | **Đầy đủ**  |
| **T2**  |   P0    | Khách đặt rồi bỏ dở, quá 10 phút tự Hết hạn & thả slot (`C5`)                                 | `domain/luot-dat.test.ts` (chuyển `cho_coc → het_han`)             | `verify_m2_invariants.sql:223–257` (`xu_ly_het_han_giu_cho` chuyển `het_han` và xóa giữ chỗ)                                     | `e2e/acceptance-t1-t16.spec.ts:29` (`@local-destructive`: đặt `Chờ cọc` → quá hạn → chạy `xu_ly_het_han_giu_cho()` → `Hết hạn`, slot trống)  | **Đầy đủ**  |
| **T3**  |   P0    | Hai phiên đặt cùng sân cùng giờ → 1 thành công, 1 `XUNG_DOT` + gợi ý (`N4`)                   | `lib/dat-san/tinh-toan-lich.test.ts`                               | `verify_m1_invariants.sql:180–210` (`23P01` exclusion constraint + gợi ý)                                                        | `e2e/milestone-1.spec.ts:275` (`@local-destructive`: khách 1 xác nhận + lễ tân gửi trùng → alert `XUNG_DOT` + gợi ý thay thế)                | **Đầy đủ**  |
| **T4**  |   P0    | Đặt ngoài giờ mở cửa hoặc `bat_dau >= ket_thuc` → bị từ chối (`B3`)                           | `domain/luot-dat.test.ts`, `lib/quan-ly/validation.test.ts`        | `verify_m1_invariants.sql:240–275` (`23514` check giờ)                                                                           | `e2e/acceptance-t1-t16.spec.ts:81` (`@local-destructive`: dời `10:00→09:00` bị từ chối & gia hạn quá `22:00` bị từ chối `NGOAI_GIO_MO_CUA`)  | **Đầy đủ**  |
| **T5**  |   P0    | Quá 15 phút không check-in → Vắng mặt, trống sân, +1 điểm phạt (`C6`, `F3`)                   | `domain/luot-dat.test.ts` (`da_xac_nhan → vang_mat`)               | `verify_m2_invariants.sql:223–257` (`xu_ly_vang_mat_tu_dong` + kiểm tra `+1` điểm phạt duy nhất)                                 | `e2e/acceptance-t1-t16.spec.ts:127` (`@local-destructive`: dịch `-20p`, chạy `xu_ly_vang_mat_tu_dong()` 2 lần → `Vắng mặt`, `+1` duy nhất)   | **Đầy đủ**  |
| **T6**  |   P0    | Hủy trước ≥ 24h hoàn toàn bộ cọc; hủy muộn mất cọc (`C4`, `D4`)                               | `domain/chinh-sach-huy.test.ts:9,35` (đủ cả 2 nhánh)               | `verify_m2_invariants.sql:204–221` (`huy_luot_dat` trước 24h + duyệt hoàn `48.000đ`)                                             | `e2e/acceptance-t1-t16.spec.ts:183` (`@local-destructive`: hủy sớm → Chủ duyệt & hoàn `Đã hoàn`; hủy muộn → hoàn `0 đ`, giữ `Đã thu cọc`)    | **Đầy đủ**  |
| **T7**  |   P0    | Webhook thanh toán gửi lặp cùng mã chỉ ghi tiền 1 lần (`D1`, `N3`)                            | `lib/thanh-toan/hmac.test.ts`                                      | `verify_m1_invariants.sql:215–235` (unique `ma_giao_dich`, idempotent)                                                           | `e2e/milestone-1.spec.ts:106` (401 sai/thiếu chữ ký) & `e2e/milestone-1.spec.ts:378` (bấm gửi lặp webhook, số dòng giao dịch không đổi)      | **Đầy đủ**  |
| **T8**  |   P0    | Hóa đơn gộp: sân + 2 nước + 1 vợt thuê + cọc + 1 voucher (`D3`, `E1`, `E2`)                   | `domain/hoa-don.test.ts:11` (khớp công thức mục 6.3)               | `verify_m2_invariants.sql:116–144` & `verify_m3_invariants.sql:210–225` (F&B, thuê dụng cụ, voucher)                             | `e2e/acceptance-t1-t16.spec.ts:257` (`@local-destructive`: `80k + 20k + 40k - 15k = 125.000 đ`, thu `24.000 đ`, còn `101.000 đ`)             | **Đầy đủ**  |
| **T9**  |   P1    | Trả vợt hỏng: giảm tồn, phiếu báo hỏng, đề xuất mức đền & nhân viên xác nhận (`E5`)           | `domain/kho.test.ts:165`, `domain/den-bu-dung-cu.test.ts:4`        | `verify_m3_invariants.sql:235–258` (`xu_ly_hu_hong_dung_cu`: chặn chưa xác nhận, xác nhận tạo phiếu báo hỏng & chống phạt trùng) | `e2e/acceptance-t1-t16.spec.ts:601` (`@local-destructive`: chặn khi chưa tích xác nhận, xác nhận giảm tồn `-1`, tạo phiếu & cộng hóa đơn)    | **Đầy đủ**  |
| **T10** |   P0    | Báo sự cố trên sân đang có 3 lượt tương lai → Bảo trì, liệt kê & xử lý đủ 3 lượt (`G2`, `G3`) | `domain/su-co.test.ts:5`                                           | `verify_m2_invariants.sql:259–273` (2 ticket → bảo trì → đóng hết mới mở lại)                                                    | `e2e/acceptance-t1-t16.spec.ts:352` (`@local-destructive`: 3 lượt tương lai → khóa `bao_tri` → xử lý đủ 3 lượt trên `/su-co` → đóng ticket)  | **Đầy đủ**  |
| **T11** |   P0    | Chốt ca có chênh lệch tiền mặt bắt buộc lý do & người phụ trách (`D5`)                        | `domain/ca-lam.test.ts:27`                                         | `verify_m2_invariants.sql:146–155` (`chot_ca_lam` từ chối khi thiếu lý do, đạt khi đủ)                                           | `e2e/acceptance-t1-t16.spec.ts:435` (`@local-destructive`: lệch `-20k` hiện trường bắt buộc, từ chối lý do rỗng, điền đủ chốt ca đạt)        | **Đầy đủ**  |
| **T12** |   P0    | Lễ tân mở trang báo cáo doanh thu bị từ chối (`A2`, `N1`)                                     | —                                                                  | `verify_m2_invariants.sql:99–106` (`42501` chặn `bao_cao_tong_hop`), `verify_m3_invariants.sql` (`42501` chặn `bao_cao_cong_no`) | `e2e/milestone-1.spec.ts:134,160` & `e2e/milestone-2.spec.ts:60` (chuyển hướng `/dang-nhap` và `/khong-co-quyen`)                            | **Đầy đủ**  |
| **T13** |   P0    | Dời lịch sang slot đã có người & lỗi giữa chừng vẫn giữ nguyên lịch cũ (`C4`)                 | `domain/luot-dat.test.ts`                                          | `verify_m2_invariants.sql:157–181` (`doi_lich_dat_san` trả `XUNG_DOT`, giữ nguyên `bat_dau`/`ket_thuc` cũ)                       | `e2e/acceptance-t1-t16.spec.ts:493` (`@local-destructive`: dời `08:00→10:00` kín → báo xung đột, tải lại giữ nguyên `08:00` `Đã xác nhận`)   | **Đầy đủ**  |
| **T14** |   P0    | Đổi bảng giá sau khi có lượt đã xác nhận → lượt cũ giữ giá cũ, lượt mới dùng giá mới (`B2`)   | `domain/bang-gia.test.ts:27`                                       | `verify_m1_invariants.sql` (cột chụp `tien_san` trên `luot_dat`)                                                                 | `e2e/acceptance-t1-t16.spec.ts:538` (`@local-destructive`: đổi `BG-TN-THUONG-TD` `200k→240k`, lượt cũ giữ `200.000 đ`, mới dùng `240.000 đ`) | **Đầy đủ**  |
| **T15** |   P1    | Mô phỏng cổng thanh toán lỗi → ẩn online, giữ chỗ & trả tiền mặt tại quầy (`D6`)              | —                                                                  | `verify_m3_invariants.sql:168–186` (`bat_tat_loi_cong_thanh_toan`, `chuyen_giu_cho_thanh_toan_quay`, `dong_bo_giao_dich_treo`)   | `e2e/acceptance-t1-t16.spec.ts:708` (`@local-destructive`: đồng bộ giao dịch treo, bật cổng lỗi ẩn online, giữ chỗ & thu tiền mặt tại quầy)  | **Đầy đủ**  |
| **T16** |   P0    | Doanh thu & tỷ lệ lấp đầy trên dữ liệu mẫu khớp tính tay (`I1`, `I2`)                         | `domain/bao-cao.test.ts:4,61` (`17.420.000đ`, `5%`, `22.806.000đ`) | `verify_m1_invariants.sql:85–143` & `verify_m2_invariants.sql:108–115`                                                           | `e2e/milestone-2.spec.ts:84` (`/ke-toan?tuNgay=2026-11-16&denNgay=2026-11-22&loaiKy=ngay` → `17.420.000` và `5%`)                            | **Đầy đủ**  |

---

## 4. Tách biệt Kiểm thử An toàn (Deployed Demo) và Kiểm thử Ghi dữ liệu (Local)

Đã tách rõ trong `playwright.config.ts` và `package.json`:

- **Nhóm an toàn (`npm run e2e:safe` — projects `desktop`, `mobile`, lọc `grepInvert: /@local-destructive/`):**
  - Không tạo/sửa/xóa bản ghi DB; an toàn để chạy trực tiếp lên URL demo (`PLAYWRIGHT_BASE_URL=https://... npm run e2e:safe`).
  - Bao gồm: các trang công khai (`A4`, `W4`, `W6`, `F1–F23`), kiểm tra webhook từ chối 401 (`N3`), chuyển hướng RBAC chưa đăng nhập & đã đăng nhập (`A2`, `N1`, `T12`), xem lịch sử khách (`F1`), xem tài khoản & tùy chọn riêng tư (`F5`), và đối chiếu báo cáo `T16` (`I1`, `I2`).
  - Lưu ý: các ca đăng nhập trên URL demo yêu cầu DB demo đã nạp bộ dữ liệu mẫu (`supabase/seed.sql`) và đã cấu hình `PAYMENT_WEBHOOK_SECRET`.
- **Nhóm tích hợp ghi dữ liệu (`npm run e2e:local` — projects `desktop-local`, `mobile-local`, lọc `grep: /@local-destructive/`):**
  - Tự động chỉ kích hoạt khi `NEXT_PUBLIC_SUPABASE_URL` trỏ về `127.0.0.1:54321` / `localhost:54321` **và** không đặt `PLAYWRIGHT_BASE_URL`.
  - Phụ thuộc (`dependencies: ["desktop", "mobile"]`) để không bao giờ tranh chấp dữ liệu với `T16`.
  - Bao gồm: thu hồi quyền nhân viên (`A3`), quản lý sân/bảng giá (`B1–B3`, tự dọn sân tạm), đặt sân online + Realtime + thanh toán thử nghiệm + xung đột tại quầy (`T1`, `T3`, `T7`), nhập chi phí (`I6`), lịch bảo trì (`G6`), và ticket sự cố Realtime + giao/hoàn thành nhiệm vụ vệ sinh (`G5`).

---

## 5. Kiến trúc & Kiểm toán Bộ phát Nhắc lịch Tự động (`C8` / Issue `#35`)

### 5.1 Đánh giá giới hạn gói hosting & Lựa chọn bộ lập lịch

| Phương án bộ lập lịch (`*/5 * * * *`)              |        Chi phí        | Đánh giá giới hạn thực tế                                                                                                                                                                                            | Quyết định  |
| :------------------------------------------------- | :-------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------: |
| **Vercel Cron (`vercel.json`)**                    | Cần Pro (`$20/tháng`) | Gói **Vercel Hobby (Free)** chỉ cho phép cron **1 lần/ngày** (jitter 15 phút); khai báo `*/5 * * * *` sẽ **lỗi build ngay khi deploy**.                                                                              |  **Loại**   |
| **GitHub Actions `schedule`**                      |   Vượt hạn mức Free   | Repo hiện ở chế độ **`PRIVATE`** (giới hạn `2.000 phút/tháng` miễn phí); chạy mỗi 5 phút tốn `8.640` lượt × ≥1 phút = **`8.640 phút/tháng`** (>4× hạn mức), chỉ chạy trên `main` và thường trễ 10–60 phút.           |  **Loại**   |
| **Supabase `pg_cron` + `pg_net` + Supabase Vault** |    **`$0/tháng`**     | Có sẵn trên Supabase Free (`pg_cron 1.6.4`, `pg_net 0.20.4`, `supabase_vault 0.3.2`), đúng `docs/dac-ta.md` mục 12 & `#35`, chỉ bắn HTTP khi thực sự có hàng đợi cần gửi, tự dọn `net._http_response` cũ hơn 7 ngày. | **ĐÃ CHỌN** |

> **Lưu ý chi phí & vận hành gói miễn phí:** Chi phí phát sinh `$0/tháng` (Supabase Free + Vercel Hobby + Resend Free). Lưu ý dự án Supabase Free sẽ tạm dừng nếu không có truy vấn trong 7 ngày liên tiếp (lúc đó `pg_cron` tạm dừng theo — đã ghi trong `W7`). Ngoài ra `/api/cron/nhac-lich` hỗ trợ cả `POST` và `GET` với `Bearer ${CRON_SECRET}`, sẵn sàng tương thích không cần sửa mã nếu sau này muốn kích hoạt thêm từ cron ngoài (`cron-job.org`) hoặc nâng cấp Vercel Pro.

### 5.2 Trạng thái các thành phần sau triển khai `#35`

| Thành phần                                                                 |        Trạng thái thực tế         | Chi tiết                                                                                                                                                                                                                                                                                                                                                                                                                      |
| :------------------------------------------------------------------------- | :-------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Migration `20261218171907_m3_c8_auto_reminder_dispatcher.sql`              | **Đã hoàn tất & xác minh local**  | Bật `pg_net`; thêm trạng thái `da_huy` và cột khóa `dang_xu_ly_den` trên `nhat_ky_thong_bao`; hàm `private.huy_nhac_lich_khong_con_hop_le()` tự hủy nhắc lịch cũ khi lượt đặt bị hủy/dời/quá giờ/khách tắt `dong_y_nhac_lich`; hàm `public.nhan_hang_doi_nhac_lich()` khóa lô nguyên tử bằng `FOR UPDATE SKIP LOCKED`; hàm `public.chay_tac_vu_nhac_lich_60_phut()` gọi `net.http_post` có điều kiện bằng secret trong Vault. |
| Job `pg_cron` `se100_nhac_lich_60_phut` (`*/5 * * * *`)                    | **Đang hoạt động (`active = t`)** | Gọi `SELECT public.chay_tac_vu_nhac_lich_60_phut();` — tự xếp hàng đợi, dọn nhắc lịch không còn hợp lệ và chỉ gọi HTTPS tới `/api/cron/nhac-lich` khi có bản ghi cần gửi.                                                                                                                                                                                                                                                     |
| Route Handler `app/api/cron/nhac-lich/route.ts` + `lib/email/cron-auth.ts` | **Đã hoàn tất (`POST` & `GET`)**  | Xác thực `Authorization: Bearer ${CRON_SECRET}` bằng `timingSafeEqual`; trả `401` khi chưa xác thực/sai secret, trả `403` cho vai trò không có quyền (`khach_hang`, `ke_toan`, `ve_sinh`, `quan_ly_vat_tu`), giữ nguyên quyền kích hoạt thủ công của `chu_trung_tam` và `le_tan`.                                                                                                                                             |
| Bộ xử lý hàng đợi `lib/email/mailer.ts`                                    |    **Đã hoàn tất & kiểm thử**     | Gọi `tao_hang_doi_nhac_lich_60_phut` → kiểm tra `RESEND_API_KEY` (không tiêu hao `so_lan_thu` nếu thiếu) → nhận lô qua `nhan_hang_doi_nhac_lich` → gửi Resend kèm `Idempotency-Key` → ghi nhận trung thực `da_gui` / `that_bai` và giải phóng khóa `dang_xu_ly_den = null`.                                                                                                                                                   |
| Biến môi trường `.env.example`                                             |          **Đã cập nhật**          | Đã khai báo `CRON_SECRET=` (không chứa giá trị thật, không có tiền tố `NEXT_PUBLIC_`).                                                                                                                                                                                                                                                                                                                                        |

### 5.3 Hướng dẫn cấu hình triển khai & Bằng chứng cần có để đóng Issue `#35`

1. **Đẩy migration tăng dần `#20` lên Supabase Cloud:** **Đã hoàn tất** (`20/20` migration đồng bộ, `pg_cron 1.6.4`, `pg_net 0.20.4`, `supabase_vault 0.3.2` bật, job `#4` `se100_nhac_lich_60_phut` chạy `succeeded`).
2. **Cấu hình Vercel (Server-only Environment Variables):** **Đã hoàn tất** (`CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` trên cả `production` và `preview`).
3. **Cấu hình Supabase Vault:** **Đã hoàn tất** (`se100_cron_dispatch_url` trỏ tới `https://se100-he-thong-quan-ly-san-the-thao.vercel.app/api/cron/nhac-lich` và `se100_cron_secret` khớp `CRON_SECRET`; đã xác minh `401` không xác thực và `200 OK` cho `POST` & `GET` trên Vercel Preview).
4. **Bằng chứng bắt buộc trước khi đóng Issue `#35`:**
   - Sau khi phát hành mã nguồn `C8` lên nhánh `main` (production) và nạp dữ liệu mẫu demo, tạo 1 lượt đặt `da_xac_nhan` trong cửa sổ ≤ 60 phút với khách có `dong_y_nhac_lich = true`, chờ tối đa 5 phút để `pg_cron` + `pg_net` tự gọi `/api/cron/nhac-lich` mà không bấm tay.
   - Xác nhận dòng tương ứng trong `public.nhat_ky_thong_bao` chuyển sang `trang_thai = 'da_gui'`, có `ma_phan_hoi` từ Resend, `thoi_diem_gui` hợp lệ và hộp thư nhận đúng 1 email nhắc lịch (không trùng).

---

## 6. Phân loại Lỗi & Tồn đọng (P0 / P1 / P2)

### P0 — Lỗi chặn phát hành (Bắt buộc xử lý trước khi đóng Milestone 4 / merge `main`)

1. **[P0] Thiếu 9 ca và 2 ca chưa trọn vẹn trong Playwright `e2e/` cho `T1–T16` (Issue `#48`):**
   - Thiếu: `T2`, `T5`, `T6`, `T8`, `T9`, `T10`, `T11`, `T13`, `T15`.
   - Một phần: `T4` (chưa thử gửi đặt ngoài giờ / giờ ngược), `T14` (chưa kiểm chứng lượt cũ giữ giá cũ và lượt mới dùng giá mới).
2. **[P0] Chưa hoàn tất cấu hình & kiểm chứng trên URL demo công khai (`W1`, `W7`, Issue `#48`):**
   - Chưa nạp dữ liệu mẫu demo lên Supabase Cloud (cần phê duyệt trước khi thao tác cloud).
   - Chưa chạy `PLAYWRIGHT_BASE_URL=<URL demo> npm run e2e:safe` và chưa đo `N8` trực tiếp trên URL demo.
3. **[P0] Các sản phẩm bàn giao Milestone 4 (`#49`–`#53`) còn mở:**
   - Báo cáo phân tích thiết kế (`#49`), hướng dẫn sử dụng theo 5 vai trò (`#50`), README cài đặt dưới 10 phút (`#51`), slide & kịch bản demo 20 phút (`#52`), tổng duyệt demo (`#53`).

### P1 — Lỗi/thiếu sót quan trọng (Nên sửa trước buổi demo)

1. **[P1] Kích hoạt và xác minh bộ phát nhắc lịch tự động `C8` trên môi trường triển khai (Issue `#35`):**
   - Mã nguồn (`pg_cron` + `pg_net` + Vault + `FOR UPDATE SKIP LOCKED` + `/api/cron/nhac-lich` `GET`/`POST` + `.env.example`) và kiểm thử tự động đã hoàn tất 100% ở local; chỉ còn đẩy migration `#20`, cấu hình `CRON_SECRET` trên Vercel + Supabase Vault và xác minh 1 lượt gửi thật tự động trên URL triển khai.
2. **[P1] Chưa có test E2E xác nhận đồng bộ giao dịch treo & chuyển trả quầy khi cổng lỗi (`T15` / Issue `#36`) và trả vợt hỏng đền bù (`T9` / Issue `#40`):**
   - Nghiệp vụ đã xác minh bằng `verify_m3_invariants.sql`, nhưng chưa có kiểm chứng UI đầu-cuối.
3. **[P1] Bản sửa lỗi trong đợt kiểm chứng hiện chưa được commit lên nhánh `dev`:**
   - 6 tệp đang sửa trong working tree (`thong-bao-noi-bo-bell.tsx`, `ve-sinh-panel.tsx`, `milestone-1.spec.ts`, `milestone-3.spec.ts`, `playwright.config.ts`, `package.json`) cần được review và commit vào `dev` (không merge thẳng `main`).

### P2 — Nợ kỹ thuật / Quan sát không chặn phát hành

1. **[P2] Cảnh báo `Date.now()` / `NEXT_REDIRECT` trong `next dev` với `cacheComponents: true`:**
   - Khi chạy Playwright trên `next dev`, server log ghi nhận cảnh báo `Next.js encountered the unstable value Date.now() while prerendering` tại `SiteHeader`, `QuanLyLayout`, `/ke-toan`, `/thanh-toan/gia-lap`, `/le-tan/dat-ho` và `Could not validate instant` do `redirect("/dang-nhap")`. Không làm hỏng `next build` (`43/43` route đạt) hay HTTP response, nhưng nên bổ sung `await connection()` trước các hàm đọc thời gian hiện tại trong Server Component động để log sạch hơn.
2. **[P2] Hàm `bao_cao_tong_hop` đếm tổng số sân hiện tại thay vì số sân hiệu lực tại kỳ báo cáo:**
   - Nếu thêm sân mới về sau, tỷ lệ lấp đầy của các tuần lịch sử trong quá khứ sẽ thay đổi theo mẫu số sân mới (nguyên nhân khiến `CL-E2E-*` làm đổi tỷ lệ tuần `16–22/11/2026`). Chấp nhận được trong phạm vi đồ án, nhưng cần giữ nguyên 20 sân mẫu khi đối chiếu `T16`.
3. **[P2] Hạn sử dụng hàng hóa (mục phụ tùy chọn trong Issue `#39`):**
   - Được đặc tả là P2 nhỏ ("nếu còn thời gian"); đang đóng băng tính năng nên giữ nguyên ngoài phạm vi phát hành và ghi rõ trong báo cáo cuối.

---

## 7. Danh sách Kiểm tra Cấu hình Cloud (Cloud Configuration Checklist)

> Thực hiện sau khi có phê duyệt vận hành cloud; tuyệt đối không commit khóa bí mật vào repo.

- [ ] **Supabase Cloud (`hxgziijehasqraxsvjww`):**
  - [x] Xác nhận `20/20` migration đã đồng bộ (`npx supabase migration list --remote`, bao gồm migration `#20` `20261218171907_m3_c8_auto_reminder_dispatcher.sql`).
  - [x] Xác nhận `pg_cron`, `pg_net`, `supabase_vault` đang bật; 3 job (`se100_het_han_giu_cho`, `se100_vang_mat_tu_dong`, `se100_nhac_lich_60_phut`) hoạt động; và đã lưu 2 secret `se100_cron_dispatch_url`, `se100_cron_secret` trong Supabase Vault.
  - [ ] Nạp dữ liệu mẫu demo sạch (`supabase/seed.sql`) trước ngày tổng duyệt (`#53`) và xác minh số liệu `T16` (`17.420.000đ`, `5%`).
  - [ ] Xác nhận các bảng `san`, `luot_dat`, `lich_giu_cho`, `su_co`, `thong_bao_noi_bo`, `nhiem_vu_ve_sinh` nằm trong publication `supabase_realtime`.
  - [ ] Kiểm tra dự án không bị tạm dừng (free-tier pause) trước ngày demo (`W7`).
- [ ] **Vercel (Production & Preview):**
  - [ ] `NEXT_PUBLIC_SUPABASE_URL` (URL Supabase Cloud).
  - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable/anon key Supabase Cloud).
  - [ ] `SUPABASE_SERVICE_ROLE_KEY` (chỉ ở phía máy chủ, không có tiền tố `NEXT_PUBLIC_`).
  - [ ] `PAYMENT_WEBHOOK_SECRET` (khóa ký HMAC-SHA256 webhook cổng giả; bắt buộc để tránh HTTP 500 ở `/api/thanh-toan/webhook`).
  - [x] `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` (URL HTTPS công khai).
  - [x] `CRON_SECRET` + đồng bộ `se100_cron_dispatch_url` và `se100_cron_secret` trong Supabase Vault (đã xác minh `401` & `200` trên Vercel Preview).
- [ ] **Resend / Email (`W3`, `C8`):**
  - [ ] Xác minh tên miền gửi email trên Resend (nếu muốn gửi tới email khách bất kỳ thay vì hộp thư sở hữu tài khoản `onboarding@resend.dev`).
  - [ ] (Tùy chọn) Cấu hình Custom SMTP trên Supabase Auth Dashboard cho email xác minh tài khoản & đặt lại mật khẩu.
- [ ] **Kiểm chứng sau triển khai:**
  - [ ] Chạy `PLAYWRIGHT_BASE_URL=https://<domain-demo> npm run e2e:safe` đạt 100%.
  - [ ] Kiểm tra tải `/lich-trong` thực tế trên URL demo đạt `N8` (≤ 2 giây).

---

## 8. Đối chiếu & Đề xuất Đóng các Issue Milestone 3 (`#34`–`#40`, `#44`–`#47`) và `#48`

| Issue |    Mã    | Ưu tiên | Bằng chứng triển khai & kiểm chứng hiện có                                                                                                                                                                          |                  Đề xuất                  | Lý do cụ thể                                                                                                                                                                                    |
| :---: | :------: | :-----: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#34` |   `C7`   |   P1    | Migration `20261214000100`, `app/le-tan/lich-lap-lai/*`, `verify_m3_invariants.sql` (chuỗi 8 tuần + báo tuần trùng), `e2e/milestone-3.spec.ts`                                                                      |              **Có thể đóng**              | Đáp ứng đủ tiêu chí nghiệm thu ở DB, UI và SQL invariant.                                                                                                                                       |
| `#35` |   `C8`   |   P1    | Migration `20261214000200` + `20261218171907` (`pg_cron`+`pg_net`+Vault+lease), `lib/email/{cron-auth,mailer}.ts`, `app/api/cron/nhac-lich/route.ts`, `verify_m3_invariants.sql`, `mailer.test.ts`, `route.test.ts` |      **Giữ mở (chờ xác minh Cloud)**      | Hoàn tất 100% mã nguồn và kiểm thử local (kể cả `pg_net` + Vault); chỉ đóng sau khi đẩy migration `#20`, cấu hình Vault/Vercel và xác minh 1 email nhắc lịch tự gửi trên môi trường triển khai. |
| `#36` |   `D6`   |   P1    | Migration `20261214000300`, `app/thanh-toan/gia-lap/*`, `app/le-tan/hoa-don/[maDat]/*`, `verify_m3_invariants.sql` (`T15`)                                                                                          |   **Có thể đóng (hoặc chờ E2E `T15`)**    | Logic DB/UI và `verify_m3_invariants.sql` đạt đầy đủ; nếu muốn đóng chặt theo `T15` thì bổ sung 1 test Playwright trong `#48`.                                                                  |
| `#37` |   `F6`   |   P1    | Migration `20261214000300`, `app/ke-toan/*`, `verify_m3_invariants.sql` (`42501` chặn lễ tân), `e2e/milestone-3.spec.ts:63`                                                                                         |              **Có thể đóng**              | Kế toán xem công nợ & lượt chưa thu đủ đạt cả SQL và E2E.                                                                                                                                       |
| `#38` |   `F2`   |   P1    | `domain/hoi-vien.{ts,test.ts}`, `20261214000300`, `app/(portal)/quan-ly/khuyen-mai/*`, `verify_m3_invariants.sql`, `e2e/milestone-3.spec.ts`                                                                        |              **Có thể đóng**              | Đủ hạng Đồng/Bạc/Vàng, tích điểm, duyệt/áp voucher & chặn hết hạn/dùng trùng.                                                                                                                   |
| `#39` |   `E4`   |   P1    | Migration `20261214000400`, `lib/vat-tu/actions.ts`, `app/vat-tu/*`, `verify_m3_invariants.sql`                                                                                                                     |              **Có thể đóng**              | Đủ cảnh báo dưới ngưỡng và lập yêu cầu bổ sung (mục hạn sử dụng là P2 tùy chọn, ghi nhận cắt khi đóng băng).                                                                                    |
| `#40` |   `E5`   |   P1    | `domain/den-bu-dung-cu.{ts,test.ts}`, `domain/kho.test.ts`, `20261214000400`, `app/vat-tu/*`, `verify_m3_invariants.sql` (`T9`)                                                                                     |    **Có thể đóng (hoặc chờ E2E `T9`)**    | Đề xuất mức đền, yêu cầu nhân viên xác nhận, tạo phiếu báo hỏng & chống phạt trùng đạt ở Vitest + SQL; E2E `T9` thuộc `#48`.                                                                    |
| `#44` |   `B4`   |   P1    | Migration `20261214000100`, `lib/dat-san/tinh-toan-lich.{ts,test.ts}`, `app/(portal)/quan-ly/san/*`, `verify_m3_invariants.sql` (đệm 15p `XUNG_DOT`)                                                                |              **Có thể đóng**              | Đạt đầy đủ ở lớp miền, SQL invariant và màn hình cấu hình sân.                                                                                                                                  |
| `#45` | `F4, F5` |   P1    | Migration `20261214000200`, `app/tai-khoan/*`, `app/lich-su-dat-san/*`, `app/(portal)/quan-ly/danh-gia/*`, `verify_m3_invariants.sql`, `e2e/milestone-3.spec.ts:50`                                                 |              **Có thể đóng**              | Đạt cả F4 (chỉ khách đã chơi mới đánh giá, quản lý trả lời) và F5 (tùy chọn nhắc lịch/quảng bá độc lập, yêu cầu xóa dữ liệu).                                                                   |
| `#46` |   `H2`   |   P2    | Migration `20261214000600`, `app/giai-dau/*`, `app/(portal)/quan-ly/giai-dau/*`, `verify_m3_invariants.sql`, `e2e/milestone-3.spec.ts`                                                                              |              **Có thể đóng**              | Đủ tạo giải, đăng ký, thu phí, chiếm sân qua `chiem_cho_san`.                                                                                                                                   |
| `#47` |   `I7`   |   P2    | Migration `20261214000600`, `app/ke-toan/*`, `verify_m3_invariants.sql`, `e2e/milestone-3.spec.ts:63`                                                                                                               |              **Có thể đóng**              | Hiển thị báo cáo khách quen/khách mới và hiệu quả voucher trên `/ke-toan`.                                                                                                                      |
| `#48` |  `4.1`   |   P0    | Đã phủ **16/16** ca `T1–T16` trong `e2e/` (`68/68` đạt qua 2 lượt sạch liên tiếp), có `docs/bao-cao-kiem-thu.md`; chỉ còn chạy `e2e:safe` trên URL demo                                                             | **Giữ mở (chờ URL demo — sẵn sàng ~85%)** | Đã hoàn tất 100% kiểm thử local; chỉ còn bước chạy `PLAYWRIGHT_BASE_URL=<URL demo> npm run e2e:safe` sau khi nạp dữ liệu mẫu demo.                                                              |

# Trạng thái triển khai Milestone 3 (Issues `#34`–`#47`)

Tài liệu này là báo cáo nghiệm thu và điểm kiểm soát (checkpoint) cho **Milestone 3** của đồ án **Hệ thống Quản lý Sân Thể thao (SE100.R11)**.

- **Nhánh tích hợp hiện tại:** `dev`
- **Trạng thái hiện tại:** Hoàn tất **100% mã nguồn P1 (`#34`–`#45`) và P2 (`#46`–`#47`)**, đã đẩy 6 migration Milestone 3 lên **Supabase Cloud (`hxgziijehasqraxsvjww`)** (đồng bộ `19/19` migration: `7` M1 + `6` M2 + `6` M3) và đẩy nhánh `dev` lên `origin/dev`.
- **Cổng chất lượng P1 (`#34`–`#45`):** **ĐẠT** trước khi mở rộng sang P2 (`#46`, `#47`).
- **Kiểm chứng đã chạy và ĐẠT sau chỉnh sửa cuối (bao gồm hoàn thiện bộ phát `C8` `#35`):**
  - `npx supabase db push --remote --yes` — Đạt (đã đồng bộ `20/20` migration lên Supabase Cloud `hxgziijehasqraxsvjww`, gồm migration `#20` `20261218171907_m3_c8_auto_reminder_dispatcher.sql`; `pg_cron 1.6.4`, `pg_net 0.20.4`, `supabase_vault 0.3.2` đang bật và job `#4` `se100_nhac_lich_60_phut` chạy `succeeded`).
  - `Vercel + Supabase Cloud Vault` — Đạt (đã cấu hình `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` trên Vercel `production` & `preview`, đồng bộ `se100_cron_dispatch_url` & `se100_cron_secret` vào Supabase Vault; xác minh trực tiếp trên Vercel Preview `/api/cron/nhac-lich`: không xác thực trả `401`, `POST` & `GET` kèm `se100_cron_secret` trả `200` `{"ok":true,"soHangDoiMoi":0,"soDaHuyCu":0,"soDaGui":0,"soThatBai":0,"soChoCauHinh":0}`).
  - `npm run db:reset` — Đạt (áp dụng sạch `20/20` migration + `supabase/seed.sql` trên Supabase local)
  - `npm run db:types` — Đạt (sinh lại `lib/supabase/database.types.ts` trực tiếp từ Postgres local)
  - `supabase/tests/verify_m1_invariants.sql` — Đạt (`PHAN 1 DAT`, `PHAN 2 DAT`, khớp 100% số liệu `T16`)
  - `supabase/tests/verify_m2_invariants.sql` — Đạt (`PHAN 1 DAT`, `PHAN 2 DAT`)
  - `supabase/tests/verify_m3_invariants.sql` — Đạt (`PHAN 1 DAT`: 17 bảng mới + RLS; `PHAN 2 DAT`: `#34`–`#47`, bao gồm khóa chống gửi trùng đồng thời, dời lịch, hủy lượt đặt và `dong_y_nhac_lich` độc lập cho `C8`)
  - `pg_cron` + `Supabase Vault` + `pg_net` (local) — Đạt (xác minh `public.chay_tac_vu_nhac_lich_60_phut()` gửi `POST /api/cron/nhac-lich` kèm `Authorization: Bearer <secret>` khi có hàng đợi cần gửi)
  - `npm run format:check` — Đạt
  - `npm run check` (`eslint` + `next typegen && tsc --noEmit` + `vitest`) — Đạt (`17` file test, `132` test case đạt)
  - `npm run build` — Đạt (`43/43` route biên dịch thành công với `cacheComponents: true`)
  - `npm run e2e` — Đạt (**68/68** lượt Playwright trên `desktop`, `mobile`, `desktop-local`, `mobile-local`, phủ đủ `16/16` ca `T1–T16`)
  - `Resend API & Idempotency` — Đạt (tạo khóa chỉ gửi `se100-app-sending`, xác minh chống gửi trùng cùng `Idempotency-Key` trả cùng email ID `01a2729c-7500-72aa-a3fc-35392761e483`, và gửi thành công `delivered` tới hộp thư thật `24521594@gm.uit.edu.vn`, email ID `01a2729d-51d3-7bf9-94ca-ed94a6ae7ba4`)
- **Thao tác cấu hình bên ngoài còn lại (môi trường production):**
  - Đã hoàn tất đẩy `20/20` migration lên Supabase Cloud, cấu hình `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` trên Vercel (`production` & `preview`) và đồng bộ `se100_cron_dispatch_url`, `se100_cron_secret` trong Supabase Vault.
  - Còn lại trước khi đóng `#35`: sau khi tích hợp lên nhánh production (`main`) và nạp dữ liệu mẫu demo, xác minh 1 lượt đặt `da_xac_nhan` trong cửa sổ ≤ 60 phút được `pg_cron` + `pg_net` tự động gửi email (`trang_thai = 'da_gui'`, có `ma_phan_hoi` từ Resend).
  - Tùy chọn: cấu hình Custom SMTP trên Supabase Auth Dashboard, và xác minh tên miền riêng trên Resend khi gửi tới email khách hàng bất kỳ.

---

## 1. Thứ tự migration Milestone 3 (không sửa migration M1/M2)

1. `supabase/migrations/20261214000100_m3_scheduling_buffers_recurring_maintenance.sql` — Bảng `chiem_cho_san` (`EXCLUDE USING gist`), `lich_lap_lai`, `lich_bao_tri`, chụp `dem_ve_sinh_phut_chup` trên `luot_dat`, cập nhật `dat_san`/`doi_lich_dat_san`, RPC `cap_nhat_dem_ve_sinh_san`, `tao_lich_lap_lai`, `huy_chuoi_lich_lap_lai`, `tao_lich_bao_tri`, `cap_nhat_trang_thai_lich_bao_tri`.
2. `supabase/migrations/20261214000200_m3_reminders_privacy_reviews.sql` — `khach_hang.dong_y_nhac_lich`, mở rộng `nhat_ky_thong_bao`, hàm & job `pg_cron` `se100_nhac_lich_60_phut` (`*/5 * * * *`), bảng `phan_hoi_danh_gia`, `yeu_cau_du_lieu_ca_nhan` và các RPC F4/F5.
3. `supabase/migrations/20261214000300_m3_payments_loyalty_vouchers_debt.sql` — `phien_cong_thanh_toan`, RPC `bat_tat_loi_cong_thanh_toan`, `chuyen_giu_cho_thanh_toan_quay`, `dong_bo_giao_dich_treo` (`D6/T15`), `bao_cao_cong_no_khach_co_dinh` (`F6`), `so_cai_diem` bất biến, `voucher`, `luot_dung_voucher`, `ap_dung_voucher_hoa_don`, `tich_diem_tu_luot_dat`, đảo điểm khi hoàn tiền (`F2`).
4. `supabase/migrations/20261214000400_m3_inventory_damage_notifications_cleaning.sql` — `yeu_cau_bo_sung_kho` (`E4`), `phieu_bao_hong_tai_san` & RPC `xu_ly_hu_hong_dung_cu` (`E5/T9`), `thong_bao_noi_bo` + `nhiem_vu_ve_sinh` bật `supabase_realtime` (`G5`).
5. `supabase/migrations/20261214000500_m3_reports_expenses.sql` — `chi_phi_van_hanh`, RPC `nhap_chi_phi_van_hanh`, `bao_cao_nang_cao` (`I4`–`I7` phần P1).
6. `supabase/migrations/20261214000600_m3_tournaments_and_p2_analytics.sql` — `giai_dau`, `dang_ky_giai_dau`, `giai_dau_lich` đồng bộ vào `chiem_cho_san` (`H2`), `bao_cao_khach_hang_khuyen_mai` (`I7` phần P2).
7. `supabase/migrations/20261218171907_m3_c8_auto_reminder_dispatcher.sql` — Bật `pg_net`, thêm trạng thái `da_huy` & cột khóa `dang_xu_ly_den` trên `nhat_ky_thong_bao`, tự động hủy nhắc lịch cũ khi lượt đặt bị hủy/dời/tắt nhận tin (`private.huy_nhac_lich_khong_con_hop_le`), RPC khóa lô `FOR UPDATE SKIP LOCKED` (`public.nhan_hang_doi_nhac_lich`), hàm `public.chay_tac_vu_nhac_lich_60_phut()` kết hợp `Supabase Vault` + `pg_net` cho job `pg_cron` `se100_nhac_lich_60_phut` (`*/5 * * * *`).

---

## 2. Báo cáo nghiệm thu từng Issue (`#34`–`#47`)

| Issue |    Mã    | Ưu tiên | Tên ngắn                             |           Trạng thái           | Tệp chính đã triển khai                                                                                                  | Kiểm chứng                                                                                             |
| :---: | :------: | :-----: | :----------------------------------- | :----------------------------: | :----------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| `#34` |   `C7`   |   P1    | Lịch lặp lại khách cố định           |              Đạt               | `20261214000100`, `lib/lich-lap-lai/actions.ts`, `app/le-tan/lich-lap-lai/*`                                             | `verify_m3_invariants.sql` (chuỗi 8 tuần + báo tuần trùng), `milestone-3.spec.ts`                      |
| `#35` |   `C8`   |   P1    | Nhắc lịch 60 phút qua email          | Đạt local (chờ xác minh cloud) | `20261214000200`, `20261218171907`, `lib/email/{cron-auth,mailer}.ts`, `app/api/cron/nhac-lich/route.ts`, `.env.example` | `verify_m3_invariants.sql`, `mailer.test.ts`, `route.test.ts`, xác minh `pg_cron`+Vault+`pg_net` local |
| `#36` |   `D6`   |   P1    | Đồng bộ giao dịch & cổng lỗi (`T15`) |              Đạt               | `20261214000300`, `app/thanh-toan/gia-lap/*`, `app/le-tan/hoa-don/[maDat]/*`                                             | `verify_m3_invariants.sql` (`T15` + đồng bộ idempotent)                                                |
| `#37` |   `F6`   |   P1    | Công nợ khách cố định                |              Đạt               | `20261214000300`, `app/ke-toan/{page,bao-cao-nang-cao-panel}.tsx`                                                        | `verify_m3_invariants.sql` (`42501` chặn lễ tân), `milestone-3.spec.ts`                                |
| `#38` |   `F2`   |   P1    | Hội viên, tích điểm, voucher         |              Đạt               | `domain/hoi-vien.{ts,test.ts}`, `20261214000300`, `app/(portal)/quan-ly/khuyen-mai/*`                                    | Vitest `hoi-vien.test.ts`, `verify_m3_invariants.sql` (chống dùng trùng)                               |
| `#39` |   `E4`   |   P1    | Cảnh báo tồn & bổ sung kho           |              Đạt               | `20261214000400`, `lib/vat-tu/actions.ts`, `app/vat-tu/*`                                                                | `verify_m3_invariants.sql` (không tự đổi `ton_kho`)                                                    |
| `#40` |   `E5`   |   P1    | Dụng cụ hư/mất & đền bù (`T9`)       |              Đạt               | `domain/den-bu-dung-cu.{ts,test.ts}`, `20261214000400`, `app/vat-tu/*`                                                   | Vitest `den-bu-dung-cu.test.ts`, `verify_m3_invariants.sql` (`T9` + chống phạt trùng)                  |
| `#41` |   `G5`   |   P1    | Thông báo Realtime & Vệ sinh         |              Đạt               | `20261214000400`, `components/thong-bao-noi-bo-bell.tsx`, `app/ve-sinh/*`                                                | `verify_m3_invariants.sql`, `milestone-3.spec.ts`                                                      |
| `#42` |   `G6`   |   P1    | Lịch bảo trì định kỳ                 |              Đạt               | `20261214000100`, `lib/bao-tri/actions.ts`, `app/(portal)/quan-ly/bao-tri/*`                                             | `verify_m3_invariants.sql` (chặn đặt trùng bảo trì), `milestone-3.spec.ts`                             |
| `#43` | `I4–I7`  |   P1    | Báo cáo nâng cao & chi phí           |              Đạt               | `domain/bao-cao.{ts,test.ts}`, `20261214000500`, `app/ke-toan/*`                                                         | Vitest `bao-cao.test.ts`, `verify_m3_invariants.sql`, `milestone-3.spec.ts`                            |
| `#44` |   `B4`   |   P1    | Đệm vệ sinh theo từng sân            |              Đạt               | `20261214000100`, `lib/dat-san/tinh-toan-lich.{ts,test.ts}`, `app/(portal)/quan-ly/san/*`                                | Vitest `tinh-toan-lich.test.ts`, `verify_m3_invariants.sql` (đệm 15p `XUNG_DOT`)                       |
| `#45` | `F4, F5` |   P1    | Đánh giá 1–5 sao & Quyền riêng tư    |              Đạt               | `20261214000200`, `app/tai-khoan/*`, `app/lich-su-dat-san/*`, `app/(portal)/quan-ly/danh-gia/*`                          | `verify_m3_invariants.sql`, `milestone-3.spec.ts`                                                      |
| `#46` |   `H2`   |   P2    | Giải đấu & chiếm sân                 |              Đạt               | `20261214000600`, `lib/giai-dau/actions.ts`, `app/giai-dau/*`, `app/(portal)/quan-ly/giai-dau/*`                         | `verify_m3_invariants.sql`, `milestone-3.spec.ts`                                                      |
| `#47` |   `I7`   |   P2    | Phân tích khách quen/mới & KM        |              Đạt               | `20261214000600`, `app/ke-toan/{page,bao-cao-nang-cao-panel}.tsx`                                                        | `verify_m3_invariants.sql`, `milestone-3.spec.ts`                                                      |

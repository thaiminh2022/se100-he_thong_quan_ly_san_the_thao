# Trạng thái triển khai Milestone 2 (Issues `#17`–`#33`)

Tài liệu này là báo cáo nghiệm thu và điểm kiểm soát (checkpoint) cho **Milestone 2** của đồ án **Hệ thống Quản lý Sân Thể thao (SE100.R11)**.

- **Nhánh tích hợp hiện tại:** `dev` (tích hợp từ `feat/milestone-2-integration`)
- **Trạng thái hiện tại:** Hoàn tất **100% mã nguồn, kiểm thử local và đẩy 6 migration Milestone 2 lên Supabase Cloud (`hxgziijehasqraxsvjww`)** cho các issue `#17`–`#33`.
- **Kiểm chứng đã chạy và ĐẠT sau chỉnh sửa cuối:**
  - `npx supabase db push --remote --yes` — Đạt (đẩy thành công 6 migration M2 lên Supabase Cloud `hxgziijehasqraxsvjww`, đồng bộ 13/13 migration)
  - `npm run db:reset` — Đạt (áp dụng sạch toàn bộ 7 migration M1 + 6 migration M2 + `supabase/seed.sql` trên Supabase local)
  - `npm run db:types` — Đạt (sinh lại `lib/supabase/database.types.ts` trực tiếp từ Postgres local)
  - `supabase/tests/verify_m1_invariants.sql` — Đạt (`PHAN 1 DAT`, `PHAN 2 DAT`, khớp 100% số liệu `T16`)
  - `supabase/tests/verify_m2_invariants.sql` — Đạt (`PHAN 1 DAT`, `PHAN 2 DAT`: `T2`, `T5`, `T6`, `T10`, `T11`, `T12`, `T13`, `T16`, `E1`–`E3`)
  - `npm run e2e` — Đạt (**28/28** test Playwright trên cả `desktop` và `mobile` Pixel 7 390px)
  - `npm run format:check` — Đạt
  - `npm run check` (`eslint` + `next typegen && tsc --noEmit` + `vitest`) — Đạt (`12` file test, `106` test case đạt)
  - `npm run build` — Đạt (`35/35` route biên dịch & prerender thành công với `cacheComponents: true`)
  - Quét `.next/static/` — Không rò rỉ `SUPABASE_SERVICE_ROLE_KEY`, `PAYMENT_WEBHOOK_SECRET`, `RESEND_API_KEY`.
- **Thao tác cấu hình bên ngoài còn lại (cần khóa bí mật trên Dashboard):**
  - Cấu hình `RESEND_API_KEY` / Custom SMTP trên Vercel & Supabase Auth Dashboard để gửi email tới hộp thư thật (`#31` `W3`).

---

## 1. Thứ tự migration Milestone 2 (không sửa migration Milestone 1)

1. `supabase/migrations/20261213000100_m2_shifts_and_refunds.sql` — Bảng `ca_lam`, bổ sung `ca_lam_id`, `tien_khach_dua`, `tien_tra_lai` trên `thanh_toan`, bảng `yeu_cau_hoan_tien`.
2. `supabase/migrations/20261213000200_m2_invoices_rentals_incidents.sql` — Cột vận hành trên `luot_dat`, bảng `chi_tiet_hoa_don`, `phieu_thue_dung_cu`, `su_co`, `xu_ly_luot_anh_huong`, `nhat_ky_thong_bao`.
3. `supabase/migrations/20261213000300_m2_rls_and_realtime.sql` — Bật RLS và chính sách `SELECT` tối thiểu trên 7 bảng mới; thêm `public.su_co` vào `supabase_realtime`.
4. `supabase/migrations/20261213000400_m2_booking_lifecycle_and_cron.sql` — Cập nhật `dat_san` (chặn ticket mở + F3 > 3 điểm phạt), RPC `doi_lich_dat_san`, `gia_han_luot_dat`, `huy_luot_dat`, `check_in_luot_dat`, `check_out_luot_dat`, hàm cron `xu_ly_het_han_giu_cho`, `xu_ly_vang_mat_tu_dong` và đăng ký `pg_cron`.
5. `supabase/migrations/20261213000500_m2_finance_and_inventory_rpcs.sql` — RPC `mo_ca_lam`, `chot_ca_lam`, `cap_nhat_xu_ly_chenh_lech_ca`, `thu_tien_tai_quay`, `ap_dung_giam_gia_hoa_don`, `tao_yeu_cau_hoan_tien`, `duyet_yeu_cau_hoan_tien`, `xac_nhan_da_hoan_tien`, `ban_hang_gan_luot_dat`, `cho_thue_dung_cu`, `nhan_tra_dung_cu`, `lap_phieu_kho`.
6. `supabase/migrations/20261213000600_m2_incidents_closure_and_reports.sql` — RPC `tao_ticket_su_co`, `cap_nhat_ticket_su_co`, `xu_ly_luot_bi_anh_huong`, `bao_cao_tong_hop`.

---

## 2. Báo cáo nghiệm thu từng Issue (`#17`–`#33`)

| Issue |      Mã      | Tên ngắn                                                  | Trạng thái mã nguồn                  | Tệp chính đã triển khai                                                                               | Kiểm chứng & Ghi chú                                              |
| :---: | :----------: | --------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `#17` |     `C4`     | Dời, đổi sân, gia hạn, hủy nguyên vẹn                     | Đã triển khai (chờ E2E trên DB)      | `20261213000400`, `lib/dat-san/actions.ts`, `app/dat-san/[maDat]/{page,booking-actions-panel}.tsx`    | Dời lịch nguyên vẹn 1 giao dịch `UPDATE`, giữ lịch cũ khi `23P01` |
| `#18` | `C5, C6, F3` | `pg_cron` hết hạn giữ chỗ, vắng mặt +1 điểm, khóa >3 điểm | Đã triển khai (chờ Docker DB local)  | `20261213000400`, `supabase/tests/verify_m2_invariants.sql`                                           | `FOR UPDATE SKIP LOCKED`, idempotent, khóa cọc >3 điểm            |
| `#19` |     `C6`     | Lễ tân: lịch hôm nay, check-in, check-out                 | Đã triển khai (chờ E2E trên DB)      | `lib/le-tan/actions.ts`, `app/le-tan/hom-nay/{page,daily-bookings-panel}.tsx`                         | Danh sách theo giờ, Check-in & Check-out chuyển hóa đơn           |
| `#20` |     `D2`     | Thu tại quầy (tiền mặt, POS, QR)                          | Đã triển khai (chờ E2E trên DB)      | `20261213000100`, `20261213000500`, `lib/hoa-don/actions.ts`, `app/le-tan/hoa-don/[maDat]/*`          | Cưỡng chế mở ca (`G1`), tiền thừa, mã tham chiếu bắt buộc         |
| `#21` |   `D3, D7`   | Hóa đơn gộp & phiếu thanh toán nội bộ                     | Đã triển khai (chờ E2E trên DB)      | `domain/hoa-don.ts`, `app/le-tan/hoa-don/[maDat]/{page,hoa-don-panel}.tsx`                            | Có `"Thanh toán thử nghiệm"`, ghi chú `D7`, tách cọc dụng cụ      |
| `#22` |   `G1, D5`   | Mở/chốt ca & đối soát chênh lệch                          | Đã triển khai + Vitest đạt           | `domain/ca-lam.{ts,test.ts}`, `lib/ca-lam/actions.ts`, `app/le-tan/ca-lam/*`                          | Bắt buộc lý do & người phụ trách khi lệch (`T11`)                 |
| `#23` |     `D4`     | Hoàn tiền có người duyệt & chứng từ                       | Đã triển khai (chờ E2E trên DB)      | `lib/hoan-tien/actions.ts`, `app/(portal)/quan-ly/hoan-tien/*`                                        | Chỉ `chu_trung_tam` duyệt & xác nhận chứng từ                     |
| `#24` |     `E1`     | Bán F&B và phụ kiện gắn hóa đơn                           | Đã triển khai (chờ E2E trên DB)      | `20261213000500`, `lib/hoa-don/actions.ts`, `app/le-tan/hoa-don/[maDat]/hoa-don-panel.tsx`            | Trừ tồn kho + phiếu xuất + chi tiết hóa đơn nguyên vẹn            |
| `#25` |     `E2`     | Cho thuê & nhận trả dụng cụ                               | Đã triển khai (chờ E2E trên DB)      | `20261213000500`, `lib/hoa-don/actions.ts`, `app/vat-tu/vat-tu-manager.tsx`                           | Cọc dụng cụ tách riêng, chặn trả trùng                            |
| `#26` |     `E3`     | Phiếu nhập, xuất, báo hỏng kho                            | Đã triển khai (chờ E2E trên DB)      | `domain/kho.ts`, `lib/vat-tu/actions.ts`, `app/vat-tu/{page,vat-tu-manager}.tsx`                      | Truy vết từng phiếu, chặn tồn âm ở miền & DB                      |
| `#27` |     `F1`     | Lịch sử đặt sân của khách hàng                            | Đã triển khai (chờ E2E trên DB)      | `app/lich-su-dat-san/page.tsx`, `components/site-header.tsx`                                          | Tách 2 badge trạng thái, bảo vệ bởi RLS + `khach_hang_id`         |
| `#28` |     `G2`     | Ticket sự cố & tự chuyển sân bảo trì                      | Đã triển khai + Vitest đạt           | `domain/su-co.{ts,test.ts}`, `lib/su-co/actions.ts`, `app/su-co/*`                                    | Không mở lại sân khi còn ticket mở (`T10`)                        |
| `#29` |     `G3`     | Sân đóng: liệt kê & xử lý lượt ảnh hưởng                  | Đã triển khai (chờ E2E trên DB)      | `20261213000600`, `lib/su-co/actions.ts`, `app/su-co/su-co-panel.tsx`                                 | Đổi sân/giờ, hủy hoàn 100%, cộng điểm bù + email                  |
| `#30` | `I1, I2, I3` | Báo cáo doanh thu, lấp đầy, đối soát ca                   | Đã triển khai + Vitest T16 đạt       | `domain/bao-cao.{ts,test.ts}`, `20261213000600`, `app/ke-toan/{page,bao-cao-panel}.tsx`               | Khớp số `T16` (`17.420.000`, `112h`, `5.00%` / `5.26%`)           |
| `#31` |     `W3`     | Email thật (xác minh, đặt lại MK, xác nhận, đóng sân)     | Đã triển khai (chờ SMTP/Resend thật) | `lib/email/mailer.{ts,test.ts}`, `app/(auth)/{quen-mat-khau,dat-lai-mat-khau}/*`, `webhook-processor` | Chống gửi trùng qua `ma_chong_trung`; cần `RESEND_API_KEY`        |
| `#32` |   `W6, N7`   | Trải nghiệm khách hàng trên di động (390px)               | Đã triển khai (chờ E2E mobile)       | `e2e/milestone-2.spec.ts`, `app/lich-su-dat-san/page.tsx`, `app/su-co/*`                              | Có test Playwright cho project `mobile` (`Pixel 7`)               |
| `#33` |     `A2`     | Cưỡng chế phân quyền đầy đủ 6 vai trò                     | Đã triển khai (chờ E2E trên DB)      | `20261213000300`, `20261213000600` (`42501`), `lib/auth/session.ts`, `e2e/milestone-2.spec.ts`        | Lễ tân bị chặn ở RLS, RPC `bao_cao_tong_hop`, và route `/ke-toan` |

---

## 3. Hướng dẫn chạy kiểm thử local & cấu hình Cloud/SMTP

### 3.1 Kiểm thử đầy đủ trên máy (khi đã bật Docker Desktop)

```bash
npm run db:start
npm run db:reset
npm run db:types
npx supabase db query --local --file supabase/tests/verify_m1_invariants.sql
npx supabase db query --local --file supabase/tests/verify_m2_invariants.sql
npm run e2e
```

### 3.2 Cấu hình SMTP / Email thật & Triển khai Cloud (chỉ làm khi trưởng nhóm phê duyệt)

1. **Biến môi trường trên Vercel (chỉ phía máy chủ, không thêm `NEXT_PUBLIC_` cho khóa bí mật):**
   - `RESEND_API_KEY`: API key từ Resend (hoặc nhà cung cấp tương thích).
   - `EMAIL_FROM`: địa chỉ người gửi đã xác minh domain (ví dụ `San The Thao SE100 <no-reply@tenmien.vn>`).
   - `NEXT_PUBLIC_SITE_URL`: URL HTTPS production (ví dụ `https://<du-an>.vercel.app`) để liên kết đặt lại mật khẩu trỏ đúng `/dat-lai-mat-khau`.
2. **Supabase Cloud → Authentication → SMTP Settings & URL Configuration:**
   - Bật Custom SMTP (ví dụ SMTP của Resend/Gmail App Password/SendGrid) để email xác minh đăng ký và đặt lại mật khẩu gửi tới hộp thư thật.
   - Thêm `https://<du-an>.vercel.app/dat-lai-mat-khau` vào danh sách **Redirect URLs**.
3. **Đẩy migration lên Cloud (chỉ sau khi PR đã merge vào `dev`):**
   - `npm run db:push` (từ nhánh `dev`, chỉ trưởng nhóm thực hiện).

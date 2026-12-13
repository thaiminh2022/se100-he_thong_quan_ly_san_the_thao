# Trạng thái triển khai Milestone 2 (Issues `#17`–`#33`)

Tài liệu này là điểm kiểm soát (checkpoint) liên tục cho **Milestone 2** của đồ án **Hệ thống Quản lý Sân Thể thao (SE100.R11)**, dùng để theo dõi tiến độ triển khai, thứ tự migration, hợp đồng dữ liệu và kết quả kiểm thử qua từng đợt (wave).

- **Nhánh tích hợp hiện tại:** `feat/milestone-2-integration` (tách từ `dev`)
- **Trạng thái hiện tại:** Hoàn tất **Wave 1 (CSDL, RPC, RLS, pg_cron, Lớp miền)** và **Wave 2 (Vận hành đặt sân, lễ tân, ca làm, thu tại quầy, hóa đơn gộp, hoàn tiền)**; sẵn sàng cho **Wave 3 (Kho UI, Lịch sử khách, Sự cố & Đóng sân UI, Báo cáo I1–I3, Email W3, Mobile, RBAC & E2E)**.

---

## 1. Thứ tự migration Milestone 2 (không sửa migration Milestone 1)

1. `supabase/migrations/20261213000100_m2_shifts_and_refunds.sql` — Bảng `ca_lam`, bổ sung `ca_lam_id`, `tien_khach_dua`, `tien_tra_lai` trên `thanh_toan`, bảng `yeu_cau_hoan_tien`.
2. `supabase/migrations/20261213000200_m2_invoices_rentals_incidents.sql` — Cột vận hành trên `luot_dat`, bảng `chi_tiet_hoa_don`, `phieu_thue_dung_cu`, `su_co`, `xu_ly_luot_anh_huong`, `nhat_ky_thong_bao`.
3. `supabase/migrations/20261213000300_m2_rls_and_realtime.sql` — Bật RLS và chính sách `SELECT` tối thiểu trên 7 bảng mới; thêm `public.su_co` vào `supabase_realtime`.
4. `supabase/migrations/20261213000400_m2_booking_lifecycle_and_cron.sql` — Cập nhật `dat_san` (chặn ticket mở + F3 > 3 điểm phạt), RPC `doi_lich_dat_san`, `gia_han_luot_dat`, `huy_luot_dat`, `check_in_luot_dat`, `check_out_luot_dat`, hàm cron `xu_ly_het_han_giu_cho`, `xu_ly_vang_mat_tu_dong` và đăng ký `pg_cron`.
5. `supabase/migrations/20261213000500_m2_finance_and_inventory_rpcs.sql` — RPC `mo_ca_lam`, `chot_ca_lam`, `cap_nhat_xu_ly_chenh_lech_ca`, `thu_tien_tai_quay`, `ap_dung_giam_gia_hoa_don`, `tao_yeu_cau_hoan_tien`, `duyet_yeu_cau_hoan_tien`, `xac_nhan_da_hoan_tien`, `ban_hang_gan_luot_dat`, `cho_thue_dung_cu`, `nhan_tra_dung_cu`, `lap_phieu_kho`.
6. `supabase/migrations/20261213000600_m2_incidents_closure_and_reports.sql` — RPC `tao_ticket_su_co`, `cap_nhat_ticket_su_co`, `xu_ly_luot_bi_anh_huong`, `bao_cao_tong_hop`.

---

## 2. Bảng theo dõi Issues `#17`–`#33`

| Issue |      Mã      | Tên ngắn                                                  | Trạng thái                         | Tệp đã triển khai (Wave 1)                                                                         | Kiểm thử & Ghi chú                                     |
| :---: | :----------: | --------------------------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `#17` |     `C4`     | Dời, đổi sân, gia hạn, hủy nguyên vẹn                     | Đã triển khai (chờ E2E)            | `20261213000400`, `lib/dat-san/actions.ts`, `app/dat-san/[maDat]/{page,booking-actions-panel}.tsx` | Cần kiểm chứng Playwright `T6`, `T13` trên DB local    |
| `#18` | `C5, C6, F3` | `pg_cron` hết hạn giữ chỗ, vắng mặt +1 điểm, khóa >3 điểm | Đã triển khai (chờ DB local)       | `20261213000400_m2_booking_lifecycle_and_cron.sql`, `verify_m2_invariants.sql`                     | Cần kiểm chứng trên Supabase local có Docker           |
| `#19` |     `C6`     | Lễ tân: lịch hôm nay, check-in, check-out                 | Đã triển khai (chờ E2E)            | `lib/le-tan/actions.ts`, `app/le-tan/hom-nay/{page,daily-bookings-panel}.tsx`                      | Check-out chuyển sang `/le-tan/hoa-don/[maDat]`        |
| `#20` |     `D2`     | Thu tại quầy (tiền mặt, POS, QR)                          | Đã triển khai (chờ E2E)            | `20261213000100`, `20261213000500`, `lib/hoa-don/actions.ts`, `app/le-tan/hoa-don/[maDat]/*`       | Cưỡng chế mở ca (`G1`), tiền thừa, mã tham chiếu       |
| `#21` |   `D3, D7`   | Hóa đơn gộp & phiếu thanh toán nội bộ                     | Đã triển khai (chờ E2E)            | `domain/hoa-don.ts`, `app/le-tan/hoa-don/[maDat]/{page,hoa-don-panel}.tsx`                         | Có nhãn `"Thanh toán thử nghiệm"` & ghi chú `D7`       |
| `#22` |   `G1, D5`   | Mở/chốt ca & đối soát chênh lệch                          | Đã triển khai (chờ E2E)            | `domain/ca-lam.ts`, `lib/ca-lam/actions.ts`, `app/le-tan/ca-lam/{page,ca-lam-panel}.tsx`           | Vitest `CaLam` đạt; bắt buộc lý do & người PT (`T11`)  |
| `#23` |     `D4`     | Hoàn tiền có người duyệt & chứng từ                       | Đã triển khai (chờ E2E)            | `lib/hoan-tien/actions.ts`, `app/(portal)/quan-ly/hoan-tien/{page,hoan-tien-panel}.tsx`            | Chỉ `chu_trung_tam` duyệt & xác nhận chứng từ          |
| `#24` |     `E1`     | Bán F&B và phụ kiện gắn hóa đơn                           | Đã triển khai (chờ E2E)            | `20261213000500`, `lib/hoa-don/actions.ts`, `app/le-tan/hoa-don/[maDat]/hoa-don-panel.tsx`         | Trừ kho & gắn hóa đơn nguyên vẹn                       |
| `#25` |     `E2`     | Cho thuê & nhận trả dụng cụ                               | Đã triển khai (chờ E2E)            | `20261213000500`, `lib/hoa-don/actions.ts`, `app/le-tan/hoa-don/[maDat]/hoa-don-panel.tsx`         | Cọc dụng cụ tách riêng, chặn trả trùng                 |
| `#26` |     `E3`     | Phiếu nhập, xuất, báo hỏng kho                            | Đang triển khai (DB/RPC xong)      | `20261213000500`, `domain/kho.ts`                                                                  | Cần nâng cấp `/vat-tu` từ chỉ đọc sang lập phiếu       |
| `#27` |     `F1`     | Lịch sử đặt sân của khách hàng                            | Chưa triển khai UI                 | `20261202000400` (RLS đã có)                                                                       | Cần trang `/lich-su-dat-san`                           |
| `#28` |     `G2`     | Ticket sự cố & tự chuyển sân bảo trì                      | Đang triển khai (Domain + DB xong) | `domain/su-co.ts`, `domain/su-co.test.ts`, `20261213000200`, `20261213000600`                      | Vitest `QuanLySuCoSan` đạt; cần UI `/su-co`            |
| `#29` |     `G3`     | Sân đóng: liệt kê & xử lý lượt ảnh hưởng                  | Đang triển khai (DB/RPC xong)      | `20261213000200`, `20261213000600`                                                                 | Cần UI xử lý lượt ảnh hưởng                            |
| `#30` | `I1, I2, I3` | Báo cáo doanh thu, lấp đầy, đối soát ca                   | Đang triển khai (Domain + DB xong) | `domain/bao-cao.ts`, `domain/bao-cao.test.ts`, `20261213000600`                                    | Vitest `BaoCao` khớp số T16; cần UI `/ke-toan`         |
| `#31` |     `W3`     | Email thật (xác minh, đặt lại MK, xác nhận, đóng sân)     | Đang triển khai (Bảng log xong)    | `20261213000200` (`nhat_ky_thong_bao`)                                                             | Cần `lib/email/mailer.ts`, đặt lại MK & hướng dẫn SMTP |
| `#32` |   `W6, N7`   | Trải nghiệm khách hàng trên di động (390px)               | Chưa kiểm chứng M2                 | `playwright.config.ts`                                                                             | Kiểm tra tất cả trang M2 trên project `mobile`         |
| `#33` |     `A2`     | Cưỡng chế phân quyền đầy đủ 6 vai trò                     | Đang triển khai (RLS + RPC xong)   | `20261213000300`, `20261213000600` (`42501`)                                                       | Cần audit menu, route mới & test Playwright `T12`      |

---

## 3. Quyết định kiến trúc & lưu ý môi trường

- **Tỷ lệ lấp đầy (`I2`, `T16`):** `bao_cao_tong_hop` và `domain/bao-cao.ts` trả về đồng thời cả hai mẫu số (`ty_le_lap_day_tat_ca_san` trên toàn bộ 20 sân = `5.00%`, và `ty_le_lap_day_san_hoat_dong` loại trừ sân bảo trì = `5.26%`) để khớp tuyệt đối với `docs/t16-du-lieu-mau.md`.
- **Docker / Supabase local:** Trong phiên chạy Wave 1, Docker daemon chưa khởi động (`//./pipe/dockerDesktopLinuxEngine` không tồn tại), nên chưa chạy được `npm run db:reset` và `verify_m2_invariants.sql` trực tiếp trên Postgres local; `lib/supabase/database.types.ts` đã được cập nhật đồng bộ thủ công theo 6 file migration và vượt qua `tsc --noEmit`.
- **Nhiệm vụ tiếp theo (Wave 3):** Nâng cấp `/vat-tu` (`#26`), trang `/lich-su-dat-san` (`#27`), `/su-co` (`#28`, `#29`), báo cáo `/ke-toan` (`#30`), email thật (`#31`), audit mobile & RBAC (`#32`, `#33`), `npm run build` và test E2E Playwright.

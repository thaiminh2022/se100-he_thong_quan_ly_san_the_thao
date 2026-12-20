# Bộ dữ liệu mẫu & Số liệu đối chiếu T16 (`supabase/seed.sql`)

Tài liệu này ghi nhận thông tin đăng nhập thử nghiệm và các con số tính tay chuẩn của bộ dữ liệu mẫu (`supabase/seed.sql`) để đối chiếu khi kiểm thử báo cáo doanh thu (`I1`), tỷ lệ lấp đầy (`I2`) và ca kiểm thử `T16` (`docs/dac-ta.md`).

---

## 1. Tài khoản thử nghiệm (`MatKhau123!`)

Mật khẩu chung cho toàn bộ tài khoản mẫu trong môi trường local/demo: **`MatKhau123!`**

### 1.1 Nhân viên (5 tài khoản — 5 vai trò)

| Mã NV    | Email                    | Tên đăng nhập | Họ tên           | Vai trò (`vai_tro`) | Trạng thái  |
| -------- | ------------------------ | ------------- | ---------------- | ------------------- | ----------- |
| `NV-001` | `chutrungtam@test.local` | `chutrungtam` | Nguyễn Minh Quản | `chu_trung_tam`     | `hoat_dong` |
| `NV-002` | `letan@test.local`       | `letan`       | Trần Thu Hà      | `le_tan`            | `hoat_dong` |
| `NV-003` | `ketoan@test.local`      | `ketoan`      | Lê Hoàng Nam     | `ke_toan`           | `hoat_dong` |
| `NV-004` | `vattu@test.local`       | `vattu`       | Phạm Quốc Bảo    | `quan_ly_vat_tu`    | `hoat_dong` |
| `NV-005` | `vesinh@test.local`      | `vesinh`      | Võ Thị Mai       | `nhan_vien_ve_sinh` | `hoat_dong` |

### 1.2 Khách hàng (30 tài khoản)

- Email: `khach01@test.local` … `khach30@test.local` (`KH-001` … `KH-030`), tất cả đều ở trạng thái `hoat_dong`.
- Riêng `KH-029` (`khach29@test.local`) có `diem_phat_no_show = 4` (vượt ngưỡng `3` điểm để kiểm thử quy tắc F3).

---

## 2. Quy mô danh mục mẫu

| Bảng                      | Số lượng | Chi tiết                                                                                                                                     |
| ------------------------- | -------: | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `public.san`              |       20 | 10 Cầu lông (`CL-01`..`CL-08` `trong`, `CL-09` `dang_dung`, `CL-10` `bao_tri`), 6 Pickleball (`PB-01`..`PB-06`), 4 Tennis (`TN-01`..`TN-04`) |
| `public.gio_mo_cua`       |        7 | Thứ `0..6`, mở `06:00` (`360`) – đóng `22:00` (`1320`) = **16 giờ/ngày/sân**                                                                 |
| `public.bang_gia`         |       18 | 3 môn × 3 loại ngày (`thuong`, `cuoi_tuan`, `le`) × 2 khung giờ: Thấp điểm `[06:00, 17:00)` & Cao điểm `[17:00, 22:00)`                      |
| `public.ngay_le`          |       20 | Các ngày lễ Việt Nam 2026–2027 (bao gồm `2026-09-02`)                                                                                        |
| `public.tham_so_he_thong` |       10 | 9 tham số mục 6.1 + `phien_ban_dieu_khoan = 'v1.0-2026-12-01'`                                                                               |
| `public.hang_hoa_dung_cu` |       12 | 6 hàng bán đứt (`HH-01`..`HH-06`) + 6 dụng cụ cho thuê (`DC-01`..`DC-06`)                                                                    |
| `public.luot_dat`         |      100 | Trải đủ 7 trạng thái: `60 hoan_thanh`, `10 da_huy`, `7 vang_mat`, `8 het_han`, `8 da_xac_nhan`, `2 dang_su_dung`, `5 cho_coc`                |
| `public.thanh_toan`       |      132 | 127 giao dịch `thu` (`thanh_cong`) + 5 giao dịch `hoan` (`thanh_cong`)                                                                       |

### Đơn giá tham chiếu (`VNĐ/giờ`)

| Môn                       | Ngày thường (TĐ / CĐ) | Cuối tuần (TĐ / CĐ) | Ngày lễ (TĐ / CĐ) |
| ------------------------- | --------------------: | ------------------: | ----------------: |
| Cầu lông (`cau_long`)     |      80.000 / 120.000 |   100.000 / 150.000 | 120.000 / 180.000 |
| Pickleball (`pickleball`) |     120.000 / 180.000 |   150.000 / 220.000 | 180.000 / 260.000 |
| Tennis (`tennis`)         |     200.000 / 300.000 |   250.000 / 360.000 | 300.000 / 420.000 |

_(TĐ = Thấp điểm `06:00–17:00`, CĐ = Cao điểm `17:00–22:00`.)_

### Lịch tương đối

Seed viết theo mốc `17/12/2026`. Khi nạp vào ngày sau mốc đó, mục 12 của `seed.sql` dời các lượt sắp tới (`LD-SEED-086..093`, `096..100`) theo số ngày chênh lệch, và đặt 2 lượt `dang_su_dung` (`094`, `095`) về đúng ngày nạp. Tuần chuẩn T16 (16–22/11/2026) không đổi.

### Dữ liệu Milestone 2/3 (mục 13 của `seed.sql`)

Tạo qua chính các RPC nghiệp vụ nên chiếm chỗ sân, tồn kho, thông báo nội bộ và sổ cái điểm tự nhất quán. Ngày tính theo ngày nạp (`N`).

| Nghiệp vụ            | Dữ liệu mẫu                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Voucher (F2)         | `CHAOMUNG10` (10%, đã duyệt), `HOIVIENBAC30K` (30.000đ, hạng Bạc, đã duyệt), `CUOITUAN15` (lễ tân tạo, **chờ Chủ duyệt**) |
| Ca làm (G1/D5)       | 1 ca lễ tân đã chốt, thiếu 20.000đ tiền mặt (có lý do và người phụ trách)                                                 |
| Hóa đơn (E1/E2/D3)   | `LD-SEED-094`: bán F&B, thuê và trả vợt, áp voucher `CHAOMUNG10`; `LD-SEED-095`: thuê dụng cụ bị hư, đền 50.000đ          |
| Hoàn tiền (D4)       | 1 yêu cầu 50.000đ trên `LD-SEED-087`, **chờ Chủ duyệt**                                                                   |
| Lịch lặp lại (C7)    | `KH-010` chơi `PB-03` 18:00–19:30 hằng tuần, 8 tuần từ `N+3`                                                              |
| Sự cố (G2)           | `CL-10` nghiêm trọng (chặn đặt sân), `PB-04` lưới chùng (đã khắc phục, chi phí 150.000đ)                                  |
| Vệ sinh (B4/G4/G5)   | Đệm vệ sinh 10 phút cho sân tennis; 3 nhiệm vụ, 1 đã hoàn thành                                                           |
| Bảo trì (G6)         | `TN-04` 06:00–07:30 lặp 4 tuần từ `N+5`; `CL-10` thay thảm `N+1` 08:00–12:00                                              |
| Kho (E3/E4)          | 1 phiếu nhập 48 nước suối; 2 yêu cầu bổ sung (`HH-03`, `HH-04`) chờ duyệt                                                 |
| Giải đấu (H2)        | Pickleball `N+10..N+11`, 6 đội đăng ký (3 đã đóng lệ phí), 2 trận trên `PB-05`/`PB-06`; giải Tennis `N+20` chưa có đội    |
| Chi phí (I6)         | Điện 3.500.000đ, bảo trì 1.200.000đ, khác 400.000đ trong tuần 16–22/11; 150.000đ căng lưới `PB-04`                        |
| Tích điểm (F2)       | 60 lượt `hoan_thanh` đều được tích điểm (sổ cái `so_cai_diem`)                                                            |
| Đánh giá (F4)        | 8 đánh giá từ 8 khách, Chủ đã phản hồi 3                                                                                  |
| Dữ liệu cá nhân (F5) | `KH-030` gửi yêu cầu xóa dữ liệu, đang chờ xử lý                                                                          |

`luot_dat` sau seed có thêm các lượt do lịch lặp lại sinh ra (mã khác `LD-SEED-*`). Script `verify_m1_invariants.sql` chỉ đếm bộ gốc `LD-SEED-*`/`GD-SEED-*`.

---

## 3. Số liệu đối chiếu T16 (tính tay chuẩn)

### 3.1 Kỳ chuẩn Tuần `16/11/2026 – 22/11/2026` (lượt `hoan_thanh`)

- **Số lượt hoàn thành:** `54` lượt (`36` lượt ngày thường `16–20/11`, `18` lượt cuối tuần `21–22/11`).
- **Tổng giờ mở cửa toàn trung tâm:** `20 sân × 16 giờ/ngày × 7 ngày = 2.240,0 giờ`.
- **Tổng giờ đã bán (`hoan_thanh`):** `6.720 phút = 112,0 giờ`.
  - Giờ thấp điểm (`06:00–17:00`): `58,0 giờ` → Doanh thu thấp điểm = **`7.160.000 VNĐ`**
  - Giờ cao điểm (`17:00–22:00`): `54,0 giờ` → Doanh thu cao điểm = **`10.260.000 VNĐ`**
- **Tỷ lệ lấp đầy (`I2`):** `112,0 / 2.240,0 = 5,00%` _(nếu tính trên 19 sân không bảo trì `2.128,0 giờ` thì `112,0 / 2.128,0 = 5,26%`)_.
- **Tổng doanh thu tiền sân (`I1`):** **`17.420.000 VNĐ`**.

#### Phân rã theo môn thể thao (Tuần `16/11/2026 – 22/11/2026`)

| Môn                       | Số lượt | Giờ đã bán (giờ) | Doanh thu (VNĐ) |
| ------------------------- | ------: | ---------------: | --------------: |
| Cầu lông (`cau_long`)     |      26 |             54,0 |       5.680.000 |
| Pickleball (`pickleball`) |      18 |             38,0 |       6.300.000 |
| Tennis (`tennis`)         |      10 |             20,0 |       5.440.000 |
| **Tổng cộng**             |  **54** |        **112,0** |  **17.420.000** |

#### Phân rã theo loại ngày (Tuần `16/11/2026 – 22/11/2026`)

| Loại ngày               | Số lượt | Giờ đã bán (giờ) | Doanh thu (VNĐ) |
| ----------------------- | ------: | ---------------: | --------------: |
| Ngày thường (`thuong`)  |      36 |             72,0 |      10.260.000 |
| Cuối tuần (`cuoi_tuan`) |      18 |             40,0 |       7.160.000 |
| **Tổng cộng**           |  **54** |        **112,0** |  **17.420.000** |

---

### 3.2 Ngày lễ chuẩn `02/09/2026` (Quốc khánh — lượt `hoan_thanh`)

- **Số lượt hoàn thành:** `6` lượt (`2` Cầu lông, `2` Pickleball, `2` Tennis; mỗi môn 1 lượt thấp điểm `2h` + 1 lượt cao điểm `2h`).
- **Tổng giờ mở cửa:** `20 sân × 16 giờ = 320,0 giờ`.
- **Tổng giờ đã bán:** `720 phút = 12,0 giờ` (`6,0 giờ` thấp điểm + `6,0 giờ` cao điểm).
- **Tỷ lệ lấp đầy:** `12,0 / 320,0 = 3,75%`.
- **Tổng doanh thu ngày lễ:** **`2.920.000 VNĐ`** (`1.200.000 VNĐ` thấp điểm + `1.720.000 VNĐ` cao điểm).

| Môn                       | Số lượt | Giờ đã bán (giờ) | Thấp điểm (VNĐ) | Cao điểm (VNĐ) |    Tổng (VNĐ) |
| ------------------------- | ------: | ---------------: | --------------: | -------------: | ------------: |
| Cầu lông (`cau_long`)     |       2 |              4,0 |         240.000 |        360.000 |       600.000 |
| Pickleball (`pickleball`) |       2 |              4,0 |         360.000 |        520.000 |       880.000 |
| Tennis (`tennis`)         |       2 |              4,0 |         600.000 |        840.000 |     1.440.000 |
| **Tổng cộng**             |   **6** |         **12,0** |   **1.200.000** |  **1.720.000** | **2.920.000** |

---

### 3.3 Tổng hợp toàn bộ 60 lượt `hoan_thanh`

- **Tổng số lượt `hoan_thanh`:** `60` lượt (`54` tuần mẫu + `6` ngày lễ)
- **Tổng giờ đã bán:** `7.440 phút = 124,0 giờ` (`64,0 giờ` thấp điểm + `60,0 giờ` cao điểm)
- **Tổng doanh thu tiền sân `hoan_thanh`:** **`20.340.000 VNĐ`** (`8.360.000 VNĐ` thấp điểm + `11.980.000 VNĐ` cao điểm)
  - Cầu lông: `6.280.000 VNĐ` (`58,0 giờ`)
  - Pickleball: `7.180.000 VNĐ` (`42,0 giờ`)
  - Tennis: `6.880.000 VNĐ` (`24,0 giờ`)

---

### 3.4 Tổng hợp 100 lượt đặt & 132 giao dịch thanh toán (`public.thanh_toan`)

#### Phân bố trạng thái lượt đặt (`100` lượt)

| `trang_thai`   | Số lượt | Ghi chú                                                                                              |
| -------------- | ------: | ---------------------------------------------------------------------------------------------------- |
| `hoan_thanh`   |      60 | Đã thu đủ (`da_thu_du`: 60)                                                                          |
| `da_huy`       |      10 | 5 hủy sớm hoàn cọc (`da_hoan`: 5), 5 hủy muộn giữ cọc (`thu_mot_phan`: 5)                            |
| `vang_mat`     |       7 | Giữ cọc phạt (`thu_mot_phan`: 7)                                                                     |
| `het_han`      |       8 | Chưa thu (`chua_thu`: 8)                                                                             |
| `da_xac_nhan`  |       8 | 4 đã thu đủ (`da_thu_du`), 4 mới cọc (`thu_mot_phan`)                                                |
| `dang_su_dung` |       2 | Đã thu cọc (`thu_mot_phan`: 2)                                                                       |
| `cho_coc`      |       5 | Chưa thu (`chua_thu`: 5); giữ chỗ 10 phút kể từ lúc nạp, quá hạn thì `pg_cron` chuyển sang `het_han` |
| **Tổng**       | **100** | `da_thu_du`: 64, `thu_mot_phan`: 18, `chua_thu`: 13, `da_hoan`: 5                                    |

#### Tổng thu – hoàn – thực thu ròng (`public.thanh_toan`)

| Chỉ tiêu                                          | Số giao dịch |  Số tiền (VNĐ) |
| ------------------------------------------------- | -----------: | -------------: |
| Tổng thu thành công (`loai = 'thu'`)              |          127 | **22.926.000** |
| — Qua cổng online giả lập (`cong_online_gia_lap`) |            — |     12.832.000 |
| — Tiền mặt (`tien_mat`)                           |            — |      4.284.000 |
| — QR tĩnh giả lập (`qr_tinh_gia_lap`)             |            — |      3.262.000 |
| — POS giả lập (`pos_gia_lap`)                     |            — |      2.548.000 |
| Tổng hoàn thành công (`loai = 'hoan'`)            |            5 |    **120.000** |
| **Thực thu ròng (`thu - hoan`)**                  |      **132** | **22.806.000** |

---

## 4. Câu lệnh SQL đối chiếu nhanh

```sql
-- 1. Kiểm tra tuần mẫu T16 (16/11/2026 - 22/11/2026)
SELECT
  s.loai_mon,
  COUNT(*) AS so_luot,
  ROUND(SUM(EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0), 2) AS gio_ban,
  SUM(ld.tien_san) AS doanh_thu_vnd
FROM public.luot_dat ld
JOIN public.san s ON s.id = ld.san_id
WHERE ld.trang_thai = 'hoan_thanh'
  AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN '2026-11-16' AND '2026-11-22'
GROUP BY s.loai_mon
ORDER BY s.loai_mon;

-- 2. Kiểm tra ngày lễ 02/09/2026
SELECT
  s.loai_mon,
  COUNT(*) AS so_luot,
  ROUND(SUM(EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0), 2) AS gio_ban,
  SUM(ld.tien_san) AS doanh_thu_vnd
FROM public.luot_dat ld
JOIN public.san s ON s.id = ld.san_id
WHERE ld.trang_thai = 'hoan_thanh'
  AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = '2026-09-02'
GROUP BY s.loai_mon
ORDER BY s.loai_mon;

-- 3. Kiểm tra tổng thu, tổng hoàn và thực thu ròng
SELECT
  SUM(so_tien) FILTER (WHERE loai = 'thu' AND trang_thai = 'thanh_cong') AS tong_thu,
  SUM(so_tien) FILTER (WHERE loai = 'hoan' AND trang_thai = 'thanh_cong') AS tong_hoan,
  SUM(so_tien) FILTER (WHERE loai = 'thu' AND trang_thai = 'thanh_cong')
    - COALESCE(SUM(so_tien) FILTER (WHERE loai = 'hoan' AND trang_thai = 'thanh_cong'), 0) AS thuc_thu_rong
FROM public.thanh_toan;
```

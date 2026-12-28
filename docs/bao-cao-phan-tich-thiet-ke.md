# Báo cáo Phân tích & Thiết kế – Hệ thống Quản lý Sân Thể thao (Issue `#49`, mục 4.2)

Đồ án SE100.R11 – Phương pháp phát triển phần mềm hướng đối tượng, Nhóm 8.

Tài liệu gồm: tác nhân và use case, kiến trúc, biểu đồ lớp miền (khớp `domain/`), biểu đồ trạng thái,
biểu đồ trình tự cho luồng đặt sân và thanh toán, sơ đồ dữ liệu (khớp `supabase/migrations/`).
Yêu cầu được dẫn theo mã trong [`docs/dac-ta.md`](dac-ta.md) (A1, C4, D3…). Mọi biểu đồ viết bằng
Mermaid, GitHub hiển thị trực tiếp; muốn xuất ảnh cho báo cáo Word thì dán khối mã vào
<https://mermaid.live> và tải PNG/SVG.

## Tiêu chí nghiệm thu của issue và cách đối chiếu

| Tiêu chí (`#49`)                                 | Mục | Cách kiểm chứng                                                                                                                             |
| ------------------------------------------------ | --- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Biểu đồ lớp khớp `domain/`                       | §3  | Mỗi lớp/kiểu trong biểu đồ là một `export` trong `domain/*.ts` (bảng §3.3 ghi file nguồn); thuộc tính riêng `#x` ghi `-x`                   |
| Biểu đồ trình tự cho luồng đặt sân và thanh toán | §5  | Tên server action / RPC trong biểu đồ trùng tên hàm trong `lib/` và `supabase/migrations/`                                                  |
| Sơ đồ dữ liệu khớp migration                     | §6  | Quan hệ sinh tự động từ khóa ngoại trong `lib/supabase/database.types.ts` (do `npm run db:types` sinh từ 29 migration); cách tái tạo ở §6.6 |

---

## 1. Tác nhân và use case

### 1.1 Tác nhân

Theo đặc tả mục 4: 7 loại người dùng (5 vai trò nhân viên + khách có tài khoản + khách vãng lai) và
3 tác nhân hệ thống.

| Tác nhân                  | Mã vai trò trong CSDL (`vai_tro_nhan_vien`)   | Trang chính                                                         |
| ------------------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| Chủ trung tâm             | `chu_trung_tam`                               | `/quan-ly`, `/quan-ly/*`, `/ke-toan` + toàn bộ quyền lễ tân         |
| Lễ tân                    | `le_tan`                                      | `/le-tan/*`, `/su-co`, `/lich-trong`                                |
| Kế toán                   | `ke_toan`                                     | `/ke-toan`, `/le-tan/ca-lam` (đối soát), `/quan-ly/hoan-tien` (xem) |
| Quản lý vật tư / Canteen  | `quan_ly_vat_tu`                              | `/vat-tu`, `/vat-tu/quay`, `/su-co`                                 |
| Nhân viên vệ sinh         | `nhan_vien_ve_sinh`                           | `/ve-sinh`, `/su-co`                                                |
| Khách có tài khoản        | bảng `khach_hang` (gắn `auth.users`)          | `/dat-san`, `/lich-su-dat-san`, `/tai-khoan`, `/su-co`              |
| Khách vãng lai            | không đăng nhập                               | `/`, `/san`, `/bang-gia`, `/lich-trong`, `/giai-dau`                |
| Cổng thanh toán (giả lập) | gọi webhook có chữ ký HMAC                    | `/api/thanh-toan/webhook`, `/thanh-toan/gia-lap`                    |
| Dịch vụ thông báo         | email qua Resend, nhật ký `nhat_ky_thong_bao` | —                                                                   |
| Bộ hẹn giờ                | `pg_cron` trong Postgres                      | `/api/cron/*`                                                       |

Menu theo vai trò được định nghĩa tại `lib/auth/session.ts` (`MENU_THEO_VAI_TRO`); quyền được cưỡng chế
lần nữa ở máy chủ bằng RLS và kiểm tra vai trò trong từng RPC (mã lỗi `KHONG_CO_QUYEN`).

### 1.2 Biểu đồ use case – Khách hàng

```mermaid
flowchart LR
  KVL["👤 Khách vãng lai"]
  KH["👤 Khách có tài khoản"]
  CTT["⚙ Cổng thanh toán"]

  subgraph HT["Hệ thống quản lý sân"]
    UC1(["Xem sân, bảng giá, lịch trống (C1)"])
    UC2(["Đăng ký / đăng nhập (A1)"])
    UC3(["Đặt sân online (C2)"])
    UC4(["Thanh toán cọc online (D1)"])
    UC5(["Dời lịch / hủy lịch (C4)"])
    UC6(["Xem lịch sử đặt sân (F1)"])
    UC7(["Xem hội viên, điểm, voucher (F2)"])
    UC8(["Đánh giá sau khi chơi + đính kèm ảnh (F4)"])
    UC9(["Báo sự cố sân / báo hỏng dụng cụ + đính kèm ảnh (G2, E5)"])
    UC10(["Xem giải đấu & liên hệ đăng ký (H1)"])
    UC11(["Yêu cầu xuất / xóa dữ liệu cá nhân (6.6)"])
  end

  KVL --- UC1
  KVL --- UC2
  KVL --- UC3
  KVL --- UC10
  KH --- UC1
  KH --- UC3
  KH --- UC5
  KH --- UC6
  KH --- UC7
  KH --- UC8
  KH --- UC9
  KH --- UC10
  KH --- UC11
  UC3 -. "&lt;&lt;include&gt;&gt;" .-> UC4
  UC4 --- CTT
```

Khách vãng lai có thể xem lịch trống và **đặt nhanh online không cần tài khoản** (thanh toán trước 100%, tra cứu qua `access_token` và gợi ý tạo tài khoản sau thanh toán để gắn đơn vào lịch sử); khách có tài khoản được đặt cọc 30%, tích điểm, đặt nhiều khung giờ/nhiều sân trong một đơn nhóm nguyên tử và chủ động dời/hủy. Lễ tân cũng có thể đặt hộ tại quầy (use case `Đặt sân tại quầy` ở §1.3).

### 1.3 Biểu đồ use case – Nhân viên

```mermaid
flowchart LR
  LT["👤 Lễ tân"]
  CHU["👤 Chủ trung tâm"]
  KT["👤 Kế toán"]
  VT["👤 Quản lý vật tư"]
  VS["👤 Nhân viên vệ sinh"]
  HG["⏱ Bộ hẹn giờ"]

  subgraph HT["Hệ thống quản lý sân"]
    direction TB
    L1(["Đặt sân tại quầy / đặt hộ (C2)"])
    L2(["Lịch lặp lại hằng tuần (C7)"])
    L3(["Check-in / check-out (C5)"])
    L4(["Thu tiền tại quầy, hóa đơn gộp (D2, D3)"])
    L5(["Mở ca / chốt ca (D5)"])
    L6(["Tạo yêu cầu hoàn tiền (D4)"])
    C1(["Quản lý sân, giờ mở cửa (B1, B3)"])
    C2(["Đặt bảng giá (B2)"])
    C3(["Duyệt hoàn tiền (D4)"])
    C4(["Duyệt voucher, khuyến mãi (F2)"])
    C5(["Cấp quyền nhân viên (A2)"])
    C6(["Xác nhận sự cố, đóng sân (G2, G3)"])
    K1(["Đối soát ca (D5)"])
    K2(["Công nợ khách cố định, chi phí (I3)"])
    K3(["Xem báo cáo tài chính (I1, I2)"])
    V1(["Nhập / xuất kho (E3)"])
    V2(["Cho thuê / nhận trả dụng cụ (E2)"])
    V3(["Bán F&B (E1)"])
    S1(["Xem lịch vệ sinh, nhận chỉ thị (G6)"])
    S2(["Báo sự cố (G2)"])
    H1(["Hết hạn giữ chỗ 10 phút (C3)"])
    H2(["Đánh dấu vắng mặt (C6)"])
    H3(["Gửi nhắc lịch 60 phút (C8)"])
  end

  LT --- L1 & L2 & L3 & L4 & L5 & L6 & S2
  CHU --- C1 & C2 & C3 & C4 & C5 & C6 & K3
  CHU -. "kế thừa quyền lễ tân" .- LT
  KT --- K1 & K2 & K3
  VT --- V1 & V2 & V3 & S2
  VS --- S1 & S2
  HG --- H1 & H2 & H3
```

Các quyền bị cấm theo đặc tả mục 4 (lễ tân sửa bảng giá hoặc tự duyệt hoàn tiền, kế toán tạo/hủy lịch,
vật tư xem doanh thu, vệ sinh xem dữ liệu khách hoặc tiền) được kiểm thử ở `e2e/milestone-1.spec.ts`
và `e2e/acceptance-t1-t16.spec.ts` (ca phân quyền T14).

---

## 2. Kiến trúc tổng thể

```mermaid
flowchart TB
  subgraph Client["Trình duyệt"]
    UI["app/ – React Server/Client Components\n(không chứa quy tắc nghiệp vụ)"]
  end
  subgraph Server["Next.js 16 (Vercel)"]
    SA["lib/*/actions.ts – Server Actions\n(kiểm tra phiên, vai trò, dữ liệu vào)"]
    API["app/api – webhook thanh toán (HMAC), cron nhắc lịch (Bearer)"]
    DOM["domain/ – Lớp miền TypeScript thuần\n(BangGia, HoaDon, ChinhSachHuy, CaLam…)"]
  end
  subgraph DB["Supabase (Postgres)"]
    RPC["Hàm RPC plpgsql\n(dat_san, xac_nhan_thanh_toan_webhook, chot_ca_lam…)"]
    RLS["RLS + EXCLUDE USING gist + bảng chỉ thêm"]
    CRON["pg_cron + pg_net"]
  end

  UI -->|gọi| SA
  UI -->|xem trước giá, hóa đơn| DOM
  SA -->|dùng| DOM
  SA -->|supabase.rpc| RPC
  API -->|service_role, chỉ phía máy chủ| RPC
  RPC --> RLS
  CRON -->|xu_ly_het_han_giu_cho, xu_ly_vang_mat_tu_dong| RPC
  CRON -->|HTTP| API
```

**Phân trách nhiệm.**

- `domain/` là mô hình nghiệp vụ hướng đối tượng và là nơi quy tắc được viết + kiểm thử đơn vị trước
  (`npm test`, 135 ca Vitest). Lớp miền không import React, Next.js hay Supabase.
- Mọi thao tác ghi đi qua một hàm RPC Postgres chạy trong **một giao dịch**, khóa hàng bằng
  `SELECT … FOR UPDATE`. RPC cưỡng chế lại cùng quy tắc với lớp miền (giá, cọc, máy trạng thái,
  hoàn không vượt đã thu) vì client có thể gọi RPC trực tiếp; lớp miền ở phía Next.js dùng để xem trước
  và kiểm tra sớm. Đây là thiết kế có chủ đích theo `AGENTS.md` ("ràng buộc cứng là lưới an toàn").
- Ràng buộc cứng ở CSDL: `luot_dat_khong_chong_lich` và `chiem_cho_san_khong_chong`
  (`EXCLUDE USING gist` chống trùng lịch kể cả đệm vệ sinh), `bang_gia_khong_chong`,
  `gio_mo_cua_khong_chong`, `UNIQUE (ma_giao_dich)` trên `thanh_toan`, trigger chặn `UPDATE/DELETE`
  trên `thanh_toan` và `nhat_ky_thao_tac`.

---

## 3. Biểu đồ lớp miền (khớp `domain/`)

### 3.1 Lớp đặt sân, giá và hủy

```mermaid
classDiagram
  direction LR

  class LuotDat {
    -trangThai: TrangThaiLuotDat
    +LuotDat(trangThai = "cho_coc")
    +trangThai: TrangThaiLuotDat «get»
    +chuyenTrangThai(den: TrangThaiLuotDat) void
  }
  class TrangThaiLuotDat {
    <<enumeration>>
    cho_coc
    da_xac_nhan
    dang_su_dung
    hoan_thanh
    da_huy
    het_han
    vang_mat
  }

  class BangGia {
    +cacDong: DongGia[]
    -ngayLe: Set~string~
    -buocPhut: number
    +BangGia(cacDong: DongGia[], tuyChon: TuyChonBangGia)
    +loaiNgay(thoiDiem: Date) LoaiNgay
    +tinhGia(batDau: Date, ketThuc: Date) number
    -timDong(ngay, loai, phut) DongGia
    -kiemTraDong(d: DongGia)$ void
    -kiemTraChong(cacDong: DongGia[])$ void
  }
  class DongGia {
    <<interface>>
    +tuPhut: number
    +denPhut: number
    +loaiNgay: LoaiNgay
    +donGiaGio: number
    +hieuLucTu: string
    +hetHanTu: string | null
  }
  class TuyChonBangGia {
    <<interface>>
    +ngayLe?: string[]
    +buocPhut?: number
  }
  class LoaiNgay {
    <<enumeration>>
    thuong
    cuoi_tuan
    le
  }

  class ChinhSachHuy {
    +gioHuyMienPhi: number
    +ChinhSachHuy(tuyChon: TuyChonChinhSachHuy)
    +tinhKetQuaHuy(yeuCau: YeuCauTinhHuy) KetQuaHuy
  }
  class YeuCauTinhHuy {
    <<interface>>
    +gioBatDau: Date
    +thoiDiemHuy: Date
    +tienCocDaThu: number
    +tienCocYeuCau?: number
    +loai?: LoaiHuy
  }
  class KetQuaHuy {
    <<interface>>
    +duocHoanCoc: boolean
    +phiHuy: number
    +tienHoan: number
  }
  class LoaiHuy {
    <<enumeration>>
    khach_huy
    vang_mat
  }

  LuotDat --> TrangThaiLuotDat
  BangGia "1" *-- "1..*" DongGia : cacDong
  BangGia ..> TuyChonBangGia
  DongGia --> LoaiNgay
  ChinhSachHuy ..> YeuCauTinhHuy : nhận
  ChinhSachHuy ..> KetQuaHuy : trả về
  YeuCauTinhHuy --> LoaiHuy
```

### 3.2 Lớp hóa đơn, ca làm, hội viên, kho, sự cố, báo cáo

```mermaid
classDiagram
  direction TB

  class HoaDon {
    +tienSan: number
    +cocDungCu: number
    -cacDichVu: DongDichVu[]
    -cacPhiPhatSinh: PhiPhatSinh[]
    -cacGiamGia: GiamGia[]
    -cacGiaoDich: GiaoDichThanhToan[]
    +themDichVu(dong: DongDichVu) void
    +themPhiPhatSinh(phi: PhiPhatSinh) void
    +themGiamGia(giamGia: GiamGia) void
    +ghiNhanGiaoDich(gd: GiaoDichThanhToan) void
    +tongDichVu: number «get»
    +tongPhiPhatSinh: number «get»
    +tongGiamGia: number «get»
    +tongPhaiTra: number «get»
    +tongThuThanhCong: number «get»
    +tongHoanThanhCong: number «get»
    +conPhaiThu: number «get»
    +tienCanHoan: number «get»
    +trangThaiThanhToan: TrangThaiThanhToan «get»
  }
  class DongDichVu {
    <<interface>>
    +ten: string
    +loai: LoaiDichVu
    +soLuong: number
    +donGia: number
  }
  class PhiPhatSinh {
    <<interface>>
    +moTa: string
    +soTien: number
  }
  class GiamGia {
    <<union>>
    so_tien: soTien
    phan_tram: phanTram, toiDa?
  }
  class GiaoDichThanhToan {
    <<interface>>
    +loai: thu | hoan
    +trangThai: thanh_cong | cho_xu_ly | that_bai
    +soTien: number
  }
  class TrangThaiThanhToan {
    <<enumeration>>
    chua_thu
    thu_mot_phan
    da_thu_du
    cho_hoan
    da_hoan
  }

  class CaLam {
    +maCa: string
    +nhanVienId: string
    +tienMatDauCa: number
    +thoiDiemMo: Date
    -trangThai: TrangThaiCaLam
    -duKienTienMat / Pos / Qr / Online
    -hoanTienMat / Pos / Qr
    -thucTeTienMat / Pos / Qr
    -chenhLech* / lyDoChenhLech / trangThaiXuLy
    +ghiNhanGiaoDich(gd: GiaoDichCaLam) void
    +chotCa(yeuCau: YeuCauChotCa) KetQuaDoiSoatCa
    +danhDauDaXuLyChenhLech() void
    +tongTienMatDuKienTrongKet: number «get»
  }
  class GiaoDichCaLam {
    <<interface>>
    +loai: thu | hoan
    +phuongThuc: PhuongThucCaLam
    +soTien: number
  }
  class YeuCauChotCa {
    <<interface>>
    +thucTeTienMat: number
    +thucTePos: number
    +thucTeQr: number
    +lyDoChenhLech?: string
  }
  class KetQuaDoiSoatCa {
    <<interface>>
    +chenhLechTienMat: number
    +chenhLechPos: number
    +chenhLechQr: number
    +tongChenhLech: number
    +trangThaiXuLy: TrangThaiXuLyChenhLech
  }

  class HoiVien {
    -cauHinh: CauHinhHoiVien
    +xacDinhHang(diemTichLuy: number) HangHoiVien
    +tinhDiemTichLuy(soTienHopLeVnd: number) number
    +tinhGiamGiaVoucher(voucher, tongTruocGiam, hangKhachHang, ngayHienTai) ok+soTienGiam | lyDo
  }
  class ThongTinVoucher {
    <<interface>>
    +maVoucher, loaiGiam, giaTri
    +giamToiDa, donToiThieu, hangToiThieu
    +soLuotToiDa, daDung
    +hieuLucTu, hetHanTu, trangThai
  }
  class DenBuDungCu {
    -cauHinh: CauHinhKhauHao
    +deXuatMucDen(giaTriMuaMoi, tienCocMacDinh, giaThue, soLuong, mucDo) number
  }

  class Kho {
    -matHang: Map~string, MatHangKho~
    -cacPhieu: PhieuKho[]
    -maPhieuDaGhi: Set~string~
    +layMatHang(maHang) MatHangKho
    +danhSachCanhBao() MatHangKho[]
    +nhapKho(phieu) void
    +xuatKho(phieu) void
    +choThue(phieu) void
    +nhanTra(phieu) void
    +baoHong(phieu) void
  }
  class MatHangKho {
    <<interface>>
    +maHang, tenHang, loai: LoaiHangHoa
    +tonKho, soLuongKhaDung, mucCanhBao
  }
  class PhieuKho {
    <<interface>>
    +maPhieu, loaiPhieu: LoaiPhieuKho
    +thoiDiem: Date
    +cacDong: DongPhieuKho[]
  }

  class QuanLySuCoSan {
    -tickets: Map~string, TicketSuCo~
    -trangThaiSan: Map~string, TrangThaiSan~
    +layTrangThaiSan(sanId) TrangThaiSan
    +sanNhanDatMoi(sanId) boolean
    +taoTicket(dauVao) TicketSuCo
    +capNhatTrangThai(maTicket, trangThaiMoi) TicketSuCo
  }
  class TicketSuCo {
    <<interface>>
    +maTicket, sanId, viTriChiTiet
    +mucDo: MucDoSuCo
    +chanDatSan: boolean
    +trangThai: TrangThaiSuCo
  }

  class BaoCao {
    <<utility>>
    +tinhBaoCaoKy(cacLuotDat, tongSan, sanHoatDong, gioMo, soNgay)$ KetQuaBaoCaoKy
    +tinhDongTien(cacGiaoDich)$ KetQuaDongTien
    +tinhTyLeHuyVaVangMat(...)$ tyLe
    +tinhBienLoiNhuan(tongDoanhThu, tongChiPhi)$ loiNhuan
  }

  HoaDon "1" *-- "0..*" DongDichVu
  HoaDon "1" *-- "0..*" PhiPhatSinh
  HoaDon "1" *-- "0..*" GiamGia
  HoaDon "1" o-- "0..*" GiaoDichThanhToan : chỉ thêm
  HoaDon ..> TrangThaiThanhToan
  CaLam ..> GiaoDichCaLam : ghi nhận
  CaLam ..> YeuCauChotCa
  CaLam ..> KetQuaDoiSoatCa
  HoiVien ..> ThongTinVoucher
  Kho "1" *-- "0..*" MatHangKho
  Kho "1" *-- "0..*" PhieuKho
  QuanLySuCoSan "1" *-- "0..*" TicketSuCo
```

### 3.3 Đối chiếu lớp ↔ file nguồn ↔ nơi dùng

| Lớp             | File                       | Quy tắc đóng gói (mã đặc tả)                                                    | Dùng ở ứng dụng                                                    | Cưỡng chế lại ở CSDL                                           |
| --------------- | -------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------- |
| `LuotDat`       | `domain/luot-dat.ts`       | Máy trạng thái 7 trạng thái, chặn chuyển sai (6.4)                              | — (mô hình chuẩn + test)                                           | RPC `check_in_luot_dat`, `huy_luot_dat`, cron hết hạn/vắng mặt |
| `BangGia`       | `domain/bang-gia.ts`       | Giá theo khung giờ × loại ngày, bước 30 phút, không chồng dòng (B2, 6.1–6.3)    | `lib/dat-san/tinh-toan-lich.ts`, `lib/quan-ly/validation.ts`       | RPC `dat_san`, ràng buộc `bang_gia_khong_chong`                |
| `ChinhSachHuy`  | `domain/chinh-sach-huy.ts` | Hoàn cọc nếu hủy trước 24 giờ; hủy muộn/vắng mặt mất cọc (C4, 6.1)              | `lib/dat-san/tinh-toan-lich.ts`                                    | RPC `huy_luot_dat` (dùng `ban_chup_chinh_sach` lúc đặt)        |
| `HoaDon`        | `domain/hoa-don.ts`        | Tổng phải trả, còn phải thu, trạng thái thanh toán, hoàn ≤ đã thu (D3, D4, 6.3) | `app/le-tan/hoa-don/[maDat]/hoa-don-panel.tsx`                     | `private.dong_bo_trang_thai_thanh_toan`, lỗi `VUOT_SO_DA_THU`  |
| `CaLam`         | `domain/ca-lam.ts`         | Dự kiến theo kênh trừ tiền hoàn, chênh lệch, bắt buộc lý do khi lệch (D5)       | `app/le-tan/ca-lam/page.tsx`                                       | RPC `mo_ca_lam`, `chot_ca_lam`                                 |
| `HoiVien`       | `domain/hoi-vien.ts`       | Hạng theo điểm, tích điểm, điều kiện voucher (F2)                               | `lib/khuyen-mai/actions.ts`, `app/tai-khoan`, `quan-ly/khuyen-mai` | RPC `ap_dung_voucher_hoa_don`, `tich_diem_tu_luot_dat`         |
| `DenBuDungCu`   | `domain/den-bu-dung-cu.ts` | Mức đền bù đề xuất theo mức hư hỏng (E4)                                        | `app/vat-tu/vat-tu-manager.tsx`                                    | RPC `xu_ly_hu_hong_dung_cu`                                    |
| `Kho`           | `domain/kho.ts`            | Tồn không âm, mã phiếu không trùng, cảnh báo tồn (E3)                           | — (mô hình chuẩn + test)                                           | RPC `lap_phieu_kho`, `CHECK (ton_kho >= 0)`                    |
| `QuanLySuCoSan` | `domain/su-co.ts`          | Sự cố chặn đặt → sân bảo trì, mở lại khi khắc phục (G2, G3)                     | — (mô hình chuẩn + test)                                           | RPC `tao_ticket_su_co`, `xac_nhan_ticket_su_co`                |
| `BaoCao`        | `domain/bao-cao.ts`        | Doanh thu, lấp đầy, dòng tiền, tỷ lệ hủy, biên lợi nhuận (I1, I2)               | — (mô hình chuẩn + test, khớp số T16)                              | RPC `bao_cao_tong_hop`, `bao_cao_nang_cao`                     |

**Hạn chế đã biết.** `LuotDat`, `Kho`, `QuanLySuCoSan`, `BaoCao` hiện chỉ được kiểm thử đơn vị; luồng chạy
thật đi qua RPC Postgres có cùng quy tắc. Hai cài đặt được giữ nhất quán bằng test Vitest (lớp miền),
`supabase/tests/verify_m*_invariants.sql` (CSDL) và ca E2E T1–T16 (đầu-cuối).

### 3.4 Các điểm hướng đối tượng (đặc tả mục 7)

- **Đóng gói:** trạng thái nội bộ dùng trường riêng `#…` (`LuotDat.#trangThai`, `HoaDon.#cacGiaoDich`);
  chỉ đổi qua phương thức có kiểm tra (`chuyenTrangThai`, `ghiNhanGiaoDich`). Không thể đi từ `da_huy`
  sang `dang_su_dung` vì bảng `chuyenHopLe` không cho phép.
- **Bất biến tại hàm tạo:** `BangGia`, `HoaDon`, `CaLam`, `Kho` kiểm tra tiền là số nguyên VNĐ không âm
  ngay khi khởi tạo, nên không tồn tại đối tượng ở trạng thái sai.
- **Đa hình qua kiểu hợp (`union`):** `GiamGia` có hai biến thể `so_tien` / `phan_tram`; `HoaDon.tongGiamGia`
  xử lý theo biến thể, thêm loại giảm giá mới không đổi luồng thu tiền.
- **Cấu hình tách khỏi quy tắc:** `TuyChonBangGia`, `TuyChonChinhSachHuy`, `CauHinhHoiVien`,
  `CauHinhKhauHao` nhận tham số từ `tham_so_he_thong` (mục 6.1), mặc định đúng đặc tả.
- **Chụp chính sách lúc đặt (6.5):** `luot_dat.ban_chup_bang_gia` và `ban_chup_chinh_sach` lưu giá và
  chính sách hủy tại thời điểm đặt; đổi bảng giá sau đó không ảnh hưởng lượt cũ.

---

## 4. Biểu đồ trạng thái

### 4.1 Lượt đặt (`LuotDat`, cột `luot_dat.trang_thai`)

```mermaid
stateDiagram-v2
  [*] --> cho_coc : dat_san (online / tại quầy)
  cho_coc --> da_xac_nhan : đủ cọc (webhook / thu tại quầy)
  cho_coc --> het_han : quá 10 phút giữ chỗ (pg_cron xu_ly_het_han_giu_cho)
  da_xac_nhan --> dang_su_dung : check_in_luot_dat
  da_xac_nhan --> da_huy : huy_luot_dat / sân đóng
  da_xac_nhan --> vang_mat : quá giờ chưa check-in (xu_ly_vang_mat_tu_dong)
  dang_su_dung --> hoan_thanh : check_out_luot_dat
  het_han --> [*]
  da_huy --> [*]
  vang_mat --> [*]
  hoan_thanh --> [*]
```

### 4.2 Thanh toán (`HoaDon.trangThaiThanhToan`, cột `luot_dat.trang_thai_thanh_toan`)

Trạng thái thanh toán là trường riêng (đặc tả 6.4), được **suy ra** từ tổng giao dịch thành công, không
gán tay:

```mermaid
stateDiagram-v2
  [*] --> chua_thu
  chua_thu --> thu_mot_phan : thu < tổng phải trả
  chua_thu --> da_thu_du : thu = tổng phải trả
  thu_mot_phan --> da_thu_du : thu thêm
  da_thu_du --> thu_mot_phan : phát sinh dịch vụ / phí
  thu_mot_phan --> cho_hoan : giảm giá, hủy → đã thu > phải trả
  da_thu_du --> cho_hoan : hủy được hoàn cọc / giảm giá
  cho_hoan --> da_hoan : giao dịch hoàn đã duyệt = đã thu
  cho_hoan --> da_thu_du : hoàn đúng phần dư
```

Quy tắc suy ra (`domain/hoa-don.ts`): `conPhaiThu < 0` → `cho_hoan`; đã hoàn hết số đã thu → `da_hoan`;
`conPhaiThu = 0` → `da_thu_du`; chưa thu ròng → `chua_thu`; còn lại → `thu_mot_phan`.

---

## 5. Biểu đồ trình tự

### 5.1 Đặt sân (luồng 2 – online và tại quầy)

Đặt online và tại quầy đi qua **cùng một RPC `dat_san`** (đặc tả luồng 2: "cùng một bước kiểm tra").

```mermaid
sequenceDiagram
  autonumber
  actor K as Khách / Lễ tân
  participant UI as Trang đặt sân<br/>(app/dat-san, app/le-tan/dat-ho)
  participant TT as lib/dat-san/tinh-toan-lich
  participant BG as BangGia + ChinhSachHuy<br/>(domain)
  participant SA as Server Action<br/>datSanOnlineAction / datSanTaiQuayAction
  participant RPC as RPC dat_san (Postgres)
  participant DB as Bảng luot_dat<br/>+ EXCLUDE gist
  participant CR as pg_cron

  K->>UI: Chọn sân, ngày, giờ
  UI->>TT: Dựng lưới lịch, tính giá xem trước
  TT->>BG: tinhGia(batDau, ketThuc), chính sách hủy
  BG-->>UI: Tiền sân, cọc dự kiến, mốc hủy miễn phí
  K->>UI: Đồng ý điều khoản, xác nhận
  UI->>SA: Gửi sanId, batDau, ketThuc, xacNhanDieuKhoan
  SA->>SA: Kiểm tra phiên + vai trò (khách tự đặt / nhân viên đặt hộ)
  SA->>RPC: supabase.rpc("dat_san", kenh_dat = online | tai_quay)
  RPC->>RPC: Đọc tham_so_he_thong (bước 30', giữ chỗ 10', cọc 30%, đặt trước tối đa)
  RPC->>RPC: Kiểm tra khách bị khóa / điểm phạt, sân bảo trì, giờ mở cửa
  RPC->>RPC: Tính tiền sân theo bang_gia + ngay_le, tính cọc
  RPC->>DB: INSERT luot_dat (cho_coc, het_han_giu_cho = now + 10')
  alt Trùng lịch (exclusion_violation)
    DB-->>RPC: Lỗi ràng buộc
    RPC-->>SA: ok = false, ma_loi XUNG_DOT + gợi ý khung trống
    SA-->>UI: Hiện lỗi và gợi ý
  else Hợp lệ
    DB-->>RPC: Ghi thành công
    RPC-->>SA: ok = true, ma_dat, tien_san, tien_coc_yeu_cau
    SA-->>UI: Chuyển tới trang thanh toán cọc / hóa đơn quầy
  end
  Note over CR,DB: Mỗi phút: xu_ly_het_han_giu_cho chuyển cho_coc quá hạn → het_han, giải phóng slot
```

### 5.2 Thanh toán cọc online (luồng 4, cổng giả lập)

```mermaid
sequenceDiagram
  autonumber
  actor K as Khách
  participant UI as /thanh-toan/gia-lap<br/>("Thanh toán thử nghiệm")
  participant SA as moPhongThanhToanAction
  participant WP as lib/thanh-toan/webhook-processor<br/>(ký + xác minh HMAC-SHA256)
  participant EXT as Cổng thật (nếu có)<br/>POST /api/thanh-toan/webhook
  participant RPC as RPC xac_nhan_thanh_toan_webhook<br/>(service_role)
  participant DB as luot_dat + thanh_toan
  participant MAIL as Dịch vụ email

  K->>UI: Chọn mức (cọc / toàn bộ) và kết quả mô phỏng
  UI->>SA: maDat, maGiaoDich, ketQua
  SA->>SA: Kiểm tra phiên, cờ cong_thanh_toan_dang_loi
  alt Cổng đang lỗi (T15)
    SA-->>UI: Báo lỗi, lượt vẫn cho_coc, không ghi giao dịch
  else Cổng hoạt động
    SA->>WP: kyVaXuLyThanhToanGiaLap (ký payload bằng PAYMENT_WEBHOOK_SECRET)
    EXT-->>WP: (đường thay thế) payload + chữ ký, route xác minh trước khi xử lý
    WP->>RPC: p_ma_giao_dich, p_ma_dat, p_so_tien, p_ket_qua
    RPC->>DB: SELECT luot_dat FOR UPDATE
    RPC->>DB: INSERT thanh_toan (UNIQUE ma_giao_dich)
    alt Mã giao dịch đã có
      RPC-->>WP: idempotent_duplicate = true (không ghi lại)
    else Giao dịch mới
      RPC->>RPC: Tổng thu − tổng hoàn thành công
      alt cho_coc còn hạn và đủ cọc
        RPC->>DB: UPDATE trang_thai = da_xac_nhan, trang_thai_thanh_toan
      else Giữ chỗ đã hết hạn
        RPC->>DB: trang_thai = het_han, trang_thai_thanh_toan = cho_hoan
      end
      RPC-->>WP: ok, trang_thai, trang_thai_thanh_toan
      WP->>MAIL: Email xác nhận đặt sân (lỗi email không làm hỏng thanh toán)
    end
    WP-->>SA: Kết quả
    SA-->>UI: Hiện trạng thái mới
  end
```

### 5.3 Thu tại quầy, hóa đơn gộp, hoàn tiền và chốt ca (luồng 4)

```mermaid
sequenceDiagram
  autonumber
  actor LT as Lễ tân
  actor CHU as Chủ trung tâm
  actor KT as Kế toán
  participant HD as Trang hóa đơn<br/>HoaDon (domain)
  participant SA as lib/hoa-don, lib/hoan-tien,<br/>lib/ca-lam actions
  participant RPC as RPC Postgres
  participant DB as thanh_toan (chỉ thêm)<br/>ca_lam, yeu_cau_hoan_tien

  LT->>SA: Mở ca (tiền mặt đầu ca)
  SA->>RPC: mo_ca_lam
  LT->>HD: Mở hóa đơn gộp của lượt (tiền sân + F&B + thuê dụng cụ + phí − giảm)
  HD-->>LT: tongPhaiTra, conPhaiThu (công thức 6.3)
  LT->>SA: Thu tiền (tiền mặt / POS / QR tĩnh + mã tham chiếu)
  SA->>RPC: thu_tien_tai_quay
  RPC->>RPC: Kiểm tra vai trò, ca đang mở (CHUA_MO_CA), trạng thái lượt, tiền khách đưa
  RPC->>DB: INSERT thanh_toan (ca_lam_id, tien_tra_lai)
  RPC->>RPC: dong_bo_trang_thai_thanh_toan

  opt Hoàn tiền (D4, T6)
    LT->>SA: tao_yeu_cau_hoan_tien (số tiền, lý do)
    SA->>RPC: Kiểm tra hoàn ≤ đã thu (VUOT_SO_DA_THU)
    CHU->>SA: duyet_yeu_cau_hoan_tien
    SA->>RPC: Chỉ chu_trung_tam được duyệt (lễ tân tự duyệt → KHONG_CO_QUYEN)
    RPC->>DB: INSERT thanh_toan loai = hoan (không sửa giao dịch cũ)
  end

  LT->>SA: Chốt ca (thực tế tiền mặt / POS / QR, lý do nếu lệch)
  SA->>RPC: chot_ca_lam
  RPC->>DB: Dự kiến theo kênh trừ hoàn trong ca, lưu chênh lệch, khóa ca
  KT->>SA: Đối soát, đánh dấu đã xử lý chênh lệch
  SA->>RPC: cap_nhat_xu_ly_chenh_lech_ca
```

---

## 6. Sơ đồ dữ liệu (khớp migration)

CSDL có **38 bảng** trong schema `public` (ngoài `auth.users` của Supabase), 25 kiểu `enum`, tạo bởi
25 file trong `supabase/migrations/` (từ `20261201150732_init_extensions` đến
`20261220184848_r12_vat_tu_quay_ban_thue`; migration cuối chỉ thêm hàm, không thêm bảng). Sơ đồ được chia theo mảng để dễ đọc; mỗi quan hệ
tương ứng một khóa ngoại. Ký hiệu: `||--o{` khóa ngoại bắt buộc (1–n), `|o--o{` khóa ngoại cho phép
`NULL` (0..1–n). Chỉ ghi các cột khóa và cột nghiệp vụ chính; danh sách cột đầy đủ xem migration hoặc
`lib/supabase/database.types.ts`.

### 6.1 Đặt sân và lịch

```mermaid
erDiagram
  khach_hang {
    uuid id PK
    uuid user_id "auth.users, NULL = khách vãng lai"
    text ma_khach UK
    text ho_ten
    text so_dien_thoai
    int diem_tich_luy
    hang_hoi_vien hang_hoi_vien
    int diem_phat_no_show
    bool la_khach_co_dinh
  }
  nhan_vien {
    uuid id PK
    uuid user_id "auth.users"
    text ma_nhan_vien UK
    text cccd
    vai_tro_nhan_vien vai_tro
    trang_thai_nhan_vien trang_thai
  }
  san {
    uuid id PK
    text ma_san UK
    loai_mon_the_thao loai_mon
    int suc_chua
    trang_thai_san trang_thai
    int dem_ve_sinh_phut
  }
  bang_gia {
    uuid id PK
    loai_mon_the_thao loai_mon
    loai_ngay loai_ngay
    int tu_phut
    int den_phut
    int don_gia_gio
    date hieu_luc_tu
    date het_han_tu
  }
  luot_dat {
    uuid id PK
    text ma_dat UK
    uuid khach_hang_id FK
    uuid san_id FK
    uuid nhan_vien_tao_id FK
    uuid lich_lap_lai_id FK
    tstzrange khung_gio "EXCLUDE gist"
    int tien_san
    int tien_coc_yeu_cau
    int tong_du_kien
    trang_thai_luot_dat trang_thai
    trang_thai_thanh_toan trang_thai_thanh_toan
    kenh_dat kenh_dat
    jsonb ban_chup_bang_gia
    jsonb ban_chup_chinh_sach
  }
  lich_lap_lai {
    uuid id PK
    text ma_chuoi UK
    uuid khach_hang_id FK
    uuid san_id FK
    int thu_trong_tuan
    int so_tuan
  }
  chiem_cho_san {
    uuid id PK
    uuid san_id FK
    text loai_nguon "luot_dat | bao_tri | giai_dau"
    tstzrange khung_chiem "EXCLUDE gist"
  }
  lich_bao_tri {
    uuid id PK
    uuid san_id FK
    uuid lich_goc_id FK
    int dinh_ky_tuan
  }
  lich_giu_cho {
    uuid id PK
    uuid san_id FK
    trang_thai_luot_dat trang_thai
  }
  gio_mo_cua {
    uuid id PK
    int thu_trong_tuan
    int gio_mo_phut
    int gio_dong_phut
  }
  ngay_le {
    date ngay PK
    text ten_ngay_le
  }
  tham_so_he_thong {
    text khoa PK
    text gia_tri
  }

  khach_hang ||--o{ luot_dat : "khach_hang_id"
  san ||--o{ luot_dat : "san_id"
  nhan_vien |o--o{ luot_dat : "nhan_vien_tao_id"
  lich_lap_lai |o--o{ luot_dat : "lich_lap_lai_id"
  khach_hang ||--o{ lich_lap_lai : "khach_hang_id"
  san ||--o{ lich_lap_lai : "san_id"
  nhan_vien |o--o{ lich_lap_lai : "nhan_vien_tao_id"
  san ||--o{ chiem_cho_san : "san_id"
  san ||--o{ lich_giu_cho : "san_id"
  san ||--o{ lich_bao_tri : "san_id"
  lich_bao_tri |o--o{ lich_bao_tri : "lich_goc_id"
  nhan_vien |o--o{ lich_bao_tri : "nhan_vien_tao_id"
  nhan_vien |o--o{ lich_bao_tri : "nhan_vien_phu_trach_id"
```

`bang_gia`, `gio_mo_cua`, `ngay_le`, `tham_so_he_thong` không có khóa ngoại: `bang_gia` gắn theo
`loai_mon` (không theo từng sân) và được chụp vào `luot_dat.ban_chup_bang_gia` lúc đặt.

### 6.2 Thanh toán, hóa đơn, hoàn tiền, ca làm

```mermaid
erDiagram
  luot_dat {
    uuid id PK
    text ma_dat UK
  }
  nhan_vien {
    uuid id PK
  }
  thanh_toan {
    uuid id PK
    text ma_giao_dich UK "chỉ thêm, không UPDATE/DELETE"
    uuid luot_dat_id FK
    uuid ca_lam_id FK
    uuid thu_ngan_id FK
    loai_giao_dich loai "thu | hoan | dieu_chinh"
    phuong_thuc_thanh_toan phuong_thuc
    trang_thai_giao_dich trang_thai
    int so_tien
    text ma_tham_chieu
  }
  phien_cong_thanh_toan {
    uuid id PK
    uuid luot_dat_id FK
    text ma_giao_dich
    text trang_thai_cong
    bool da_dong_bo
  }
  chi_tiet_hoa_don {
    uuid id PK
    uuid luot_dat_id FK
    uuid hang_hoa_id FK
    uuid phieu_kho_id FK
    uuid nhan_vien_id FK
    loai_dong_hoa_don loai "fb | thue_dung_cu | phi_phat_sinh | giam_gia"
    int so_luong
    int don_gia
  }
  yeu_cau_hoan_tien {
    uuid id PK
    text ma_yeu_cau UK
    uuid luot_dat_id FK
    uuid thanh_toan_id FK
    uuid nguoi_yeu_cau_id FK
    uuid nguoi_duyet_id FK
    int so_tien
    trang_thai_hoan_tien trang_thai
  }
  ca_lam {
    uuid id PK
    text ma_ca UK
    uuid nhan_vien_id FK
    uuid nguoi_phu_trach_id FK
    int tien_mat_dau_ca
    int thuc_te_tien_mat
    int chenh_lech_tien_mat
    trang_thai_ca_lam trang_thai
    trang_thai_xu_ly_chenh_lech trang_thai_xu_ly
  }
  voucher {
    uuid id PK
    text ma_voucher UK
    uuid nguoi_tao_id FK
    uuid nguoi_duyet_id FK
    text trang_thai
  }
  luot_dung_voucher {
    uuid id PK
    uuid voucher_id FK
    uuid luot_dat_id FK
    uuid khach_hang_id FK
    uuid chi_tiet_hoa_don_id FK
    int so_tien_giam
  }
  so_cai_diem {
    uuid id PK
    uuid khach_hang_id FK
    uuid luot_dat_id FK
    uuid nguoi_thuc_hien_id FK
    int so_diem
    text ma_chong_trung UK
  }
  khach_hang {
    uuid id PK
  }
  chi_phi_van_hanh {
    uuid id PK
    uuid nhan_vien_id FK
    uuid su_co_id FK
    int so_tien
  }

  luot_dat ||--o{ thanh_toan : "luot_dat_id"
  ca_lam |o--o{ thanh_toan : "ca_lam_id"
  nhan_vien |o--o{ thanh_toan : "thu_ngan_id"
  luot_dat ||--o{ phien_cong_thanh_toan : "luot_dat_id"
  luot_dat ||--o{ chi_tiet_hoa_don : "luot_dat_id"
  nhan_vien |o--o{ chi_tiet_hoa_don : "nhan_vien_id"
  luot_dat ||--o{ yeu_cau_hoan_tien : "luot_dat_id"
  thanh_toan |o--o{ yeu_cau_hoan_tien : "thanh_toan_id"
  nhan_vien |o--o{ yeu_cau_hoan_tien : "nguoi_yeu_cau_id"
  nhan_vien |o--o{ yeu_cau_hoan_tien : "nguoi_duyet_id"
  nhan_vien ||--o{ ca_lam : "nhan_vien_id"
  nhan_vien |o--o{ ca_lam : "nguoi_phu_trach_id"
  nhan_vien |o--o{ voucher : "nguoi_tao_id"
  nhan_vien |o--o{ voucher : "nguoi_duyet_id"
  voucher ||--o{ luot_dung_voucher : "voucher_id"
  luot_dat ||--o{ luot_dung_voucher : "luot_dat_id"
  khach_hang ||--o{ luot_dung_voucher : "khach_hang_id"
  chi_tiet_hoa_don |o--o{ luot_dung_voucher : "chi_tiet_hoa_don_id"
  khach_hang ||--o{ so_cai_diem : "khach_hang_id"
  luot_dat |o--o{ so_cai_diem : "luot_dat_id"
  nhan_vien |o--o{ so_cai_diem : "nguoi_thuc_hien_id"
  nhan_vien ||--o{ chi_phi_van_hanh : "nhan_vien_id"
```

### 6.3 Kho, dịch vụ và dụng cụ

```mermaid
erDiagram
  hang_hoa_dung_cu {
    uuid id PK
    text ma_hang UK
    loai_hang_hoa loai "ban_dut | cho_thue"
    int ton_kho "CHECK >= 0"
    int so_luong_kha_dung
    int muc_canh_bao
    int gia_ban
    int gia_thue
    int tien_coc_mac_dinh
    tinh_trang_dung_cu tinh_trang
  }
  phieu_kho {
    uuid id PK
    text ma_phieu UK
    loai_phieu_kho loai_phieu
    uuid nhan_vien_id FK
    uuid luot_dat_id FK
  }
  chi_tiet_phieu_kho {
    uuid id PK
    uuid phieu_kho_id FK
    uuid hang_hoa_id FK
    int so_luong
    int don_gia
  }
  phieu_thue_dung_cu {
    uuid id PK
    text ma_phieu_thue UK
    uuid luot_dat_id FK
    uuid hang_hoa_id FK
    uuid phieu_kho_thue_id FK
    uuid phieu_kho_tra_id FK
    uuid chi_tiet_hoa_don_id FK
    int tien_coc_dung_cu
    trang_thai_thue_dung_cu trang_thai
  }
  phieu_bao_hong_tai_san {
    uuid id PK
    text ma_phieu UK
    uuid phieu_thue_id FK
    uuid hang_hoa_id FK
    uuid luot_dat_id FK
    uuid phieu_kho_id FK
    uuid chi_tiet_hoa_don_id FK
    int muc_den_de_xuat
    int muc_den_xac_nhan
  }
  yeu_cau_bo_sung_kho {
    uuid id PK
    text ma_yeu_cau UK
    uuid hang_hoa_id FK
    uuid nguoi_yeu_cau_id FK
    uuid phieu_kho_id FK
  }
  chi_tiet_hoa_don {
    uuid id PK
  }
  luot_dat {
    uuid id PK
  }

  phieu_kho ||--o{ chi_tiet_phieu_kho : "phieu_kho_id"
  hang_hoa_dung_cu ||--o{ chi_tiet_phieu_kho : "hang_hoa_id"
  luot_dat |o--o{ phieu_kho : "luot_dat_id"
  hang_hoa_dung_cu |o--o{ chi_tiet_hoa_don : "hang_hoa_id"
  phieu_kho |o--o{ chi_tiet_hoa_don : "phieu_kho_id"
  luot_dat ||--o{ phieu_thue_dung_cu : "luot_dat_id"
  hang_hoa_dung_cu ||--o{ phieu_thue_dung_cu : "hang_hoa_id"
  phieu_kho |o--o{ phieu_thue_dung_cu : "phieu_kho_thue_id"
  phieu_kho |o--o{ phieu_thue_dung_cu : "phieu_kho_tra_id"
  chi_tiet_hoa_don |o--o{ phieu_thue_dung_cu : "chi_tiet_hoa_don_id"
  phieu_thue_dung_cu ||--o{ phieu_bao_hong_tai_san : "phieu_thue_id"
  hang_hoa_dung_cu ||--o{ phieu_bao_hong_tai_san : "hang_hoa_id"
  luot_dat ||--o{ phieu_bao_hong_tai_san : "luot_dat_id"
  phieu_kho |o--o{ phieu_bao_hong_tai_san : "phieu_kho_id"
  chi_tiet_hoa_don |o--o{ phieu_bao_hong_tai_san : "chi_tiet_hoa_don_id"
  hang_hoa_dung_cu ||--o{ yeu_cau_bo_sung_kho : "hang_hoa_id"
  phieu_kho |o--o{ yeu_cau_bo_sung_kho : "phieu_kho_id"
```

Các bảng trên còn tham chiếu `nhan_vien` (người lập, cho thuê, nhận trả, xác nhận đền bù); lược bớt
để sơ đồ dễ đọc, danh sách đủ ở §6.5.

### 6.4 Vận hành, sự cố, CRM, giải đấu, nhật ký

```mermaid
erDiagram
  san {
    uuid id PK
  }
  nhan_vien {
    uuid id PK
  }
  khach_hang {
    uuid id PK
  }
  luot_dat {
    uuid id PK
  }
  su_co {
    uuid id PK
    text ma_ticket UK
    uuid san_id FK
    uuid nguoi_xu_ly_id FK
    muc_do_su_co muc_do
    bool chan_dat_san
    trang_thai_su_co trang_thai
  }
  xu_ly_luot_anh_huong {
    uuid id PK
    uuid luot_dat_id FK
    uuid su_co_id FK
    uuid san_id FK
    uuid yeu_cau_hoan_tien_id FK
    phuong_an_xu_ly_anh_huong phuong_an
  }
  nhiem_vu_ve_sinh {
    uuid id PK
    uuid san_id FK
    uuid nguoi_giao_id FK
    uuid nhan_vien_ve_sinh_id FK
    text chi_thi
  }
  thong_bao_noi_bo {
    uuid id PK
    uuid nguoi_nhan_nv_id FK
    uuid san_id FK
    uuid su_co_id FK
    vai_tro_nhan_vien vai_tro_nhan
    bool da_doc
  }
  nhat_ky_thong_bao {
    uuid id PK
    uuid luot_dat_id FK
    uuid su_co_id FK
    text kenh
    trang_thai_thong_bao trang_thai
  }
  phan_hoi_danh_gia {
    uuid id PK
    uuid luot_dat_id FK
    uuid khach_hang_id FK
    uuid san_id FK
    uuid nguoi_phan_hoi_id FK
    int so_sao "1-5"
  }
  yeu_cau_du_lieu_ca_nhan {
    uuid id PK
    uuid khach_hang_id FK
    uuid nguoi_xu_ly_id FK
    text loai_yeu_cau
  }
  giai_dau {
    uuid id PK
    text ma_giai UK
    uuid nguoi_tao_id FK
    int le_phi
  }
  giai_dau_lich {
    uuid id PK
    uuid giai_dau_id FK
    uuid san_id FK
  }
  dang_ky_giai_dau {
    uuid id PK
    uuid giai_dau_id FK
    uuid khach_hang_id FK
    int so_tien_da_thu
  }
  nhat_ky_thao_tac {
    uuid id PK
    text bang
    uuid ban_ghi_id
    text hanh_dong
    jsonb du_lieu_truoc
    jsonb du_lieu_sau
  }

  san ||--o{ su_co : "san_id"
  nhan_vien |o--o{ su_co : "nguoi_xu_ly_id"
  luot_dat ||--o{ xu_ly_luot_anh_huong : "luot_dat_id"
  su_co |o--o{ xu_ly_luot_anh_huong : "su_co_id"
  san ||--o{ xu_ly_luot_anh_huong : "san_id"
  nhan_vien ||--o{ xu_ly_luot_anh_huong : "nhan_vien_id"
  san ||--o{ nhiem_vu_ve_sinh : "san_id"
  nhan_vien ||--o{ nhiem_vu_ve_sinh : "nguoi_giao_id"
  nhan_vien |o--o{ nhiem_vu_ve_sinh : "nhan_vien_ve_sinh_id"
  nhan_vien |o--o{ thong_bao_noi_bo : "nguoi_nhan_nv_id"
  san |o--o{ thong_bao_noi_bo : "san_id"
  su_co |o--o{ thong_bao_noi_bo : "su_co_id"
  luot_dat |o--o{ nhat_ky_thong_bao : "luot_dat_id"
  su_co |o--o{ nhat_ky_thong_bao : "su_co_id"
  luot_dat ||--o{ phan_hoi_danh_gia : "luot_dat_id"
  khach_hang ||--o{ phan_hoi_danh_gia : "khach_hang_id"
  san ||--o{ phan_hoi_danh_gia : "san_id"
  nhan_vien |o--o{ phan_hoi_danh_gia : "nguoi_phan_hoi_id"
  khach_hang ||--o{ yeu_cau_du_lieu_ca_nhan : "khach_hang_id"
  nhan_vien |o--o{ yeu_cau_du_lieu_ca_nhan : "nguoi_xu_ly_id"
  nhan_vien ||--o{ giai_dau : "nguoi_tao_id"
  giai_dau ||--o{ giai_dau_lich : "giai_dau_id"
  san ||--o{ giai_dau_lich : "san_id"
  giai_dau ||--o{ dang_ky_giai_dau : "giai_dau_id"
  khach_hang ||--o{ dang_ky_giai_dau : "khach_hang_id"
```

`nhat_ky_thao_tac` không có khóa ngoại (ghi theo `bang` + `ban_ghi_id` bằng trigger), chỉ thêm.
`su_co` lưu người báo bằng `nguoi_bao_uid` / `nguoi_bao_vai_tro` (có thể là khách hoặc nhân viên).

### 6.5 Đối chiếu 9 nhóm dữ liệu bắt buộc (đặc tả mục 7)

| Nhóm dữ liệu       | Bảng                                                                        | Ghi chú về trường                                                                              |
| ------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Khách hàng         | `khach_hang` (+ `auth.users`)                                               | Mật khẩu băm do Supabase Auth giữ trong `auth.users`, không lưu ở `public`                     |
| Nhân viên          | `nhan_vien` (+ `auth.users`)                                                | Tên đăng nhập, CCCD, vai trò, trạng thái; mật khẩu băm ở `auth.users`                          |
| Sân                | `san`                                                                       | Thêm `dem_ve_sinh_phut` (G6)                                                                   |
| Lượt đặt sân       | `luot_dat`                                                                  | Ngày chơi + giờ bắt đầu/kết thúc gộp thành `bat_dau`/`ket_thuc` (`timestamptz`) và `khung_gio` |
| Bảng giá           | `bang_gia`, `ngay_le`                                                       | Loại sân = `loai_mon`; khung giờ lưu bằng phút từ 00:00                                        |
| Thanh toán         | `thanh_toan`, `phien_cong_thanh_toan`, `yeu_cau_hoan_tien`                  | `ma_giao_dich` duy nhất, chỉ thêm                                                              |
| Dụng cụ / hàng hóa | `hang_hoa_dung_cu`, `phieu_kho`, `chi_tiet_phieu_kho`, `phieu_thue_dung_cu` | Tồn và số lượng khả dụng tách riêng                                                            |
| Bảo trì / sự cố    | `su_co`, `lich_bao_tri`, `xu_ly_luot_anh_huong`                             | Chi phí ở `su_co.chi_phi` và `chi_phi_van_hanh`                                                |
| Phản hồi           | `phan_hoi_danh_gia`                                                         | `so_sao` 1–5, trạng thái ẩn/hiện, phản hồi của quản lý                                         |

### 6.6 Tái tạo và kiểm chứng sơ đồ

```bash
npm run db:reset      # chạy lại 25 migration + seed trên Supabase local
npm run db:types      # sinh lib/supabase/database.types.ts từ schema thật
```

Mỗi phần tử `Relationships` trong `database.types.ts` (mảng `columns` → `referencedRelation`) là một
cạnh trong §6.1–6.4. Tổng cộng 85 khóa ngoại trong 38 bảng, liệt kê đủ ở §6.7 (sinh tự động, sắp theo bảng); đã đối chiếu ở ngày lập
tài liệu (21/12/2026, sau migration `20261219170000_r11_g2_xac_nhan_ticket_khach`).

### 6.7 Danh sách đầy đủ khóa ngoại (85)

Sinh tự động từ `Relationships` trong `lib/supabase/database.types.ts`. Các cạnh có mặt ở đây nhưng lược khỏi §6.1–6.4 cho dễ đọc chủ yếu là tham chiếu tới `nhan_vien` (người lập/duyệt/xử lý).

<details>
<summary>Mở bảng 85 khóa ngoại</summary>

| Bảng                      | Cột khóa ngoại           | Tham chiếu           | Bội số                   |
| ------------------------- | ------------------------ | -------------------- | ------------------------ |
| `ca_lam`                  | `nguoi_phu_trach_id`     | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `ca_lam`                  | `nhan_vien_id`           | `nhan_vien`          | 1 – n                    |
| `chi_phi_van_hanh`        | `nhan_vien_id`           | `nhan_vien`          | 1 – n                    |
| `chi_phi_van_hanh`        | `su_co_id`               | `su_co`              | 0..1 – n (cho phép NULL) |
| `chi_tiet_hoa_don`        | `hang_hoa_id`            | `hang_hoa_dung_cu`   | 0..1 – n (cho phép NULL) |
| `chi_tiet_hoa_don`        | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `chi_tiet_hoa_don`        | `nhan_vien_id`           | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `chi_tiet_hoa_don`        | `phieu_kho_id`           | `phieu_kho`          | 0..1 – n (cho phép NULL) |
| `chi_tiet_phieu_kho`      | `hang_hoa_id`            | `hang_hoa_dung_cu`   | 1 – n                    |
| `chi_tiet_phieu_kho`      | `phieu_kho_id`           | `phieu_kho`          | 1 – n                    |
| `chiem_cho_san`           | `san_id`                 | `san`                | 1 – n                    |
| `dang_ky_giai_dau`        | `giai_dau_id`            | `giai_dau`           | 1 – n                    |
| `dang_ky_giai_dau`        | `khach_hang_id`          | `khach_hang`         | 1 – n                    |
| `giai_dau_lich`           | `giai_dau_id`            | `giai_dau`           | 1 – n                    |
| `giai_dau_lich`           | `san_id`                 | `san`                | 1 – n                    |
| `giai_dau`                | `nguoi_tao_id`           | `nhan_vien`          | 1 – n                    |
| `lich_bao_tri`            | `lich_goc_id`            | `lich_bao_tri`       | 0..1 – n (cho phép NULL) |
| `lich_bao_tri`            | `nhan_vien_phu_trach_id` | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `lich_bao_tri`            | `nhan_vien_tao_id`       | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `lich_bao_tri`            | `san_id`                 | `san`                | 1 – n                    |
| `lich_giu_cho`            | `san_id`                 | `san`                | 1 – n                    |
| `lich_lap_lai`            | `khach_hang_id`          | `khach_hang`         | 1 – n                    |
| `lich_lap_lai`            | `nhan_vien_tao_id`       | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `lich_lap_lai`            | `san_id`                 | `san`                | 1 – n                    |
| `luot_dat`                | `khach_hang_id`          | `khach_hang`         | 1 – n                    |
| `luot_dat`                | `lich_lap_lai_id`        | `lich_lap_lai`       | 0..1 – n (cho phép NULL) |
| `luot_dat`                | `nhan_vien_tao_id`       | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `luot_dat`                | `san_id`                 | `san`                | 1 – n                    |
| `luot_dung_voucher`       | `chi_tiet_hoa_don_id`    | `chi_tiet_hoa_don`   | 0..1 – n (cho phép NULL) |
| `luot_dung_voucher`       | `khach_hang_id`          | `khach_hang`         | 1 – n                    |
| `luot_dung_voucher`       | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `luot_dung_voucher`       | `voucher_id`             | `voucher`            | 1 – n                    |
| `nhat_ky_thong_bao`       | `luot_dat_id`            | `luot_dat`           | 0..1 – n (cho phép NULL) |
| `nhat_ky_thong_bao`       | `su_co_id`               | `su_co`              | 0..1 – n (cho phép NULL) |
| `nhiem_vu_ve_sinh`        | `nguoi_giao_id`          | `nhan_vien`          | 1 – n                    |
| `nhiem_vu_ve_sinh`        | `nhan_vien_ve_sinh_id`   | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `nhiem_vu_ve_sinh`        | `san_id`                 | `san`                | 1 – n                    |
| `phan_hoi_danh_gia`       | `khach_hang_id`          | `khach_hang`         | 1 – n                    |
| `phan_hoi_danh_gia`       | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `phan_hoi_danh_gia`       | `nguoi_phan_hoi_id`      | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `phan_hoi_danh_gia`       | `san_id`                 | `san`                | 1 – n                    |
| `phien_cong_thanh_toan`   | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `phieu_bao_hong_tai_san`  | `chi_tiet_hoa_don_id`    | `chi_tiet_hoa_don`   | 0..1 – n (cho phép NULL) |
| `phieu_bao_hong_tai_san`  | `hang_hoa_id`            | `hang_hoa_dung_cu`   | 1 – n                    |
| `phieu_bao_hong_tai_san`  | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `phieu_bao_hong_tai_san`  | `nhan_vien_lap_id`       | `nhan_vien`          | 1 – n                    |
| `phieu_bao_hong_tai_san`  | `nhan_vien_xac_nhan_id`  | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `phieu_bao_hong_tai_san`  | `phieu_kho_id`           | `phieu_kho`          | 0..1 – n (cho phép NULL) |
| `phieu_bao_hong_tai_san`  | `phieu_thue_id`          | `phieu_thue_dung_cu` | 1 – n                    |
| `phieu_kho`               | `luot_dat_id`            | `luot_dat`           | 0..1 – n (cho phép NULL) |
| `phieu_kho`               | `nhan_vien_id`           | `nhan_vien`          | 1 – n                    |
| `phieu_thue_dung_cu`      | `chi_tiet_hoa_don_id`    | `chi_tiet_hoa_don`   | 0..1 – n (cho phép NULL) |
| `phieu_thue_dung_cu`      | `hang_hoa_id`            | `hang_hoa_dung_cu`   | 1 – n                    |
| `phieu_thue_dung_cu`      | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `phieu_thue_dung_cu`      | `nhan_vien_cho_thue_id`  | `nhan_vien`          | 1 – n                    |
| `phieu_thue_dung_cu`      | `nhan_vien_nhan_tra_id`  | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `phieu_thue_dung_cu`      | `phieu_kho_thue_id`      | `phieu_kho`          | 0..1 – n (cho phép NULL) |
| `phieu_thue_dung_cu`      | `phieu_kho_tra_id`       | `phieu_kho`          | 0..1 – n (cho phép NULL) |
| `so_cai_diem`             | `khach_hang_id`          | `khach_hang`         | 1 – n                    |
| `so_cai_diem`             | `luot_dat_id`            | `luot_dat`           | 0..1 – n (cho phép NULL) |
| `so_cai_diem`             | `nguoi_thuc_hien_id`     | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `su_co`                   | `nguoi_xu_ly_id`         | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `su_co`                   | `san_id`                 | `san`                | 1 – n                    |
| `thanh_toan`              | `ca_lam_id`              | `ca_lam`             | 0..1 – n (cho phép NULL) |
| `thanh_toan`              | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `thanh_toan`              | `thu_ngan_id`            | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `thong_bao_noi_bo`        | `nguoi_nhan_nv_id`       | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `thong_bao_noi_bo`        | `san_id`                 | `san`                | 0..1 – n (cho phép NULL) |
| `thong_bao_noi_bo`        | `su_co_id`               | `su_co`              | 0..1 – n (cho phép NULL) |
| `voucher`                 | `nguoi_duyet_id`         | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `voucher`                 | `nguoi_tao_id`           | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `xu_ly_luot_anh_huong`    | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `xu_ly_luot_anh_huong`    | `nhan_vien_id`           | `nhan_vien`          | 1 – n                    |
| `xu_ly_luot_anh_huong`    | `san_id`                 | `san`                | 1 – n                    |
| `xu_ly_luot_anh_huong`    | `su_co_id`               | `su_co`              | 0..1 – n (cho phép NULL) |
| `xu_ly_luot_anh_huong`    | `yeu_cau_hoan_tien_id`   | `yeu_cau_hoan_tien`  | 0..1 – n (cho phép NULL) |
| `yeu_cau_bo_sung_kho`     | `hang_hoa_id`            | `hang_hoa_dung_cu`   | 1 – n                    |
| `yeu_cau_bo_sung_kho`     | `nguoi_yeu_cau_id`       | `nhan_vien`          | 1 – n                    |
| `yeu_cau_bo_sung_kho`     | `phieu_kho_id`           | `phieu_kho`          | 0..1 – n (cho phép NULL) |
| `yeu_cau_du_lieu_ca_nhan` | `khach_hang_id`          | `khach_hang`         | 1 – n                    |
| `yeu_cau_du_lieu_ca_nhan` | `nguoi_xu_ly_id`         | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `yeu_cau_hoan_tien`       | `luot_dat_id`            | `luot_dat`           | 1 – n                    |
| `yeu_cau_hoan_tien`       | `nguoi_duyet_id`         | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `yeu_cau_hoan_tien`       | `nguoi_yeu_cau_id`       | `nhan_vien`          | 0..1 – n (cho phép NULL) |
| `yeu_cau_hoan_tien`       | `thanh_toan_id`          | `thanh_toan`         | 0..1 – n (cho phép NULL) |

</details>

---

## 7. Phụ lục cập nhật hoàn thiện (28/12/2026 — PR `#101`–`#111`)

Sau đợt bàn giao R12, hệ thống được hoàn thiện thêm 4 migration (tổng **29 migration**) cùng các cải tiến nghiệp vụ, bảo mật và trải nghiệm người dùng sau:

1. **Định danh thương hiệu & giao diện công khai (`PR #101`, `#103`, `#106`, `#109`, `#110`):**
   - Áp dụng nhận diện **Fastfield**, font `Inter`, ảnh cơ sở vật chất WebP, Banner Carousel khuyến mãi/giải đấu ở Hero và Carousel đánh giá khách hàng trên trang chủ.
   - Lưới lịch trống kiểu nối liền mạch (chọn mặc định 1 ô 30 phút, bấm lại để bỏ chọn, mốc giờ trên vạch dọc, hỗ trợ chọn trước sân từ `/san`).
   - Đơn giản hóa trang `/giai-dau` thành danh sách công khai kèm hộp thoại **Liên hệ trung tâm** để đăng ký tham gia trực tiếp.
2. **Đặt nhiều khung giờ không liên tiếp & Khách vãng lai đặt nhanh online (`PR #105`, `#107`):**
   - Migration `20261228093000_pr5_multi_slot_booking.sql`: thêm cột `nhom_dat_id` trên `luot_dat` và RPC nguyên tử `dat_nhieu_khung_gio` (tối đa 10 khoảng/đơn, thanh toán gộp 1 lần).
   - Migration `20261228103000_pr6_guest_online_booking.sql`: thêm `access_token` trên `luot_dat` cùng RPC `dat_san_khach_vang_lai_online` (trả trước 100%) và `gan_luot_dat_vang_lai_vao_tai_khoan` (gắn đơn vào tài khoản mới đăng ký).
3. **Siết chặt phân quyền, ca làm & kiểm soát thao tác (`PR #102`, `#104`, `#108`, `#110`, `#111`):**
   - Migration `20261228065816_pr4_rbac_tournament_voucher_fixes.sql`: tách biệt quyền tạo/duyệt yêu cầu vật tư, chặn gán lịch giải đấu vào sân đang bảo trì, hỗ trợ voucher không giới hạn mức trần.
   - Lễ tân bắt buộc **mở ca làm** trước khi đặt tại quầy/thu tiền và nhận cảnh báo chốt ca khi đăng xuất; bổ sung popup xác nhận (`ConfirmDialog`) cho toàn bộ thao tác nhạy cảm (hủy/dời/gia hạn lượt, check-out, chốt ca, xử lý sự cố, xóa dữ liệu, đăng xuất cho mọi vai trò).
   - Bổ sung thanh tìm kiếm không dấu (`ListSearchBar`) cho 7 danh sách dài và checkbox **Ghi nhớ tôi** (hỗ trợ session cookie `ff_session_only`).
4. **Quy trình sự cố, báo hỏng dụng cụ & Đính kèm ảnh (`PR #110`, `#111`):**
   - Migration `20261228131124_pr10_image_attachments.sql`: tạo Supabase Storage bucket `minh-chung` (JPG/PNG/WebP, ≤ 5 MB, RLS theo `auth.uid()`) và cột `anh_dinh_kem text[]` (ràng buộc ≤ 5 ảnh) cho `phan_hoi_danh_gia`, `su_co`, `phieu_bao_hong_tai_san`.
   - Khách báo sự cố sân không cần tự chọn mức độ — Lễ tân/Chủ trung tâm phân loại mức độ và quyết định chặn sân khi xác nhận.
   - Mở quyền báo hư hỏng/mất dụng cụ cho **Lễ tân** ngay trên trang Hóa đơn (`/le-tan/hoa-don/[maDat]`) và cho **Khách hàng** gửi báo cáo kèm ảnh từ Chi tiết lượt đặt (`/dat-san/[maDat]`).

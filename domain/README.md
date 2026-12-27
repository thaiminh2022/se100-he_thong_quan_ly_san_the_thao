# domain/ – Lớp miền (quy tắc nghiệp vụ)

Mọi quy tắc nghiệp vụ trong `docs/dac-ta.md` mục 6 nằm ở đây, dưới dạng lớp TypeScript thuần:
không import React, Next.js hay Supabase. Nhờ vậy:

- kiểm thử đơn vị nhanh bằng Vitest mà không cần cơ sở dữ liệu (`npm test`);
- biểu đồ lớp trong báo cáo SE100 khớp trực tiếp với mã nguồn.

## Danh sách mô-đun

| File                     | Lớp / Hàm chính                                                                                 | Nghiệp vụ / Đặc tả                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `bang-gia.ts`            | `BangGia`, `DongGia`, `LoaiNgay`                                                                | Tính tiền sân theo khung giờ & loại ngày                            |
| `bao-cao.ts`             | `BaoCao`, `KetQuaBaoCaoKy`, `KetQuaDongTien`                                                    | Doanh thu, công suất, đối chiếu dòng tiền (F1–F6)                   |
| `ca-lam.ts`              | `CaLam`, `KetQuaDoiSoatCa`                                                                      | Mở/chốt ca, đối soát tiền mặt (D5, F4)                              |
| `chien-luoc-giam-gia.ts` | `ChienLuocGiamGia`, `GiamGiaTheoSoTien`, `GiamGiaTheoPhanTram`, `taoChienLuocGiamGia`           | Strategy Pattern (đa hình OOP) cho giảm giá (mục 6.3, mục 7)        |
| `chinh-sach-huy.ts`      | `ChinhSachHuy`, `KetQuaHuy`                                                                     | Tính phí hủy và hoàn cọc (C4, mục 6.5)                              |
| `den-bu-dung-cu.ts`      | `DenBuDungCu`, `MucDoHuHong`                                                                    | Khấu hao và đề xuất đền bù dụng cụ (E5)                             |
| `hoa-don.ts`             | `HoaDon`, `DongDichVu`, `PhiPhatSinh`, `GiaoDichThanhToan`                                      | Công thức hóa đơn gộp & trạng thái thanh toán (D3, D4, mục 6.3–6.4) |
| `hoi-vien.ts`            | `HoiVien`, `HangHoiVien`, `ThongTinVoucher`                                                     | Điểm tích lũy, hạng hội viên & voucher                              |
| `kho.ts`                 | `Kho`, `MatHangKho`, `PhieuKho`                                                                 | Nhập/xuất/cho thuê/báo hỏng, tồn không âm (E2–E5)                   |
| `luot-dat.ts`            | `LuotDat`, `TrangThaiLuotDat`                                                                   | Máy trạng thái lượt đặt (chống nhảy sai)                            |
| `phu-phi-qua-gio.ts`     | `PhuPhiQuaGio`, `KetQuaPhuPhiQuaGio`                                                            | Đề xuất phụ phí quá giờ (mục 6.1)                                   |
| `su-co.ts`               | `QuanLySuCoSan`, `TicketSuCo`                                                                   | Ticket sự cố & khóa bảo trì sân (G2, G3)                            |
| `tham-so.ts`             | `DANH_MUC_THAM_SO`, `kiemTraGiaTriThamSo`, `kiemTraRangBuocCheoThamSo`, `taoBanGhiDongBoThamSo` | Kiểm tra & đồng bộ cấu hình 20 tham số (mục 6.1)                    |

## Quan hệ đa hình Strategy (giảm giá hóa đơn)

```mermaid
classDiagram
    class HoaDon {
        +tienSan: number
        +cocDungCu: number
        +themGiamGia(giamGia: GiamGia)
        +themChienLuocGiamGia(chienLuoc: ChienLuocGiamGia)
        +tongGiamGia: number
        +tongPhaiTra: number
    }
    class ChienLuocGiamGia {
        <<interface>>
        +ma?: string
        +tinhSoTienGiam(truocGiam: number): number
        +moTa(): string
    }
    class GiamGiaTheoSoTien {
        +soTien: number
        +tinhSoTienGiam(truocGiam: number): number
        +moTa(): string
    }
    class GiamGiaTheoPhanTram {
        +phanTram: number
        +toiDa?: number
        +tinhSoTienGiam(truocGiam: number): number
        +moTa(): string
    }
    HoaDon o-- "*" ChienLuocGiamGia
    ChienLuocGiamGia <|.. GiamGiaTheoSoTien
    ChienLuocGiamGia <|.. GiamGiaTheoPhanTram
```

## Quy ước

- Mỗi file đều có file test đặt cạnh nó (`<ten>.test.ts`).
- Tiền là số nguyên VNĐ (`number`, không dùng số thực).
- Thời gian là `Date` (lưu `timestamptz`, hiển thị `Asia/Ho_Chi_Minh`).
- Supabase giữ các ràng buộc cứng (exclusion constraint chống trùng lịch, unique mã giao dịch, bảng thanh toán & nhật ký chỉ thêm) làm lưới an toàn cuối cùng; quy tắc nghiệp vụ phải nằm và được test trong thư mục này trước.

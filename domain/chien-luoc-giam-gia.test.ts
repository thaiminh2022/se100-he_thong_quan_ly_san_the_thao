import { describe, expect, it } from "vitest";
import {
  GiamGiaTheoPhanTram,
  GiamGiaTheoSoTien,
  taoChienLuocGiamGia,
  type ChienLuocGiamGia,
} from "./chien-luoc-giam-gia";
import { HoaDon } from "./hoa-don";

describe("ChienLuocGiamGia (Strategy OOP)", () => {
  it("tính giảm theo số tiền cố định và chặn không vượt tổng trước giảm", () => {
    const chienLuoc = new GiamGiaTheoSoTien(50_000, "GIAM50K");
    expect(chienLuoc.tinhSoTienGiam(200_000)).toBe(50_000);
    expect(chienLuoc.tinhSoTienGiam(30_000)).toBe(30_000);
    expect(chienLuoc.tinhSoTienGiam(0)).toBe(0);
    expect(chienLuoc.moTa()).toContain("GIAM50K");
  });

  it("tính giảm theo phần trăm làm tròn VNĐ nguyên và áp dụng mức tối đa", () => {
    const khongTran = new GiamGiaTheoPhanTram(15);
    expect(khongTran.tinhSoTienGiam(199_999)).toBe(30_000);

    const coTran = new GiamGiaTheoPhanTram(25, 40_000, "VIP25");
    expect(coTran.tinhSoTienGiam(200_000)).toBe(40_000);
    expect(coTran.tinhSoTienGiam(100_000)).toBe(25_000);
    expect(coTran.moTa()).toContain("tối đa 40000đ");
  });

  it("từ chối tham số không hợp lệ (số âm, số thực, phần trăm ngoài 0–100)", () => {
    expect(() => new GiamGiaTheoSoTien(-1000)).toThrow(/số tiền giảm giá/i);
    expect(() => new GiamGiaTheoSoTien(100.5)).toThrow(/số tiền giảm giá/i);
    expect(() => new GiamGiaTheoPhanTram(-5)).toThrow(/phần trăm/i);
    expect(() => new GiamGiaTheoPhanTram(101)).toThrow(/phần trăm/i);
    expect(() => new GiamGiaTheoPhanTram(Number.NaN)).toThrow(/phần trăm/i);
    expect(() => new GiamGiaTheoPhanTram(10, -1)).toThrow(/mức giảm tối đa/i);
    expect(() => new GiamGiaTheoSoTien(10_000).tinhSoTienGiam(-5)).toThrow(/trước giảm/i);
  });

  it("taoChienLuocGiamGia khởi tạo đúng lớp con theo loại dữ liệu", () => {
    expect(taoChienLuocGiamGia({ loai: "so_tien", soTien: 20_000 })).toBeInstanceOf(
      GiamGiaTheoSoTien,
    );
    expect(taoChienLuocGiamGia({ loai: "phan_tram", phanTram: 10 })).toBeInstanceOf(
      GiamGiaTheoPhanTram,
    );
  });

  it("cho phép cắm thêm chiến lược giảm giá tùy biến vào HoaDon mà không sửa lớp HoaDon", () => {
    const giamTheoBac: ChienLuocGiamGia = {
      ma: "BAC-DON-LON",
      tinhSoTienGiam: (truocGiam) => (truocGiam >= 300_000 ? 45_000 : 10_000),
      moTa: () => "Giảm theo bậc hóa đơn",
    };

    const hoaDon = new HoaDon({ tienSan: 320_000 });
    hoaDon.themChienLuocGiamGia(giamTheoBac);

    expect(hoaDon.cacChienLuocGiamGia).toHaveLength(1);
    expect(hoaDon.tongGiamGia).toBe(45_000);
    expect(hoaDon.tongPhaiTra).toBe(275_000);
  });
});

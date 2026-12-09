import { describe, expect, it } from "vitest";
import { HoaDon, type DauVaoHoaDon } from "./hoa-don";

const taoHoaDon = (ghiDe: Partial<DauVaoHoaDon> = {}) =>
  new HoaDon({
    tienSan: 200_000,
    ...ghiDe,
  });

describe("HoaDon", () => {
  it("T8: hóa đơn gộp có sân, 2 nước, 1 vợt thuê, cọc đã trả và 1 voucher tính đúng công thức mục 6.3", () => {
    const hoaDon = new HoaDon({
      tienSan: 200_000,
      cacDichVu: [
        { ten: "Nước suối", loai: "fb", soLuong: 2, donGia: 15_000 },
        { ten: "Thuê vợt cầu lông", loai: "thue_dung_cu", soLuong: 1, donGia: 40_000 },
      ],
      cacPhiPhatSinh: [{ moTa: "Phụ phí quá giờ", soTien: 30_000 }],
      cacGiamGia: [{ ma: "GIAM20K", loai: "so_tien", soTien: 20_000 }],
      cacGiaoDich: [{ loai: "thu", trangThai: "thanh_cong", soTien: 60_000 }],
    });

    // Tổng dịch vụ = 2*15_000 + 1*40_000 = 70_000
    // Tổng phải trả = 200_000 + 70_000 + 30_000 - 20_000 = 280_000
    // Còn phải thu = 280_000 - (60_000 - 0) = 220_000
    expect(hoaDon.tongDichVu).toBe(70_000);
    expect(hoaDon.tongPhiPhatSinh).toBe(30_000);
    expect(hoaDon.tongGiamGia).toBe(20_000);
    expect(hoaDon.tongPhaiTra).toBe(280_000);
    expect(hoaDon.conPhaiThu).toBe(220_000);
    expect(hoaDon.tienCanHoan).toBe(0);
    expect(hoaDon.trangThaiThanhToan).toBe("thu_mot_phan");
  });

  it("cọc dụng cụ tách riêng, không tính vào doanh thu thuê và không cộng vào tổng phải trả", () => {
    const hoaDon = taoHoaDon({
      tienSan: 150_000,
      cacDichVu: [{ ten: "Thuê vợt pickleball", loai: "thue_dung_cu", soLuong: 1, donGia: 50_000 }],
      cocDungCu: 200_000,
    });

    expect(hoaDon.cocDungCu).toBe(200_000);
    expect(hoaDon.tongDichVu).toBe(50_000);
    expect(hoaDon.tongPhaiTra).toBe(200_000);
    expect(hoaDon.conPhaiThu).toBe(200_000);
  });

  it("còn phải thu = tổng phải trả - (thu thành công - hoàn thành công) và bỏ qua giao dịch chưa thành công", () => {
    const hoaDon = taoHoaDon({
      tienSan: 200_000,
      cacGiaoDich: [
        { loai: "thu", trangThai: "thanh_cong", soTien: 150_000 },
        { loai: "thu", trangThai: "cho_xu_ly", soTien: 50_000 },
        { loai: "thu", trangThai: "that_bai", soTien: 100_000 },
        { loai: "hoan", trangThai: "thanh_cong", soTien: 30_000 },
        { loai: "hoan", trangThai: "cho_xu_ly", soTien: 20_000 },
      ],
    });

    // Thu ròng = 150_000 - 30_000 = 120_000 => Còn phải thu = 200_000 - 120_000 = 80_000
    expect(hoaDon.tongThuThanhCong).toBe(150_000);
    expect(hoaDon.tongHoanThanhCong).toBe(30_000);
    expect(hoaDon.conPhaiThu).toBe(80_000);
    expect(hoaDon.tienCanHoan).toBe(0);
    expect(hoaDon.trangThaiThanhToan).toBe("thu_mot_phan");
  });

  it("khi còn phải thu âm thì ghi nhận là tiền cần hoàn và trạng thái Chờ hoàn", () => {
    const hoaDon = taoHoaDon({
      tienSan: 100_000,
      cacGiamGia: [{ loai: "so_tien", soTien: 40_000 }],
      cacGiaoDich: [{ loai: "thu", trangThai: "thanh_cong", soTien: 100_000 }],
    });

    // Tổng phải trả = 60_000, đã thu 100_000 => Còn phải thu = -40_000 => Cần hoàn 40_000
    expect(hoaDon.tongPhaiTra).toBe(60_000);
    expect(hoaDon.conPhaiThu).toBe(-40_000);
    expect(hoaDon.tienCanHoan).toBe(40_000);
    expect(hoaDon.trangThaiThanhToan).toBe("cho_hoan");

    // Sau khi hoàn đủ 40_000
    hoaDon.ghiNhanGiaoDich({ loai: "hoan", trangThai: "thanh_cong", soTien: 40_000 });
    expect(hoaDon.conPhaiThu).toBe(0);
    expect(hoaDon.tienCanHoan).toBe(0);
    expect(hoaDon.trangThaiThanhToan).toBe("da_thu_du");
  });

  it("hoàn toàn bộ tiền đã thu cho hóa đơn 0 đồng chuyển trạng thái Đã hoàn", () => {
    const hoaDon = taoHoaDon({
      tienSan: 0,
      cacGiaoDich: [
        { loai: "thu", trangThai: "thanh_cong", soTien: 60_000 },
        { loai: "hoan", trangThai: "thanh_cong", soTien: 60_000 },
      ],
    });

    expect(hoaDon.conPhaiThu).toBe(0);
    expect(hoaDon.tienCanHoan).toBe(0);
    expect(hoaDon.trangThaiThanhToan).toBe("da_hoan");
  });

  it("hỗ trợ giảm giá theo phần trăm (có giới hạn tối đa) và không làm tổng phải trả âm", () => {
    const hoaDonPhanTram = taoHoaDon({
      tienSan: 200_000,
      cacGiamGia: [{ ma: "VIP20", loai: "phan_tram", phanTram: 20, toiDa: 30_000 }],
    });
    expect(hoaDonPhanTram.tongGiamGia).toBe(30_000);
    expect(hoaDonPhanTram.tongPhaiTra).toBe(170_000);

    const hoaDonGiamVuot = taoHoaDon({
      tienSan: 100_000,
      cacGiamGia: [{ ma: "FREE", loai: "so_tien", soTien: 250_000 }],
    });
    expect(hoaDonGiamVuot.tongGiamGia).toBe(100_000);
    expect(hoaDonGiamVuot.tongPhaiTra).toBe(0);
  });

  it("từ chối dữ liệu tiền tệ, số lượng, phần trăm hoặc hoàn tiền không hợp lệ", () => {
    expect(() => taoHoaDon({ tienSan: -1 })).toThrow(/tiền sân/i);
    expect(() => taoHoaDon({ tienSan: 100.5 })).toThrow(/tiền sân/i);
    expect(() => taoHoaDon({ cocDungCu: -10_000 })).toThrow(/cọc dụng cụ/i);
    expect(() =>
      taoHoaDon({
        cacDichVu: [{ ten: "Nước", loai: "fb", soLuong: 0, donGia: 10_000 }],
      }),
    ).toThrow(/số lượng/i);
    expect(() =>
      taoHoaDon({
        cacDichVu: [{ ten: "Nước", loai: "fb", soLuong: 1, donGia: -5_000 }],
      }),
    ).toThrow(/đơn giá/i);
    expect(() =>
      taoHoaDon({
        cacGiamGia: [{ loai: "phan_tram", phanTram: 120 }],
      }),
    ).toThrow(/phần trăm/i);
    expect(() =>
      taoHoaDon({
        cacGiaoDich: [
          { loai: "thu", trangThai: "thanh_cong", soTien: 50_000 },
          { loai: "hoan", trangThai: "thanh_cong", soTien: 60_000 },
        ],
      }),
    ).toThrow(/vượt quá/i);
  });
});

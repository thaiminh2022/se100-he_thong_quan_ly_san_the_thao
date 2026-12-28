import { describe, expect, it } from "vitest";
import { HoiVien, type ThongTinVoucher } from "./hoi-vien";

const VOUCHER_MAU: ThongTinVoucher = {
  maVoucher: "VANG20",
  loaiGiam: "phan_tram",
  giaTri: 20,
  giamToiDa: 50_000,
  donToiThieu: 150_000,
  hangToiThieu: "dong",
  soLuotToiDa: 100,
  daDung: 10,
  hieuLucTu: "2026-12-01",
  hetHanTu: "2026-12-31",
  trangThai: "da_duyet",
};

describe("HoiVien", () => {
  const hv = new HoiVien();

  it("xác định đúng hạng Thường / Đồng / Bạc / Vàng theo ngưỡng điểm", () => {
    expect(hv.xacDinhHang(0)).toBe("thuong");
    expect(hv.xacDinhHang(99)).toBe("thuong");
    expect(hv.xacDinhHang(100)).toBe("dong");
    expect(hv.xacDinhHang(499)).toBe("dong");
    expect(hv.xacDinhHang(500)).toBe("bac");
    expect(hv.xacDinhHang(1500)).toBe("vang");
  });

  it("tính điểm tích lũy theo số tiền VNĐ nguyên", () => {
    expect(hv.tinhDiemTichLuy(245_000)).toBe(24);
    expect(hv.tinhDiemTichLuy(9_999)).toBe(0);
  });

  it("tính giảm giá voucher hợp lệ có trần giảm tối đa và chặn hết hạn / thiếu hạng", () => {
    const hopLe = hv.tinhGiamGiaVoucher({
      voucher: VOUCHER_MAU,
      tongTruocGiam: 400_000,
      hangKhachHang: "bac",
      ngayHienTaiYYYYMMDD: "2026-12-15",
    });
    expect(hopLe).toEqual({ ok: true, soTienGiam: 50_000 });

    const hetHan = hv.tinhGiamGiaVoucher({
      voucher: VOUCHER_MAU,
      tongTruocGiam: 400_000,
      hangKhachHang: "bac",
      ngayHienTaiYYYYMMDD: "2026-12-31",
    });
    expect(hetHan.ok).toBe(false);

    const thieuHang = hv.tinhGiamGiaVoucher({
      voucher: VOUCHER_MAU,
      tongTruocGiam: 400_000,
      hangKhachHang: "thuong",
      ngayHienTaiYYYYMMDD: "2026-12-15",
    });
    expect(thieuHang.ok).toBe(false);
  });

  it("hỗ trợ checklist đối tượng áp dụng linh hoạt gồm cả khách vãng lai", () => {
    const voucherVangLai: ThongTinVoucher = {
      ...VOUCHER_MAU,
      hangApDung: ["khach_vang_lai", "vang"],
      giamToiDa: null,
    };

    expect(
      hv.tinhGiamGiaVoucher({
        voucher: voucherVangLai,
        tongTruocGiam: 400_000,
        hangKhachHang: "khach_vang_lai",
        ngayHienTaiYYYYMMDD: "2026-12-15",
      }),
    ).toEqual({ ok: true, soTienGiam: 80_000 });

    expect(
      hv.tinhGiamGiaVoucher({
        voucher: voucherVangLai,
        tongTruocGiam: 400_000,
        hangKhachHang: "bac",
        ngayHienTaiYYYYMMDD: "2026-12-15",
      }).ok,
    ).toBe(false);
  });
});

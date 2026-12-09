import { describe, expect, it } from "vitest";
import { ChinhSachHuy } from "./chinh-sach-huy";

const gio = (ngay: string, hhmm: string) => new Date(`${ngay}T${hhmm}:00+07:00`);

describe("ChinhSachHuy", () => {
  const chinhSach = new ChinhSachHuy();

  it("T6: hủy trước >= 24 giờ hoàn toàn bộ cọc, phí hủy bằng 0", () => {
    // Hủy trước 25 giờ
    const truoc25Gio = chinhSach.tinhKetQuaHuy({
      gioBatDau: gio("2026-12-12", "18:00"),
      thoiDiemHuy: gio("2026-12-11", "17:00"),
      tienCocDaThu: 60_000,
    });
    expect(truoc25Gio).toEqual({
      duocHoanCoc: true,
      phiHuy: 0,
      tienHoan: 60_000,
    });

    // Đúng ranh giới 24 giờ
    const dung24Gio = chinhSach.tinhKetQuaHuy({
      gioBatDau: gio("2026-12-12", "18:00"),
      thoiDiemHuy: gio("2026-12-11", "18:00"),
      tienCocDaThu: 60_000,
    });
    expect(dung24Gio).toEqual({
      duocHoanCoc: true,
      phiHuy: 0,
      tienHoan: 60_000,
    });
  });

  it("T6: hủy muộn (< 24 giờ) mất cọc", () => {
    const huyMuon = chinhSach.tinhKetQuaHuy({
      gioBatDau: gio("2026-12-12", "18:00"),
      thoiDiemHuy: gio("2026-12-11", "18:01"),
      tienCocDaThu: 60_000,
    });
    expect(huyMuon).toEqual({
      duocHoanCoc: false,
      phiHuy: 60_000,
      tienHoan: 0,
    });
  });

  it("vắng mặt mất cọc bất kể thời điểm xử lý", () => {
    const vangMat = chinhSach.tinhKetQuaHuy({
      gioBatDau: gio("2026-12-12", "18:00"),
      thoiDiemHuy: gio("2026-12-12", "18:16"),
      tienCocDaThu: 60_000,
      loai: "vang_mat",
    });
    expect(vangMat).toEqual({
      duocHoanCoc: false,
      phiHuy: 60_000,
      tienHoan: 0,
    });
  });

  it("khách trả trước nhiều hơn cọc yêu cầu rồi hủy muộn: phí hủy bằng cọc yêu cầu, hoàn phần dư", () => {
    const ketQua = chinhSach.tinhKetQuaHuy({
      gioBatDau: gio("2026-12-12", "18:00"),
      thoiDiemHuy: gio("2026-12-12", "10:00"),
      tienCocDaThu: 200_000,
      tienCocYeuCau: 60_000,
    });
    expect(ketQua).toEqual({
      duocHoanCoc: false,
      phiHuy: 60_000,
      tienHoan: 140_000,
    });
  });

  it("hỗ trợ cấu hình mốc giờ hủy miễn phí khác mặc định", () => {
    const chinhSach12Gio = new ChinhSachHuy({ gioHuyMienPhi: 12 });
    const ketQua = chinhSach12Gio.tinhKetQuaHuy({
      gioBatDau: gio("2026-12-12", "18:00"),
      thoiDiemHuy: gio("2026-12-12", "06:00"),
      tienCocDaThu: 60_000,
    });
    expect(ketQua).toEqual({
      duocHoanCoc: true,
      phiHuy: 0,
      tienHoan: 60_000,
    });
  });

  it("từ chối tham số không hợp lệ", () => {
    expect(() => new ChinhSachHuy({ gioHuyMienPhi: -1 })).toThrow(/giờ hủy miễn phí/i);
    expect(() =>
      chinhSach.tinhKetQuaHuy({
        gioBatDau: gio("2026-12-12", "18:00"),
        thoiDiemHuy: gio("2026-12-11", "18:00"),
        tienCocDaThu: -100,
      }),
    ).toThrow(/tiền cọc/i);
    expect(() =>
      chinhSach.tinhKetQuaHuy({
        gioBatDau: gio("2026-12-12", "18:00"),
        thoiDiemHuy: gio("2026-12-11", "18:00"),
        tienCocDaThu: 60_000.5,
      }),
    ).toThrow(/tiền cọc/i);
  });
});

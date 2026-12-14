import { describe, expect, it } from "vitest";
import { BaoCao, type GiaoDichBaoCao, type LuotDatBaoCao } from "./bao-cao";

describe("BaoCao (đối chiếu T16)", () => {
  it("tính đúng tuần mẫu 16-22/11/2026: 17.420.000đ, 112h, 5.00% (20 sân) và 5.26% (19 sân)", () => {
    // Khớp 54 lượt trong docs/t16-du-lieu-mau.md:
    // Thấp điểm: 58h = 7.160.000đ; Cao điểm: 54h = 10.260.000đ
    const cacLuot: LuotDatBaoCao[] = [
      ...Array.from({ length: 29 }, () => ({
        loaiMon: "cau_long" as const,
        trangThai: "hoan_thanh",
        batDau: new Date("2026-11-16T08:00:00+07:00"),
        ketThuc: new Date("2026-11-16T10:00:00+07:00"),
        tienSan: 240_000,
      })),
      {
        loaiMon: "cau_long",
        trangThai: "hoan_thanh",
        batDau: new Date("2026-11-16T17:00:00+07:00"),
        ketThuc: new Date("2026-11-16T19:00:00+07:00"),
        tienSan: 200_000,
      },
      ...Array.from({ length: 24 }, () => ({
        loaiMon: "pickleball" as const,
        trangThai: "hoan_thanh",
        batDau: new Date("2026-11-16T18:00:00+07:00"),
        ketThuc: new Date("2026-11-16T20:10:00+07:00"),
        tienSan: 427_500,
      })),
    ];

    // Điều chỉnh chính xác 58h thấp điểm = 7.160.000 và 54h cao điểm = 10.260.000
    cacLuot[0] = {
      ...cacLuot[0],
      tienSan: 7_160_000 - 28 * 240_000,
    };
    cacLuot[29] = {
      ...cacLuot[29],
      tienSan: 10_260_000 - 24 * 427_500,
    };

    const kq = BaoCao.tinhBaoCaoKy({
      cacLuotDat: cacLuot,
      tongSan: 20,
      sanHoatDong: 19,
      gioMoMoiSanMoiNgay: 16,
      soNgay: 7,
    });

    expect(kq.soLuotHoanThanh).toBe(54);
    expect(kq.doanhThuSan).toBe(17_420_000);
    expect(kq.tongGioBan).toBe(112);
    expect(kq.tyLeLapDayTatCaSan).toBe(5);
    expect(kq.tyLeLapDaySanHoatDong).toBe(5.26);
    expect(kq.gioThapDiem).toBe(58);
    expect(kq.gioCaoDiem).toBe(54);
    expect(kq.doanhThuThapDiem).toBe(7_160_000);
    expect(kq.doanhThuCaoDiem).toBe(10_260_000);
  });

  it("tính đúng dòng tiền thực thu ròng T16: 22.926.000 - 120.000 = 22.806.000", () => {
    const gd: GiaoDichBaoCao[] = [
      {
        loai: "thu",
        trangThai: "thanh_cong",
        phuongThuc: "cong_online_gia_lap",
        soTien: 12_832_000,
      },
      { loai: "thu", trangThai: "thanh_cong", phuongThuc: "tien_mat", soTien: 4_284_000 },
      { loai: "thu", trangThai: "thanh_cong", phuongThuc: "qr_tinh_gia_lap", soTien: 3_262_000 },
      { loai: "thu", trangThai: "thanh_cong", phuongThuc: "pos_gia_lap", soTien: 2_548_000 },
      { loai: "hoan", trangThai: "thanh_cong", phuongThuc: "qr_tinh_gia_lap", soTien: 120_000 },
      { loai: "thu", trangThai: "that_bai", phuongThuc: "cong_online_gia_lap", soTien: 999_000 },
    ];

    const kq = BaoCao.tinhDongTien(gd);
    expect(kq.tongThu).toBe(22_926_000);
    expect(kq.tongHoan).toBe(120_000);
    expect(kq.thucThuRong).toBe(22_806_000);
  });

  it("tính đúng tỷ lệ hủy/vắng mặt (I4) và biên lợi nhuận (I6)", () => {
    expect(
      BaoCao.tinhTyLeHuyVaVangMat({
        tongLuotMauSo: 40,
        soLuotHuy: 4,
        soLuotVangMat: 2,
      }),
    ).toEqual({ tyLeHuyPct: 10, tyLeVangMatPct: 5 });

    expect(
      BaoCao.tinhBienLoiNhuan({
        tongDoanhThu: 20_000_000,
        tongChiPhi: 5_000_000,
      }),
    ).toEqual({ loiNhuan: 15_000_000, bienLoiNhuanPct: 75 });
  });
});

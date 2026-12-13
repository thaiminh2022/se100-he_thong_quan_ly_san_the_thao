import { describe, expect, it } from "vitest";
import {
  conHieuLucGiuCho,
  kiemTraKhoangSlotTrong,
  tinhDuToanDatSan,
  tinhTrangThaiSlot,
} from "./tinh-toan-lich";
import {
  type BangGiaItem,
  type LichGiuChoItem,
  type SanItem,
  type ThamSoDatSan,
  laNgayHopLeYYYYMMDD,
  taoMocThoiGianVN,
} from "./types";

const SAN_TRONG: SanItem = {
  id: "san-1",
  ma_san: "CL-01",
  ten_san: "Sân Cầu lông 01",
  loai_mon: "cau_long",
  suc_chua: 4,
  vi_tri: "Nhà A - Tầng 1",
  trang_thai: "trong",
  dem_ve_sinh_phut: 0,
  ghi_chu: null,
};

const SAN_BAO_TRI: SanItem = {
  ...SAN_TRONG,
  id: "san-10",
  ma_san: "CL-10",
  trang_thai: "bao_tri",
};

const THAM_SO: ThamSoDatSan = {
  buocThoiGianPhut: 30,
  thoiGianGiuChoPhut: 10,
  tyLeCocToiThieu: 30,
  datTruocToiDaNgay: 30,
  gioHuyMienPhi: 24,
  phienBanDieuKhoan: "v1.0-2026-12-01",
};

const BANG_GIA_CL: readonly BangGiaItem[] = [
  {
    id: "bg-1",
    ma_bang_gia: "BG-CL-THUONG-TD",
    loai_mon: "cau_long",
    loai_ngay: "thuong",
    tu_phut: 360,
    den_phut: 1020,
    don_gia_gio: 80000,
    hieu_luc_tu: "2026-01-01",
    het_han_tu: null,
  },
  {
    id: "bg-2",
    ma_bang_gia: "BG-CL-THUONG-CD",
    loai_mon: "cau_long",
    loai_ngay: "thuong",
    tu_phut: 1020,
    den_phut: 1320,
    don_gia_gio: 120000,
    hieu_luc_tu: "2026-01-01",
    het_han_tu: null,
  },
];

describe("tinh-toan-lich", () => {
  it("bỏ qua giữ chỗ cho_coc đã hết hạn và hiển thị Trống", () => {
    const ngay = "2026-12-15";
    const nowMs = taoMocThoiGianVN(ngay, 540).getTime(); // 09:00
    const lichHetHan: LichGiuChoItem = {
      id: "lich-1",
      san_id: SAN_TRONG.id,
      bat_dau: taoMocThoiGianVN(ngay, 600).toISOString(), // 10:00
      ket_thuc: taoMocThoiGianVN(ngay, 660).toISOString(), // 11:00
      trang_thai: "cho_coc",
      het_han_giu_cho: new Date(nowMs - 1000).toISOString(),
    };

    expect(conHieuLucGiuCho(lichHetHan, nowMs)).toBe(false);
    expect(
      tinhTrangThaiSlot({
        san: SAN_TRONG,
        lichCuaSan: [lichHetHan],
        slotBatDauMs: taoMocThoiGianVN(ngay, 600).getTime(),
        slotKetThucMs: taoMocThoiGianVN(ngay, 630).getTime(),
        nowMs,
      }),
    ).toBe("trong");
  });

  it("nhận diện đúng trạng thái Đang giữ chỗ, Đã đặt và Bảo trì", () => {
    const ngay = "2026-12-15";
    const nowMs = taoMocThoiGianVN(ngay, 540).getTime();
    const lichGiuCho: LichGiuChoItem = {
      id: "lich-2",
      san_id: SAN_TRONG.id,
      bat_dau: taoMocThoiGianVN(ngay, 600).toISOString(),
      ket_thuc: taoMocThoiGianVN(ngay, 660).toISOString(),
      trang_thai: "cho_coc",
      het_han_giu_cho: new Date(nowMs + 5 * 60_000).toISOString(),
    };
    const lichDaDat: LichGiuChoItem = {
      id: "lich-3",
      san_id: SAN_TRONG.id,
      bat_dau: taoMocThoiGianVN(ngay, 720).toISOString(),
      ket_thuc: taoMocThoiGianVN(ngay, 780).toISOString(),
      trang_thai: "da_xac_nhan",
      het_han_giu_cho: null,
    };

    expect(
      tinhTrangThaiSlot({
        san: SAN_TRONG,
        lichCuaSan: [lichGiuCho, lichDaDat],
        slotBatDauMs: taoMocThoiGianVN(ngay, 600).getTime(),
        slotKetThucMs: taoMocThoiGianVN(ngay, 630).getTime(),
        nowMs,
      }),
    ).toBe("dang_giu_cho");

    expect(
      tinhTrangThaiSlot({
        san: SAN_TRONG,
        lichCuaSan: [lichGiuCho, lichDaDat],
        slotBatDauMs: taoMocThoiGianVN(ngay, 720).getTime(),
        slotKetThucMs: taoMocThoiGianVN(ngay, 750).getTime(),
        nowMs,
      }),
    ).toBe("da_dat");

    expect(
      tinhTrangThaiSlot({
        san: SAN_BAO_TRI,
        lichCuaSan: [],
        slotBatDauMs: taoMocThoiGianVN(ngay, 600).getTime(),
        slotKetThucMs: taoMocThoiGianVN(ngay, 630).getTime(),
        nowMs,
      }),
    ).toBe("bao_tri");

    expect(
      kiemTraKhoangSlotTrong({
        san: SAN_TRONG,
        lichCuaSan: [lichGiuCho],
        ngayYYYYMMDD: ngay,
        tuPhut: 570,
        denPhut: 630,
        buocPhut: 30,
        nowMs,
      }),
    ).toBe(false);
  });

  it("tính tiền sân giao giữa giờ thấp điểm & cao điểm và cọc 30% qua BangGia/ChinhSachHuy", () => {
    const ngay = "2026-12-15"; // Thứ Ba -> thuong
    const nowMs = taoMocThoiGianVN("2026-12-13", 600).getTime();
    // 16:30 (990) -> 17:30 (1050): 30 phút 80.000/h (40.000) + 30 phút 120.000/h (60.000) = 100.000
    const ketQua = tinhDuToanDatSan({
      loaiMon: "cau_long",
      bangGia: BANG_GIA_CL,
      ngayLe: [],
      thamSo: THAM_SO,
      ngayYYYYMMDD: ngay,
      tuPhut: 990,
      denPhut: 1050,
      nowMs,
    });

    expect(ketQua.ok).toBe(true);
    if (ketQua.ok) {
      expect(ketQua.loaiNgay).toBe("thuong");
      expect(ketQua.tienSan).toBe(100000);
      expect(ketQua.tienCocYeuCau).toBe(30000);
      expect(ketQua.huySom.duocHoanCoc).toBe(true);
      expect(ketQua.huySom.tienHoan).toBe(30000);
      expect(ketQua.huyMuon.duocHoanCoc).toBe(false);
      expect(ketQua.huyMuon.phiHuy).toBe(30000);
      expect(ketQua.daQuaMocHuyMienPhi).toBe(false);
    }
  });

  it("từ chối ngày không có thật như 2026-02-30", () => {
    expect(laNgayHopLeYYYYMMDD("2026-02-30")).toBe(false);
    expect(laNgayHopLeYYYYMMDD("2026-02-28")).toBe(true);
    expect(laNgayHopLeYYYYMMDD("2024-02-29")).toBe(true);

    const nowMs = taoMocThoiGianVN("2026-02-28", 540).getTime();
    expect(
      kiemTraKhoangSlotTrong({
        san: SAN_TRONG,
        lichCuaSan: [],
        ngayYYYYMMDD: "2026-02-30",
        tuPhut: 600,
        denPhut: 660,
        buocPhut: 30,
        nowMs,
      }),
    ).toBe(false);

    const duToan = tinhDuToanDatSan({
      loaiMon: "cau_long",
      bangGia: BANG_GIA_CL,
      ngayLe: [],
      thamSo: THAM_SO,
      ngayYYYYMMDD: "2026-02-30",
      tuPhut: 600,
      denPhut: 660,
      nowMs,
    });
    expect(duToan.ok).toBe(false);
  });

  it("từ chối phút âm, tràn qua 1440 hoặc số thực trong kiemTraKhoangSlotTrong và tinhDuToanDatSan", () => {
    const ngay = "2026-12-15";
    const nowMs = taoMocThoiGianVN(ngay, 300).getTime();
    const mocKhongHopLe: ReadonlyArray<readonly [number, number]> = [
      [-60, 0],
      [1380, 1500],
      [360.5, 420.5],
    ];

    for (const [tuPhut, denPhut] of mocKhongHopLe) {
      expect(
        kiemTraKhoangSlotTrong({
          san: SAN_TRONG,
          lichCuaSan: [],
          ngayYYYYMMDD: ngay,
          tuPhut,
          denPhut,
          buocPhut: 30,
          nowMs,
        }),
      ).toBe(false);

      const duToan = tinhDuToanDatSan({
        loaiMon: "cau_long",
        bangGia: BANG_GIA_CL,
        ngayLe: [],
        thamSo: THAM_SO,
        ngayYYYYMMDD: ngay,
        tuPhut,
        denPhut,
        nowMs,
      });
      expect(duToan.ok).toBe(false);
    }
  });
});

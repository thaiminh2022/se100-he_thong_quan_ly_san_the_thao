import { BangGia, type DongGia, type LoaiNgay } from "@/domain/bang-gia";
import { ChinhSachHuy, type KetQuaHuy } from "@/domain/chinh-sach-huy";
import {
  type BangGiaItem,
  type GioMoCuaItem,
  type LichGiuChoItem,
  type LoaiMon,
  type SanItem,
  type ThamSoDatSan,
  type TrangThaiSlot,
  laNgayHopLeYYYYMMDD,
  layThuTrongTuanVN,
  taoMocThoiGianVN,
} from "./types";

export interface KetQuaDuToanDatSan {
  readonly ok: true;
  readonly loaiNgay: LoaiNgay;
  readonly tienSan: number;
  readonly tienCocYeuCau: number;
  readonly tongDuKien: number;
  readonly huySom: KetQuaHuy;
  readonly huyMuon: KetQuaHuy;
  readonly daQuaMocHuyMienPhi: boolean;
}

export interface LoiDuToanDatSan {
  readonly ok: false;
  readonly thongBao: string;
}

export function timGioMoCuaTheoNgay(
  gioMoCua: readonly GioMoCuaItem[],
  ngayYYYYMMDD: string,
): GioMoCuaItem | null {
  const thu = layThuTrongTuanVN(ngayYYYYMMDD);
  const ketQua = gioMoCua.find(
    (g) =>
      g.thu_trong_tuan === thu &&
      g.hieu_luc_tu <= ngayYYYYMMDD &&
      (g.het_han_tu === null || ngayYYYYMMDD < g.het_han_tu),
  );
  return ketQua ?? null;
}

export function taoDanhSachMocPhut(
  gioMoPhut: number,
  gioDongPhut: number,
  buocPhut: number,
): number[] {
  const ketQua: number[] = [];
  for (let phut = gioMoPhut; phut + buocPhut <= gioDongPhut; phut += buocPhut) {
    ketQua.push(phut);
  }
  return ketQua;
}

export function conHieuLucGiuCho(lich: LichGiuChoItem, nowMs: number): boolean {
  if (lich.trang_thai === "da_xac_nhan" || lich.trang_thai === "dang_su_dung") {
    return true;
  }
  if (lich.trang_thai === "cho_coc") {
    if (!lich.het_han_giu_cho) return false;
    const hetHanMs = new Date(lich.het_han_giu_cho).getTime();
    return Number.isFinite(hetHanMs) && hetHanMs > nowMs;
  }
  return false;
}

export function tinhTrangThaiSlot(params: {
  san: SanItem;
  lichCuaSan: readonly LichGiuChoItem[];
  slotBatDauMs: number;
  slotKetThucMs: number;
  nowMs: number;
}): TrangThaiSlot {
  const { san, lichCuaSan, slotBatDauMs, slotKetThucMs, nowMs } = params;

  if (san.trang_thai === "bao_tri") {
    return "bao_tri";
  }

  let dangGiuCho = false;
  for (const lich of lichCuaSan) {
    if (!conHieuLucGiuCho(lich, nowMs)) {
      continue;
    }
    const batDauMs = new Date(lich.bat_dau).getTime();
    const demMs = (lich.dem_ve_sinh_phut ?? 0) * 60_000;
    const ketThucCoDemMs = new Date(lich.ket_thuc).getTime() + demMs;
    if (batDauMs < slotKetThucMs && slotBatDauMs < ketThucCoDemMs) {
      if (lich.loai_nguon === "bao_tri") {
        return "bao_tri";
      }
      if (lich.trang_thai === "da_xac_nhan" || lich.trang_thai === "dang_su_dung") {
        return "da_dat";
      }
      if (lich.trang_thai === "cho_coc") {
        dangGiuCho = true;
      }
    }
  }

  return dangGiuCho ? "dang_giu_cho" : "trong";
}

export function kiemTraKhoangSlotTrong(params: {
  san: SanItem;
  lichCuaSan: readonly LichGiuChoItem[];
  ngayYYYYMMDD: string;
  tuPhut: number;
  denPhut: number;
  buocPhut: number;
  nowMs: number;
}): boolean {
  const { san, lichCuaSan, ngayYYYYMMDD, tuPhut, denPhut, buocPhut, nowMs } = params;
  if (
    san.trang_thai === "bao_tri" ||
    !laNgayHopLeYYYYMMDD(ngayYYYYMMDD) ||
    !Number.isInteger(tuPhut) ||
    !Number.isInteger(denPhut) ||
    !Number.isInteger(buocPhut) ||
    buocPhut <= 0 ||
    tuPhut < 0 ||
    denPhut > 1440 ||
    tuPhut >= denPhut
  ) {
    return false;
  }
  const demVeSinhMs = Math.max(0, san.dem_ve_sinh_phut ?? 0) * 60_000;
  const khoangBatDauMs = taoMocThoiGianVN(ngayYYYYMMDD, tuPhut).getTime();
  const khoangKetThucCoDemMs = taoMocThoiGianVN(ngayYYYYMMDD, denPhut).getTime() + demVeSinhMs;

  for (const lich of lichCuaSan) {
    if (!conHieuLucGiuCho(lich, nowMs)) continue;
    const lichBatDauMs = new Date(lich.bat_dau).getTime();
    const lichKetThucCoDemMs =
      new Date(lich.ket_thuc).getTime() + Math.max(0, lich.dem_ve_sinh_phut ?? 0) * 60_000;
    if (lichBatDauMs < khoangKetThucCoDemMs && khoangBatDauMs < lichKetThucCoDemMs) {
      return false;
    }
  }

  for (let phut = tuPhut; phut < denPhut; phut += buocPhut) {
    const slotBatDauMs = taoMocThoiGianVN(ngayYYYYMMDD, phut).getTime();
    const slotKetThucMs = taoMocThoiGianVN(ngayYYYYMMDD, phut + buocPhut).getTime();
    if (slotBatDauMs < nowMs - 60_000) {
      return false;
    }
    const trangThai = tinhTrangThaiSlot({
      san,
      lichCuaSan,
      slotBatDauMs,
      slotKetThucMs,
      nowMs,
    });
    if (trangThai !== "trong") {
      return false;
    }
  }
  return true;
}

export function tinhDuToanDatSan(params: {
  loaiMon: LoaiMon;
  bangGia: readonly BangGiaItem[];
  ngayLe: readonly string[];
  thamSo: ThamSoDatSan;
  ngayYYYYMMDD: string;
  tuPhut: number;
  denPhut: number;
  nowMs: number;
}): KetQuaDuToanDatSan | LoiDuToanDatSan {
  const { loaiMon, bangGia, ngayLe, thamSo, ngayYYYYMMDD, tuPhut, denPhut, nowMs } = params;

  if (!laNgayHopLeYYYYMMDD(ngayYYYYMMDD)) {
    return {
      ok: false,
      thongBao: "Ngày chơi không hợp lệ.",
    };
  }

  if (
    !Number.isInteger(tuPhut) ||
    !Number.isInteger(denPhut) ||
    tuPhut < 0 ||
    denPhut > 1440 ||
    tuPhut >= denPhut
  ) {
    return {
      ok: false,
      thongBao: "Khung giờ đặt phải nằm trong cùng ngày (00:00–24:00) theo bội số phút nguyên.",
    };
  }

  try {
    const cacDong: DongGia[] = bangGia
      .filter((bg) => bg.loai_mon === loaiMon)
      .map((bg) => ({
        tuPhut: bg.tu_phut,
        denPhut: bg.den_phut,
        loaiNgay: bg.loai_ngay,
        donGiaGio: bg.don_gia_gio,
        hieuLucTu: bg.hieu_luc_tu,
        hetHanTu: bg.het_han_tu,
      }));

    const boBangGia = new BangGia(cacDong, {
      ngayLe,
      buocPhut: thamSo.buocThoiGianPhut,
    });

    const batDau = taoMocThoiGianVN(ngayYYYYMMDD, tuPhut);
    const ketThuc = taoMocThoiGianVN(ngayYYYYMMDD, denPhut);
    const loaiNgay = boBangGia.loaiNgay(batDau);
    const tienSan = boBangGia.tinhGia(batDau, ketThuc);
    const tienCocYeuCau = Math.round((tienSan * thamSo.tyLeCocToiThieu) / 100);

    const chinhSach = new ChinhSachHuy({ gioHuyMienPhi: thamSo.gioHuyMienPhi });
    const motGioMs = 60 * 60 * 1000;
    const huySom = chinhSach.tinhKetQuaHuy({
      gioBatDau: batDau,
      thoiDiemHuy: new Date(batDau.getTime() - thamSo.gioHuyMienPhi * motGioMs),
      tienCocDaThu: tienCocYeuCau,
      tienCocYeuCau,
      loai: "khach_huy",
    });
    const huyMuon = chinhSach.tinhKetQuaHuy({
      gioBatDau: batDau,
      thoiDiemHuy: new Date(batDau.getTime() - motGioMs),
      tienCocDaThu: tienCocYeuCau,
      tienCocYeuCau,
      loai: "khach_huy",
    });

    const daQuaMocHuyMienPhi = batDau.getTime() - nowMs < thamSo.gioHuyMienPhi * motGioMs;

    return {
      ok: true,
      loaiNgay,
      tienSan,
      tienCocYeuCau,
      tongDuKien: tienSan,
      huySom,
      huyMuon,
      daQuaMocHuyMienPhi,
    };
  } catch (err) {
    return {
      ok: false,
      thongBao: err instanceof Error ? err.message : "Không thể tính giá cho khung giờ đã chọn.",
    };
  }
}

export function xacDinhLoaiNgay(ngayYYYYMMDD: string, ngayLe: readonly string[]): LoaiNgay {
  const boBangGia = new BangGia([], { ngayLe });
  return boBangGia.loaiNgay(taoMocThoiGianVN(ngayYYYYMMDD, 720));
}

import { timGioMoCuaTheoNgay } from "./tinh-toan-lich";
import { type GioMoCuaItem, type LoaiMon, congNgayYYYYMMDD, laNgayHopLeYYYYMMDD } from "./types";

export interface LuaChonLichTuUrl {
  readonly ngay: string;
  readonly mon: LoaiMon | "tat_ca";
  readonly sanId: string | null;
  readonly tuPhut: number | null;
  readonly denPhut: number | null;
}

const CAC_MON_HOP_LE: ReadonlySet<string> = new Set<LoaiMon>(["cau_long", "pickleball", "tennis"]);

const GOC_NOI_BO = "https://noi-bo.invalid";

/**
 * Chỉ chấp nhận đường dẫn tương đối nội bộ bắt đầu bằng một dấu `/`,
 * chặn `//evil.com`, `/\evil.com`, URL có scheme, mọi ký tự điều khiển (trình duyệt bỏ qua
 * tab/xuống dòng khi phân giải URL) và dấu `\` ở bất kỳ vị trí nào.
 */
export function chuanHoaDuongDanAnToan(raw: unknown): string | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return undefined;
  }
  if (/[\x00-\x1f\x7f\\]/.test(trimmed)) {
    return undefined;
  }
  // Lớp bảo vệ cuối: phân giải như trình duyệt và yêu cầu vẫn cùng gốc.
  if (new URL(trimmed, GOC_NOI_BO).origin !== GOC_NOI_BO) {
    return undefined;
  }
  return trimmed;
}

export function docMonHopLe(raw: unknown): LoaiMon | "tat_ca" {
  if (typeof raw === "string" && CAC_MON_HOP_LE.has(raw)) {
    return raw as LoaiMon;
  }
  return "tat_ca";
}

function docSoNguyenKhongAm(raw: unknown): number | null {
  if (typeof raw !== "string" || !/^\d+$/.test(raw.trim())) {
    return null;
  }
  const value = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(value) || value < 0 || value > 1440) {
    return null;
  }
  return value;
}

export function docLuaChonLichTuSearchParams(
  params: Record<string, string | string[] | undefined>,
  ngayMacDinh: string,
): LuaChonLichTuUrl {
  const layGiaTri = (key: string): string | undefined => {
    const val = params[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const ngayRaw = layGiaTri("ngay");
  const ngay =
    typeof ngayRaw === "string" && laNgayHopLeYYYYMMDD(ngayRaw.trim())
      ? ngayRaw.trim()
      : ngayMacDinh;

  const mon = docMonHopLe(layGiaTri("mon"));

  const sanRaw = layGiaTri("sanId")?.trim();
  const sanId = sanRaw && sanRaw.length > 0 && sanRaw.length <= 64 ? sanRaw : null;

  const tuRaw = docSoNguyenKhongAm(layGiaTri("tu"));
  const denRaw = docSoNguyenKhongAm(layGiaTri("den"));
  const khoangHopLe = sanId !== null && tuRaw !== null && denRaw !== null && tuRaw < denRaw;

  return {
    ngay,
    mon,
    sanId: khoangHopLe ? sanId : null,
    tuPhut: khoangHopLe ? tuRaw : null,
    denPhut: khoangHopLe ? denRaw : null,
  };
}

export function taoDuongDanLichTrong(params: {
  ngay: string;
  mon?: LoaiMon | "tat_ca";
  sanId?: string | null;
  tuPhut?: number | null;
  denPhut?: number | null;
}): string {
  const search = new URLSearchParams();
  if (laNgayHopLeYYYYMMDD(params.ngay)) {
    search.set("ngay", params.ngay);
  }
  if (params.mon && params.mon !== "tat_ca") {
    search.set("mon", params.mon);
  }
  if (
    params.sanId &&
    typeof params.tuPhut === "number" &&
    typeof params.denPhut === "number" &&
    params.tuPhut < params.denPhut
  ) {
    search.set("sanId", params.sanId);
    search.set("tu", String(params.tuPhut));
    search.set("den", String(params.denPhut));
  }
  const query = search.toString();
  return query ? `/lich-trong?${query}` : "/lich-trong";
}

export function timNgayMoCuaGanNhat(params: {
  gioMoCua: readonly GioMoCuaItem[];
  ngayBatDau: string;
  soNgayToiDa?: number;
}): string | null {
  const { gioMoCua, ngayBatDau, soNgayToiDa = 14 } = params;
  if (!laNgayHopLeYYYYMMDD(ngayBatDau) || gioMoCua.length === 0) {
    return null;
  }

  for (let offset = 1; offset <= soNgayToiDa; offset += 1) {
    const ngayKiemTra = congNgayYYYYMMDD(ngayBatDau, offset);
    const gio = timGioMoCuaTheoNgay(gioMoCua, ngayKiemTra);
    if (gio?.dang_mo_cua) {
      return ngayKiemTra;
    }
  }
  return null;
}

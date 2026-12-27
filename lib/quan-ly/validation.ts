import { BangGia, type DongGia, type LoaiNgay } from "@/domain/bang-gia";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";

export const LOAI_MON_THE_THAO = ["cau_long", "pickleball", "tennis"] as const;
export type LoaiMonTheThao = (typeof LOAI_MON_THE_THAO)[number];

export const TRANG_THAI_SAN = ["trong", "dang_dung", "bao_tri"] as const;
export type TrangThaiSan = (typeof TRANG_THAI_SAN)[number];

export const LOAI_NGAY = ["thuong", "cuoi_tuan", "le"] as const;
export type { LoaiNgay };

export interface HoSoSan {
  readonly id: string;
  readonly maSan: string;
  readonly tenSan: string;
  readonly loaiMon: LoaiMonTheThao;
  readonly sucChua: number;
  readonly viTri: string;
  readonly anhUrl: string | null;
  readonly trangThai: TrangThaiSan;
  readonly demVeSinhPhut: number;
  readonly ghiChu: string | null;
}

export interface DongBangGia {
  readonly id: string;
  readonly maBangGia: string;
  readonly loaiMon: LoaiMonTheThao;
  readonly loaiNgay: LoaiNgay;
  readonly tuPhut: number;
  readonly denPhut: number;
  readonly donGiaGio: number;
  readonly hieuLucTu: string;
  readonly hetHanTu: string | null;
}

export interface CauHinhGioMoCua {
  readonly id: string;
  readonly thuTrongTuan: number;
  readonly mua: string;
  readonly hieuLucTu: string;
  readonly hetHanTu: string | null;
  readonly gioMoPhut: number;
  readonly gioDongPhut: number;
  readonly dangMoCua: boolean;
}

export const NHAN_MON: Record<LoaiMonTheThao, string> = {
  cau_long: "Cầu lông",
  pickleball: "Pickleball",
  tennis: "Tennis",
};

export const NHAN_TRANG_THAI_SAN: Record<TrangThaiSan, string> = {
  trong: "Trống",
  dang_dung: "Đang dùng",
  bao_tri: "Bảo trì",
};

export const NHAN_LOAI_NGAY: Record<LoaiNgay, string> = {
  thuong: "Ngày thường",
  cuoi_tuan: "Cuối tuần",
  le: "Ngày lễ",
};

export const TEN_THU_TRONG_TUAN: Record<number, string> = {
  0: "Chủ nhật",
  1: "Thứ hai",
  2: "Thứ ba",
  3: "Thứ tư",
  4: "Thứ năm",
  5: "Thứ sáu",
  6: "Thứ bảy",
};

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_HHMM_REGEX = /^(\d{2}):(\d{2})$/;
const DINH_DANG_VND = new Intl.NumberFormat("vi-VN");

export function laLoaiMonTheThao(value: unknown): value is LoaiMonTheThao {
  return typeof value === "string" && (LOAI_MON_THE_THAO as readonly string[]).includes(value);
}

export function laTrangThaiSan(value: unknown): value is TrangThaiSan {
  return typeof value === "string" && (TRANG_THAI_SAN as readonly string[]).includes(value);
}

export function laLoaiNgay(value: unknown): value is LoaiNgay {
  return typeof value === "string" && (LOAI_NGAY as readonly string[]).includes(value);
}

export function formatTienVnd(soTien: number): string {
  return `${DINH_DANG_VND.format(soTien)} đ`;
}

export function formatPhutSangGio(phut: number): string {
  const gio = Math.floor(phut / 60);
  const ph = phut % 60;
  return `${String(gio).padStart(2, "0")}:${String(ph).padStart(2, "0")}`;
}

export function parseGioSangPhut(gioStr: string): number | null {
  const trimmed = gioStr.trim();
  const match = TIME_HHMM_REGEX.exec(trimmed);
  if (!match) {
    return null;
  }
  const gio = Number(match[1]);
  const phut = Number(match[2]);
  if (!Number.isInteger(gio) || !Number.isInteger(phut) || phut < 0 || phut > 59) {
    return null;
  }
  if (gio === 24 && phut === 0) {
    return 1440;
  }
  if (gio < 0 || gio > 23) {
    return null;
  }
  return gio * 60 + phut;
}

export function formatNgayVietNam(isoDate: string): string {
  const [nam, thang, ngay] = isoDate.split("-");
  if (!nam || !thang || !ngay) {
    return isoDate;
  }
  return `${ngay}/${thang}/${nam}`;
}

function kiemTraNgayIsoHopLe(ngay: string): boolean {
  if (!ISO_DATE_REGEX.test(ngay)) {
    return false;
  }
  const parsed = new Date(`${ngay}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === ngay;
}

export type KetQuaKiemTra<T> = { ok: true; data: T } | { ok: false; error: string };

export interface DauVaoSan {
  maSan: string;
  tenSan: string;
  loaiMon: unknown;
  sucChua: number;
  viTri: string;
  anhUrl: string | null;
  trangThai: unknown;
  demVeSinhPhut: number;
  ghiChu: string | null;
}

export interface SanDaChuanHoa {
  ma_san: string;
  ten_san: string;
  loai_mon: LoaiMonTheThao;
  suc_chua: number;
  vi_tri: string;
  anh_url: string | null;
  trang_thai: TrangThaiSan;
  dem_ve_sinh_phut: number;
  ghi_chu: string | null;
}

export function chuanHoaVaKiemTraSan(input: DauVaoSan): KetQuaKiemTra<SanDaChuanHoa> {
  const maSan = input.maSan.trim().toUpperCase();
  const tenSan = input.tenSan.trim();
  const viTri = input.viTri.trim();
  const anhUrl = input.anhUrl?.trim() ? input.anhUrl.trim() : null;
  const ghiChu = input.ghiChu?.trim() ? input.ghiChu.trim() : null;

  if (maSan.length < 2 || maSan.length > 24 || !/^[A-Z0-9-]+$/.test(maSan)) {
    return {
      ok: false,
      error: "Mã sân chỉ gồm chữ in hoa, số và dấu gạch ngang (ví dụ: CL-11).",
    };
  }
  if (tenSan.length < 2) {
    return { ok: false, error: "Tên sân phải có ít nhất 2 ký tự." };
  }
  if (!laLoaiMonTheThao(input.loaiMon)) {
    return { ok: false, error: "Loại môn thể thao không hợp lệ." };
  }
  if (!Number.isInteger(input.sucChua) || input.sucChua <= 0 || input.sucChua > 100) {
    return { ok: false, error: "Sức chứa sân phải là số nguyên dương (1–100)." };
  }
  if (viTri.length < 2) {
    return { ok: false, error: "Vui lòng nhập vị trí sân." };
  }
  if (!laTrangThaiSan(input.trangThai)) {
    return { ok: false, error: "Trạng thái sân không hợp lệ." };
  }
  if (
    !Number.isInteger(input.demVeSinhPhut) ||
    input.demVeSinhPhut < 0 ||
    input.demVeSinhPhut > 120
  ) {
    return { ok: false, error: "Thời gian đệm vệ sinh phải là số nguyên từ 0 đến 120 phút." };
  }
  if (anhUrl !== null && !/^(\/|https?:\/\/)/i.test(anhUrl)) {
    return {
      ok: false,
      error: "Đường dẫn ảnh phải bắt đầu bằng '/' hoặc 'http://' / 'https://'.",
    };
  }

  return {
    ok: true,
    data: {
      ma_san: maSan,
      ten_san: tenSan,
      loai_mon: input.loaiMon,
      suc_chua: input.sucChua,
      vi_tri: viTri,
      anh_url: anhUrl,
      trang_thai: input.trangThai,
      dem_ve_sinh_phut: input.demVeSinhPhut,
      ghi_chu: ghiChu,
    },
  };
}

export interface DauVaoBangGia {
  maBangGia: string;
  loaiMon: unknown;
  loaiNgay: unknown;
  tuPhut: number;
  denPhut: number;
  donGiaGio: number;
  hieuLucTu: string;
  hetHanTu: string | null;
}

export interface BangGiaDaChuanHoa {
  ma_bang_gia: string;
  loai_mon: LoaiMonTheThao;
  loai_ngay: LoaiNgay;
  tu_phut: number;
  den_phut: number;
  don_gia_gio: number;
  hieu_luc_tu: string;
  het_han_tu: string | null;
}

export function chuanHoaVaKiemTraBangGia(
  input: DauVaoBangGia,
  danhSachHienCo: readonly DongBangGia[],
  ignoreId?: string,
): KetQuaKiemTra<BangGiaDaChuanHoa> {
  const maBangGia = input.maBangGia.trim().toUpperCase();
  const hieuLucTu = input.hieuLucTu.trim();
  const hetHanTu = input.hetHanTu?.trim() ? input.hetHanTu.trim() : null;

  if (maBangGia.length < 3 || maBangGia.length > 40 || !/^[A-Z0-9-]+$/.test(maBangGia)) {
    return {
      ok: false,
      error: "Mã bảng giá chỉ gồm chữ in hoa, số và dấu gạch ngang (ví dụ: BG-CL-THUONG-TOI).",
    };
  }
  if (!laLoaiMonTheThao(input.loaiMon)) {
    return { ok: false, error: "Loại môn thể thao không hợp lệ." };
  }
  if (!laLoaiNgay(input.loaiNgay)) {
    return { ok: false, error: "Loại ngày áp dụng không hợp lệ." };
  }
  if (!kiemTraNgayIsoHopLe(hieuLucTu)) {
    return { ok: false, error: "Ngày hiệu lực phải đúng định dạng YYYY-MM-DD." };
  }
  if (hetHanTu !== null && !kiemTraNgayIsoHopLe(hetHanTu)) {
    return { ok: false, error: "Ngày hết hạn phải đúng định dạng YYYY-MM-DD." };
  }
  if (
    !Number.isInteger(input.tuPhut) ||
    !Number.isInteger(input.denPhut) ||
    input.tuPhut % 30 !== 0 ||
    input.denPhut % 30 !== 0
  ) {
    return {
      ok: false,
      error: "Khung giờ bảng giá phải chia hết cho bước thời gian 30 phút.",
    };
  }

  const dongMoi: DongGia = {
    tuPhut: input.tuPhut,
    denPhut: input.denPhut,
    loaiNgay: input.loaiNgay,
    donGiaGio: input.donGiaGio,
    hieuLucTu,
    hetHanTu,
  };

  const cacDongCungMon: DongGia[] = danhSachHienCo
    .filter((row) => row.loaiMon === input.loaiMon && row.id !== ignoreId)
    .map((row) => ({
      tuPhut: row.tuPhut,
      denPhut: row.denPhut,
      loaiNgay: row.loaiNgay,
      donGiaGio: row.donGiaGio,
      hieuLucTu: row.hieuLucTu,
      hetHanTu: row.hetHanTu,
    }));

  cacDongCungMon.push(dongMoi);

  try {
    // Tái sử dụng trực tiếp lớp miền BangGia để kiểm tra hợp lệ và chống chồng khung giờ.
    new BangGia(cacDongCungMon);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Dữ liệu bảng giá không hợp lệ.",
    };
  }

  return {
    ok: true,
    data: {
      ma_bang_gia: maBangGia,
      loai_mon: input.loaiMon,
      loai_ngay: input.loaiNgay,
      tu_phut: input.tuPhut,
      den_phut: input.denPhut,
      don_gia_gio: input.donGiaGio,
      hieu_luc_tu: hieuLucTu,
      het_han_tu: hetHanTu,
    },
  };
}

export interface DauVaoGioMoCua {
  thuTrongTuan: number;
  mua: string;
  hieuLucTu: string;
  hetHanTu: string | null;
  gioMoPhut: number;
  gioDongPhut: number;
  dangMoCua: boolean;
}

export interface GioMoCuaDaChuanHoa {
  thu_trong_tuan: number;
  mua: string;
  hieu_luc_tu: string;
  het_han_tu: string | null;
  gio_mo_phut: number;
  gio_dong_phut: number;
  dang_mo_cua: boolean;
}

export function chuanHoaVaKiemTraGioMoCua(
  input: DauVaoGioMoCua,
  danhSachHienCo: readonly CauHinhGioMoCua[],
  ignoreId?: string,
): KetQuaKiemTra<GioMoCuaDaChuanHoa> {
  const mua = input.mua.trim() || "mac_dinh";
  const hieuLucTu = input.hieuLucTu.trim();
  const hetHanTu = input.hetHanTu?.trim() ? input.hetHanTu.trim() : null;

  if (!Number.isInteger(input.thuTrongTuan) || input.thuTrongTuan < 0 || input.thuTrongTuan > 6) {
    return {
      ok: false,
      error: "Thứ trong tuần phải nằm trong khoảng 0 (Chủ nhật) đến 6 (Thứ bảy).",
    };
  }
  if (mua.length > 40) {
    return { ok: false, error: "Tên mùa áp dụng không được vượt quá 40 ký tự." };
  }
  if (!kiemTraNgayIsoHopLe(hieuLucTu)) {
    return { ok: false, error: "Ngày hiệu lực phải đúng định dạng YYYY-MM-DD." };
  }
  if (hetHanTu !== null && !kiemTraNgayIsoHopLe(hetHanTu)) {
    return { ok: false, error: "Ngày hết hạn phải đúng định dạng YYYY-MM-DD." };
  }
  if (hetHanTu !== null && hetHanTu <= hieuLucTu) {
    return { ok: false, error: "Ngày hiệu lực phải trước ngày hết hạn." };
  }
  if (
    !Number.isInteger(input.gioMoPhut) ||
    !Number.isInteger(input.gioDongPhut) ||
    input.gioMoPhut < 0 ||
    input.gioMoPhut >= 1440 ||
    input.gioDongPhut <= input.gioMoPhut ||
    input.gioDongPhut > 1440
  ) {
    return { ok: false, error: "Giờ mở cửa phải nhỏ hơn giờ đóng cửa (trong khoảng 00:00–24:00)." };
  }
  if (input.gioMoPhut % 30 !== 0 || input.gioDongPhut % 30 !== 0) {
    return {
      ok: false,
      error: "Giờ mở cửa và giờ đóng cửa phải chia hết cho bước thời gian 30 phút.",
    };
  }

  const chongLich = danhSachHienCo.some((row) => {
    if (row.id === ignoreId || row.thuTrongTuan !== input.thuTrongTuan) {
      return false;
    }
    return (
      (hetHanTu === null || row.hieuLucTu < hetHanTu) &&
      (row.hetHanTu === null || hieuLucTu < row.hetHanTu)
    );
  });

  if (chongLich) {
    return {
      ok: false,
      error: `Đã có cấu hình giờ mở cửa cho ${TEN_THU_TRONG_TUAN[input.thuTrongTuan]} bị chồng khoảng ngày hiệu lực.`,
    };
  }

  return {
    ok: true,
    data: {
      thu_trong_tuan: input.thuTrongTuan,
      mua,
      hieu_luc_tu: hieuLucTu,
      het_han_tu: hetHanTu,
      gio_mo_phut: input.gioMoPhut,
      gio_dong_phut: input.gioDongPhut,
      dang_mo_cua: input.dangMoCua,
    },
  };
}

export function phanTichLoiPostgresQuanLy(
  error: { code?: string; message: string },
  nguCanh: "san" | "bang_gia" | "gio_mo_cua",
): string {
  if (error.code === "23P01") {
    if (nguCanh === "bang_gia") {
      return "Khung giờ và ngày hiệu lực bị chồng lên một dòng bảng giá khác (ràng buộc cơ sở dữ liệu).";
    }
    if (nguCanh === "gio_mo_cua") {
      return "Khoảng ngày hiệu lực của thứ này bị chồng lên cấu hình giờ mở cửa khác (ràng buộc cơ sở dữ liệu).";
    }
    return "Dữ liệu bị chồng khoảng giá trị hợp lệ trong cơ sở dữ liệu.";
  }

  if (error.code === "23505") {
    if (nguCanh === "san") {
      return "Mã sân đã tồn tại. Vui lòng chọn mã sân khác.";
    }
    if (nguCanh === "bang_gia") {
      return "Mã bảng giá đã tồn tại. Vui lòng chọn mã khác.";
    }
    return "Giá trị bị trùng với bản ghi đã có.";
  }

  if (error.code === "42501") {
    return "Bạn không có quyền thực hiện thao tác quản trị này.";
  }

  return chuanHoaLoiCSDL(error, "Không thể lưu thay đổi. Vui lòng kiểm tra dữ liệu và thử lại.");
}

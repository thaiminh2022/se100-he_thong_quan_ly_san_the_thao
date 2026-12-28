export type LoaiMon = "cau_long" | "pickleball" | "tennis";
export type TrangThaiSan = "trong" | "dang_dung" | "bao_tri";
export type LoaiNgay = "thuong" | "cuoi_tuan" | "le";
export type TrangThaiLuotDat =
  "cho_coc" | "da_xac_nhan" | "dang_su_dung" | "hoan_thanh" | "da_huy" | "het_han" | "vang_mat";
export type TrangThaiThanhToan = "chua_thu" | "thu_mot_phan" | "da_thu_du" | "cho_hoan" | "da_hoan";
export type KenhDat = "online" | "tai_quay";
export type TrangThaiSlot = "trong" | "dang_giu_cho" | "da_dat" | "bao_tri";

export interface SanItem {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
  readonly loai_mon: LoaiMon;
  readonly suc_chua: number;
  readonly vi_tri: string;
  readonly trang_thai: TrangThaiSan;
  readonly dem_ve_sinh_phut: number;
  readonly ghi_chu: string | null;
}

export interface BangGiaItem {
  readonly id: string;
  readonly ma_bang_gia: string;
  readonly loai_mon: LoaiMon;
  readonly loai_ngay: LoaiNgay;
  readonly tu_phut: number;
  readonly den_phut: number;
  readonly don_gia_gio: number;
  readonly hieu_luc_tu: string;
  readonly het_han_tu: string | null;
}

export interface GioMoCuaItem {
  readonly id: string;
  readonly thu_trong_tuan: number;
  readonly mua: string;
  readonly hieu_luc_tu: string;
  readonly het_han_tu: string | null;
  readonly gio_mo_phut: number;
  readonly gio_dong_phut: number;
  readonly dang_mo_cua: boolean;
}

export interface LichGiuChoItem {
  readonly id: string;
  readonly san_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly trang_thai: "cho_coc" | "da_xac_nhan" | "dang_su_dung";
  readonly het_han_giu_cho: string | null;
  readonly loai_nguon?: string;
  readonly dem_ve_sinh_phut?: number;
}

export interface ThamSoDatSan {
  readonly buocThoiGianPhut: number;
  readonly thoiGianGiuChoPhut: number;
  readonly tyLeCocToiThieu: number;
  readonly datTruocToiDaNgay: number;
  readonly gioHuyMienPhi: number;
  readonly phienBanDieuKhoan: string;
}

export interface KhachHangOption {
  readonly id: string;
  readonly ma_khach: string;
  readonly ho_ten: string;
  readonly so_dien_thoai: string | null;
  readonly email: string | null;
  readonly hang_hoi_vien: string;
}

export interface GoiYDatSan {
  readonly loai: "san_khac" | "gio_khac";
  readonly sanId: string;
  readonly maSan: string;
  readonly tenSan: string;
  readonly batDau: string;
  readonly ketThuc: string;
}

export type KetQuaDatSan =
  | {
      readonly ok: true;
      readonly luotDatId: string;
      readonly maDat: string;
      readonly trangThai: TrangThaiLuotDat;
      readonly trangThaiThanhToan: TrangThaiThanhToan;
      readonly tienSan: number;
      readonly tienCocYeuCau: number;
      readonly tongDuKien: number;
      readonly hetHanGiuCho: string | null;
      readonly phienBanDieuKhoan: string;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
      readonly goiY?: readonly GoiYDatSan[];
    };

export interface DoanGiaChup {
  readonly tu_phut: number;
  readonly den_phut: number;
  readonly ma_bang_gia: string;
  readonly don_gia_gio: number;
}

export interface LuotDatCungNhom {
  readonly id: string;
  readonly ma_dat: string;
  readonly ma_san: string;
  readonly ten_san: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly tien_san: number;
  readonly tien_coc_yeu_cau: number;
  readonly trang_thai: TrangThaiLuotDat;
  readonly trang_thai_thanh_toan: TrangThaiThanhToan;
}

export interface ChiTietLuotDat {
  readonly id: string;
  readonly ma_dat: string;
  readonly ma_nhom_dat: string | null;
  readonly luot_cung_nhom: readonly LuotDatCungNhom[];
  readonly kenh_dat: KenhDat;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly tien_san: number;
  readonly tien_coc_yeu_cau: number;
  readonly tong_du_kien: number;
  readonly het_han_giu_cho: string | null;
  readonly trang_thai: TrangThaiLuotDat;
  readonly trang_thai_thanh_toan: TrangThaiThanhToan;
  readonly phien_ban_dieu_khoan: string;
  readonly thoi_diem_xac_nhan_dieu_khoan: string;
  readonly ghi_chu: string | null;
  readonly created_at: string;
  readonly ban_chup_bang_gia: {
    readonly loai_mon?: string;
    readonly loai_ngay?: string;
    readonly ngay_choi?: string;
    readonly cac_doan?: readonly DoanGiaChup[];
  };
  readonly ban_chup_chinh_sach: {
    readonly ty_le_coc_toi_thieu?: number;
    readonly thoi_gian_giu_cho_phut?: number;
    readonly gio_huy_mien_phi?: number;
    readonly phien_ban_dieu_khoan?: string;
  };
  readonly san: {
    readonly id: string;
    readonly ma_san: string;
    readonly ten_san: string;
    readonly loai_mon: LoaiMon;
    readonly vi_tri: string;
  } | null;
  readonly khach_hang: {
    readonly id: string;
    readonly ma_khach: string;
    readonly ho_ten: string;
    readonly so_dien_thoai: string | null;
    readonly email: string | null;
  } | null;
  readonly giao_dich_thanh_toan: readonly {
    readonly id: string;
    readonly ma_giao_dich: string;
    readonly loai: string;
    readonly so_tien: number;
    readonly phuong_thuc: string;
    readonly trang_thai: string;
    readonly created_at: string;
  }[];
}

export const NHAN_MON: Record<LoaiMon, string> = {
  cau_long: "Cầu lông",
  pickleball: "Pickleball",
  tennis: "Tennis",
};

export const THU_TU_MON: readonly LoaiMon[] = ["cau_long", "pickleball", "tennis"];

export const NHAN_LOAI_NGAY: Record<LoaiNgay, string> = {
  thuong: "Ngày thường",
  cuoi_tuan: "Cuối tuần",
  le: "Ngày lễ",
};

export const NHAN_TRANG_THAI_LUOT_DAT: Record<TrangThaiLuotDat, string> = {
  cho_coc: "Chờ cọc",
  da_xac_nhan: "Đã xác nhận",
  dang_su_dung: "Đang sử dụng",
  hoan_thanh: "Hoàn thành",
  da_huy: "Đã hủy",
  het_han: "Hết hạn",
  vang_mat: "Vắng mặt",
};

export const NHAN_TRANG_THAI_THANH_TOAN: Record<TrangThaiThanhToan, string> = {
  chua_thu: "Chưa thu",
  thu_mot_phan: "Thu một phần",
  da_thu_du: "Đã thu đủ",
  cho_hoan: "Chờ hoàn",
  da_hoan: "Đã hoàn",
};

export const NHAN_KENH_DAT: Record<KenhDat, string> = {
  online: "Đặt trực tuyến",
  tai_quay: "Đặt tại quầy",
};

export const NHAN_THU_TRONG_TUAN: readonly string[] = [
  "Chủ nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
];

const GIO_VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const vndFormatter = new Intl.NumberFormat("vi-VN");
const dateTimeFormatterVN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});
const timeFormatterVN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function dinhDangTienVnd(soTien: number): string {
  return `${vndFormatter.format(soTien)} đ`;
}

export function dinhDangPhut(phut: number): string {
  const gio = Math.floor(phut / 60);
  const ph = phut % 60;
  return `${String(gio).padStart(2, "0")}:${String(ph).padStart(2, "0")}`;
}

export function dinhDangNgayVN(ngayYYYYMMDD: string): string {
  const [y, m, d] = ngayYYYYMMDD.split("-");
  if (!y || !m || !d) return ngayYYYYMMDD;
  return `${d}/${m}/${y}`;
}

export function dinhDangNgayGioVN(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return dateTimeFormatterVN.format(date);
}

export function dinhDangGioVN(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return timeFormatterVN.format(date);
}

export function layNgayHienTaiVN(now: Date = new Date()): string {
  return new Date(now.getTime() + GIO_VN_OFFSET_MS).toISOString().slice(0, 10);
}

export function laNgayHopLeYYYYMMDD(value: string | undefined): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yStr, mStr, dStr] = value.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function congNgayYYYYMMDD(ngayYYYYMMDD: string, soNgay: number): string {
  const [yStr, mStr, dStr] = ngayYYYYMMDD.split("-");
  const utc = Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr) + soNgay);
  return new Date(utc).toISOString().slice(0, 10);
}

export function layThuTrongTuanVN(ngayYYYYMMDD: string): number {
  const [yStr, mStr, dStr] = ngayYYYYMMDD.split("-");
  return new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr), 12, 0, 0)).getUTCDay();
}

export function taoMocThoiGianVN(ngayYYYYMMDD: string, phutTrongNgay: number): Date {
  const base = new Date(`${ngayYYYYMMDD}T00:00:00+07:00`);
  return new Date(base.getTime() + phutTrongNgay * 60_000);
}

export function layThongTinGioVN(iso: string): {
  ngay: string;
  phut: number;
} {
  const date = new Date(iso);
  const vn = new Date(date.getTime() + GIO_VN_OFFSET_MS);
  return {
    ngay: vn.toISOString().slice(0, 10),
    phut: vn.getUTCHours() * 60 + vn.getUTCMinutes(),
  };
}

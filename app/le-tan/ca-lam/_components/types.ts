import type { BadgeTone } from "@/components/ui/badge";

export interface CaLamRow {
  readonly id: string;
  readonly ma_ca: string;
  readonly nhan_vien_id: string;
  readonly thoi_diem_mo: string;
  readonly thoi_diem_chot: string | null;
  readonly tien_mat_dau_ca: number;
  readonly trang_thai: "dang_mo" | "da_chot";
  readonly du_kien_tien_mat: number;
  readonly du_kien_pos: number;
  readonly du_kien_qr: number;
  readonly thuc_te_tien_mat: number | null;
  readonly thuc_te_pos: number | null;
  readonly thuc_te_qr: number | null;
  readonly chenh_lech_tien_mat: number;
  readonly chenh_lech_pos: number;
  readonly chenh_lech_qr: number;
  readonly ly_do_chenh_lech: string | null;
  readonly trang_thai_xu_ly: "khong_chenh_lech" | "cho_xu_ly" | "da_xu_ly";
  readonly nhan_vien?: { readonly ho_ten: string; readonly ma_nhan_vien: string } | null;
  readonly nguoi_phu_trach?: { readonly ho_ten: string; readonly ma_nhan_vien: string } | null;
}

export interface NhanVienOption {
  readonly id: string;
  readonly ma_nhan_vien: string;
  readonly ho_ten: string;
  readonly vai_tro: string;
}

export const NHAN_TRANG_THAI_XL: Record<
  CaLamRow["trang_thai_xu_ly"],
  { readonly label: string; readonly tone: BadgeTone }
> = {
  khong_chenh_lech: { label: "Khớp số liệu", tone: "emerald" },
  cho_xu_ly: { label: "Chờ xử lý chênh lệch", tone: "amber" },
  da_xu_ly: { label: "Đã xử lý", tone: "neutral" },
};

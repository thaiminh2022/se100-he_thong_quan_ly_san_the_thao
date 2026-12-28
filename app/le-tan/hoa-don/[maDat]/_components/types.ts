import type { TrangThaiLuotDat, TrangThaiThanhToan } from "@/lib/dat-san/types";

export interface ChiTietHoaDonRow {
  readonly id: string;
  readonly loai: "fb" | "thue_dung_cu" | "phi_phat_sinh" | "giam_gia";
  readonly ten_muc: string;
  readonly so_luong: number;
  readonly don_gia: number;
  readonly thanh_tien: number | null;
  readonly ma_giam_gia: string | null;
  readonly created_at: string;
}

export interface PhieuThueRow {
  readonly id: string;
  readonly ma_phieu_thue: string;
  readonly ten_hang: string;
  readonly so_luong: number;
  readonly don_gia_thue: number;
  readonly tien_coc_dung_cu: number;
  readonly gia_thue: number;
  readonly tien_coc_mac_dinh: number;
  readonly gia_tri_mua_moi: number;
  readonly trang_thai: "dang_thue" | "da_tra" | "hu_hong" | "mat";
  readonly da_hoan_coc_dung_cu: boolean;
}

export interface GiaoDichRow {
  readonly id: string;
  readonly ma_giao_dich: string;
  readonly loai: "thu" | "hoan" | "dieu_chinh";
  readonly phuong_thuc: string;
  readonly ma_tham_chieu: string | null;
  readonly so_tien: number;
  readonly trang_thai: "thanh_cong" | "cho_xu_ly" | "that_bai";
  readonly tien_khach_dua: number | null;
  readonly tien_tra_lai: number | null;
  readonly created_at: string;
}

export interface HangHoaOption {
  readonly id: string;
  readonly ma_hang: string;
  readonly ten_hang: string;
  readonly loai: "ban_dut" | "cho_thue";
  readonly don_vi: string;
  readonly so_luong_kha_dung: number;
  readonly gia_ban: number;
  readonly gia_thue: number;
  readonly tien_coc_mac_dinh: number;
}

export interface LuotDatHoaDonInfo {
  readonly id: string;
  readonly ma_dat: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly tien_san: number;
  readonly tien_coc_yeu_cau: number;
  readonly trang_thai: TrangThaiLuotDat;
  readonly trang_thai_thanh_toan: TrangThaiThanhToan;
  readonly san_ten: string;
  readonly khach_hang_ten: string;
  readonly khach_hang_sdt: string | null;
}

export interface TongHopHoaDon {
  readonly cocDungCu: number;
  readonly tongPhaiTra: number;
  readonly tongThuThanhCong: number;
  readonly tongHoanThanhCong: number;
  readonly conPhaiThu: number;
  readonly tienCanHoan: number;
}

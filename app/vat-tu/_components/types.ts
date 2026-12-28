import type { BadgeTone } from "@/components/ui/badge";

export interface HangHoaKhoRow {
  readonly id: string;
  readonly ma_hang: string;
  readonly ten_hang: string;
  readonly loai: "ban_dut" | "cho_thue";
  readonly don_vi: string;
  readonly ton_kho: number;
  readonly so_luong_kha_dung: number;
  readonly muc_canh_bao: number;
  readonly gia_ban: number;
  readonly gia_thue: number;
  readonly tien_coc_mac_dinh: number;
  readonly gia_tri_mua_moi: number;
  readonly tinh_trang: "san_sang" | "dang_thue" | "hu_hong_mat";
}

export interface PhieuThueDangMoRow {
  readonly id: string;
  readonly ma_phieu_thue: string;
  readonly so_luong: number;
  readonly tien_coc_dung_cu: number;
  readonly thoi_diem_thue: string;
  readonly ma_dat: string;
  readonly ten_hang: string;
  readonly gia_thue: number;
  readonly tien_coc_mac_dinh: number;
  readonly gia_tri_mua_moi: number;
}

export interface YeuCauBoSungRow {
  readonly id: string;
  readonly ma_yeu_cau: string;
  readonly so_luong_de_xuat: number;
  readonly trang_thai: string;
  readonly ghi_chu: string | null;
  readonly created_at: string;
  readonly ten_hang: string;
}

export interface PhieuBaoHongRow {
  readonly id: string;
  readonly ma_phieu: string;
  readonly so_luong: number;
  readonly tinh_trang: string;
  readonly muc_do_hu_hong: string;
  readonly muc_den_de_xuat: number;
  readonly muc_den_xac_nhan: number;
  readonly ly_do: string;
  readonly trang_thai: string;
  readonly anh_dinh_kem?: readonly string[];
  readonly created_at: string;
  readonly ten_hang: string;
  readonly ma_dat: string;
}

export interface PhieuKhoLichSuRow {
  readonly id: string;
  readonly ma_phieu: string;
  readonly loai_phieu: "nhap" | "xuat" | "cho_thue" | "tra" | "bao_hong";
  readonly ghi_chu: string | null;
  readonly created_at: string;
  readonly nhan_vien_ten: string;
  readonly chi_tiet: readonly {
    readonly ten_hang: string;
    readonly so_luong: number;
    readonly don_gia: number;
  }[];
}

export const NHAN_LOAI_HANG: Record<string, string> = {
  ban_dut: "Bán đứt",
  cho_thue: "Cho thuê",
};

export const NHAN_TINH_TRANG: Record<string, { readonly label: string; readonly tone: BadgeTone }> =
  {
    san_sang: { label: "Sẵn sàng", tone: "emerald" },
    dang_thue: { label: "Đang thuê", tone: "cobalt" },
    hu_hong_mat: { label: "Hư hỏng / Mất", tone: "crimson" },
  };

export const NHAN_LOAI_PHIEU: Record<string, string> = {
  nhap: "Nhập kho",
  xuat: "Xuất kho",
  cho_thue: "Cho thuê",
  tra: "Nhận trả",
  bao_hong: "Báo hỏng",
};

import type { BadgeTone } from "@/components/ui/badge";

export interface SuCoRow {
  readonly id: string;
  readonly ma_ticket: string;
  readonly san_id: string;
  readonly vi_tri_chi_tiet: string;
  readonly muc_do: "thap" | "trung_binh" | "nghiem_trong";
  readonly chan_dat_san: boolean;
  readonly mo_ta: string;
  readonly trang_thai: "moi" | "dang_xu_ly" | "da_khac_phuc";
  readonly nguoi_bao_ten: string;
  readonly nguoi_bao_vai_tro: string;
  readonly chi_phi: number;
  readonly ket_qua_xu_ly: string | null;
  readonly anh_dinh_kem?: readonly string[];
  readonly created_at: string;
  readonly san?: { readonly ma_san: string; readonly ten_san: string } | null;
}

export interface LuotAnhHuongRow {
  readonly id: string;
  readonly ma_dat: string;
  readonly san_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly trang_thai: string;
  readonly san_ten: string;
  readonly khach_ten: string;
  readonly khach_email: string | null;
}

export const NHAN_MUC_DO: Record<
  SuCoRow["muc_do"],
  { readonly label: string; readonly tone: BadgeTone }
> = {
  thap: { label: "Thấp", tone: "neutral" },
  trung_binh: { label: "Trung bình", tone: "amber" },
  nghiem_trong: { label: "Nghiêm trọng", tone: "crimson" },
};

export const NHAN_TRANG_THAI: Record<
  SuCoRow["trang_thai"],
  { readonly label: string; readonly tone: BadgeTone }
> = {
  moi: { label: "Mới báo", tone: "amber" },
  dang_xu_ly: { label: "Đang xử lý", tone: "cobalt" },
  da_khac_phuc: { label: "Đã khắc phục", tone: "emerald" },
};

export const NHAN_TRANG_THAI_SAN: Record<string, string> = {
  trong: "Trống",
  dang_dung: "Đang dùng",
  bao_tri: "Bảo trì",
};

export const NHAN_PHUONG_AN_XU_LY: Record<
  "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem",
  string
> = {
  doi_san_gio: "Đổi sân / giờ",
  huy_hoan_tien: "Hủy & hoàn tiền",
  cong_vi_diem: "Cộng điểm bù",
};

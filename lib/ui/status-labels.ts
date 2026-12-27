import type { BadgeTone } from "@/components/ui/badge";

export interface HienThiTrangThai {
  readonly label: string;
  readonly tone: BadgeTone;
}

const LUOT_DAT_LABELS: Record<string, HienThiTrangThai> = {
  cho_coc: { label: "Chờ cọc", tone: "amber" },
  da_xac_nhan: { label: "Đã xác nhận", tone: "emerald" },
  dang_su_dung: { label: "Đang sử dụng", tone: "cobalt" },
  hoan_thanh: { label: "Hoàn thành", tone: "neutral" },
  da_huy: { label: "Đã hủy", tone: "crimson" },
  het_han: { label: "Hết hạn giữ chỗ", tone: "neutral" },
  vang_mat: { label: "Vắng mặt", tone: "crimson" },
};

const THANH_TOAN_LABELS: Record<string, HienThiTrangThai> = {
  chua_thu: { label: "Chưa thu", tone: "amber" },
  thu_mot_phan: { label: "Đã thu cọc", tone: "cobalt" },
  da_thu_du: { label: "Đã thu đủ", tone: "emerald" },
  cho_hoan: { label: "Chờ hoàn tiền", tone: "amber" },
  da_hoan: { label: "Đã hoàn tiền", tone: "neutral" },
};

const LOAI_GD_LABELS: Record<string, HienThiTrangThai> = {
  thu: { label: "Thu", tone: "emerald" },
  hoan: { label: "Hoàn", tone: "crimson" },
  dieu_chinh: { label: "Điều chỉnh", tone: "amber" },
};

const TRANG_THAI_GD_LABELS: Record<string, HienThiTrangThai> = {
  thanh_cong: { label: "Thành công", tone: "emerald" },
  cho_xu_ly: { label: "Chờ xử lý", tone: "amber" },
  that_bai: { label: "Thất bại", tone: "crimson" },
};

const PHUONG_THUC_LABELS: Record<string, string> = {
  cong_online_gia_lap: "Cổng online (thử nghiệm)",
  tien_mat: "Tiền mặt",
  pos_gia_lap: "POS (thử nghiệm)",
  qr_tinh_gia_lap: "QR tĩnh (thử nghiệm)",
};

const HANG_HOI_VIEN_LABELS: Record<string, HienThiTrangThai> = {
  dong: { label: "Hạng Đồng", tone: "neutral" },
  bac: { label: "Hạng Bạc", tone: "cobalt" },
  vang: { label: "Hạng Vàng", tone: "amber" },
  kim_cuong: { label: "Hạng Kim cương", tone: "emerald" },
};

const XU_LY_CA_LABELS: Record<string, HienThiTrangThai> = {
  khop: { label: "Khớp sổ", tone: "emerald" },
  khop_so: { label: "Khớp sổ", tone: "emerald" },
  chenh_lech: { label: "Có chênh lệch", tone: "amber" },
  cho_duyet: { label: "Chờ kiểm tra", tone: "amber" },
  da_duyet: { label: "Đã xác nhận", tone: "emerald" },
};

const TINH_TRANG_DUNG_CU_LABELS: Record<string, string> = {
  tot: "Tốt",
  hao_mon: "Hao mòn",
  hu_hong: "Hư hỏng",
  mat: "Thất lạc",
  binh_thuong: "Bình thường",
  san_sang: "Sẵn sàng",
  dang_thue: "Đang thuê",
  hu_hong_mat: "Hư hỏng / Mất",
};

const MUC_DO_SU_CO_LABELS: Record<string, HienThiTrangThai> = {
  thap: { label: "Thấp", tone: "neutral" },
  trung_binh: { label: "Trung bình", tone: "amber" },
  cao: { label: "Cao", tone: "crimson" },
  nghiem_trong: { label: "Nghiêm trọng", tone: "crimson" },
};

const TRANG_THAI_SU_CO_LABELS: Record<string, HienThiTrangThai> = {
  moi: { label: "Mới báo", tone: "amber" },
  da_khac_phuc: { label: "Đã khắc phục", tone: "emerald" },
  moi_tiep_nhan: { label: "Mới tiếp nhận", tone: "amber" },
  dang_xu_ly: { label: "Đang xử lý", tone: "cobalt" },
  da_xu_ly: { label: "Đã xử lý", tone: "emerald" },
  dong_ticket: { label: "Đã đóng", tone: "neutral" },
};

export function nhanTrangThaiLuotDat(raw: string): HienThiTrangThai {
  return LUOT_DAT_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

export function nhanTrangThaiThanhToan(raw: string): HienThiTrangThai {
  return THANH_TOAN_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

export function nhanLoaiGiaoDich(raw: string): HienThiTrangThai {
  return LOAI_GD_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

export function nhanTrangThaiGiaoDich(raw: string): HienThiTrangThai {
  return TRANG_THAI_GD_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

export function nhanPhuongThucThanhToan(raw: string): string {
  return PHUONG_THUC_LABELS[raw] ?? raw;
}

export function nhanHangHoiVien(raw: string): HienThiTrangThai {
  return HANG_HOI_VIEN_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

export function nhanXuLyCa(raw: string): HienThiTrangThai {
  return XU_LY_CA_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

export function nhanTinhTrangDungCu(raw: string): string {
  return TINH_TRANG_DUNG_CU_LABELS[raw] ?? raw;
}

export function nhanMucDoSuCo(raw: string): HienThiTrangThai {
  return MUC_DO_SU_CO_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

const PHIEU_THUE_LABELS: Record<string, HienThiTrangThai> = {
  dang_thue: { label: "Đang thuê", tone: "cobalt" },
  da_tra: { label: "Đã trả", tone: "emerald" },
  hu_hong: { label: "Hư hỏng", tone: "crimson" },
  mat: { label: "Thất lạc", tone: "crimson" },
};

export function nhanTrangThaiPhieuThue(raw: string): HienThiTrangThai {
  return PHIEU_THUE_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

export function nhanTrangThaiSuCo(raw: string): HienThiTrangThai {
  return TRANG_THAI_SU_CO_LABELS[raw] ?? { label: raw, tone: "neutral" };
}

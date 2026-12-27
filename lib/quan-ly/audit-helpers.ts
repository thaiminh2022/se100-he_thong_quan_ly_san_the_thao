export interface KhacBietTruong {
  readonly truong: string;
  readonly truoc: string;
  readonly sau: string;
}

export const NHAN_BANG_NHAT_KY: Record<string, string> = {
  luot_dat: "Lượt đặt sân",
  thanh_toan: "Giao dịch thanh toán",
  nhan_vien: "Nhân viên & phân quyền",
  bang_gia: "Bảng giá",
  ca_lam: "Ca làm việc",
  yeu_cau_hoan_tien: "Yêu cầu hoàn tiền",
  chi_tiet_hoa_don: "Chi tiết hóa đơn",
  phieu_thue_dung_cu: "Phiếu thuê dụng cụ",
  su_co: "Sự cố sân",
  lich_lap_lai: "Lịch lặp lại",
  lich_bao_tri: "Lịch bảo trì",
  phan_hoi_danh_gia: "Phản hồi / đánh giá",
  yeu_cau_du_lieu_ca_nhan: "Yêu cầu dữ liệu cá nhân",
  voucher: "Voucher khuyến mãi",
  yeu_cau_bo_sung_kho: "Yêu cầu bổ sung kho",
  phieu_bao_hong_tai_san: "Phiếu báo hỏng tài sản",
  chi_phi_van_hanh: "Chi phí vận hành",
  giai_dau: "Giải đấu",
  dang_ky_giai_dau: "Đăng ký giải đấu",
};

export const NHAN_HANH_DONG_NHAT_KY: Record<
  string,
  { readonly label: string; readonly tone: "emerald" | "amber" | "crimson" }
> = {
  INSERT: { label: "Thêm mới", tone: "emerald" },
  UPDATE: { label: "Cập nhật", tone: "amber" },
  DELETE: { label: "Xóa", tone: "crimson" },
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SENSITIVE_KEY_REGEX = /(mat_khau|password|secret|token|hash|api_key)/i;
const IGNORED_KEYS = new Set(["updated_at"]);

export function laUuidHopLe(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function nhanBangNhatKy(bang: string): string {
  return NHAN_BANG_NHAT_KY[bang] ?? bang;
}

export function dinhDangGiaTriNhatKy(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Có" : "Không";
  if (typeof value === "number" || typeof value === "string") return String(value);
  return JSON.stringify(value);
}

function laBanGhiObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** So sánh bản chụp JSON trước/sau, bỏ qua trường nhiễu và che mọi trường nhạy cảm (N2). */
export function tinhKhacBietJson(
  duLieuTruoc: unknown,
  duLieuSau: unknown,
): readonly KhacBietTruong[] {
  const truocObj = laBanGhiObject(duLieuTruoc) ? duLieuTruoc : {};
  const sauObj = laBanGhiObject(duLieuSau) ? duLieuSau : {};
  const tatCaKhoa = new Set([...Object.keys(truocObj), ...Object.keys(sauObj)]);

  const ketQua: KhacBietTruong[] = [];
  for (const truong of [...tatCaKhoa].sort()) {
    if (IGNORED_KEYS.has(truong)) continue;

    const giaTriTruoc = truocObj[truong];
    const giaTriSau = sauObj[truong];
    if (JSON.stringify(giaTriTruoc) === JSON.stringify(giaTriSau)) continue;

    const nhayCam = SENSITIVE_KEY_REGEX.test(truong);
    ketQua.push({
      truong,
      truoc: nhayCam && giaTriTruoc !== undefined ? "[Đã ẩn]" : dinhDangGiaTriNhatKy(giaTriTruoc),
      sau: nhayCam && giaTriSau !== undefined ? "[Đã ẩn]" : dinhDangGiaTriNhatKy(giaTriSau),
    });
  }

  return ketQua;
}

export function chuyenNgayVNThanhKhoangUtc(
  tuNgay?: string,
  denNgay?: string,
): { readonly tuIso: string | null; readonly denIso: string | null } {
  const tu = tuNgay?.trim() ?? "";
  const den = denNgay?.trim() ?? "";
  return {
    tuIso: DATE_REGEX.test(tu) ? new Date(`${tu}T00:00:00+07:00`).toISOString() : null,
    denIso: DATE_REGEX.test(den) ? new Date(`${den}T23:59:59.999+07:00`).toISOString() : null,
  };
}

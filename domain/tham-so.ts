// ThamSo – định nghĩa và ràng buộc cấu hình tham số hệ thống (đặc tả mục 6.1).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type KieuThamSo = "integer" | "boolean" | "text";

export type NhomThamSo = "dat_san" | "huy_phat" | "thanh_toan" | "hoi_vien" | "khau_hao";

export interface DinhNghiaThamSo {
  readonly khoa: string;
  readonly nhan: string;
  readonly moTa: string;
  readonly nhom: NhomThamSo;
  readonly kieu: KieuThamSo;
  readonly macDinh: string;
  readonly donVi?: string;
  readonly min?: number;
  readonly max?: number;
  readonly giaTriChoPhep?: readonly string[];
  /**
   * Khóa bí danh cũ đang được một số RPC SQL đọc trực tiếp.
   * Khi cập nhật khóa chuẩn, tầng server đồng bộ thêm khóa này để thay đổi có hiệu lực ngay.
   */
  readonly khoaDongBoPhu?: string;
}

export const NHAN_NHOM_THAM_SO: Record<
  NhomThamSo,
  { readonly tieuDe: string; readonly moTa: string }
> = {
  dat_san: {
    tieuDe: "Đặt sân & Lịch",
    moTa: "Kiểm soát bước giờ, thời gian giữ chỗ, giới hạn đặt trước và nhắc lịch.",
  },
  huy_phat: {
    tieuDe: "Hủy, vắng mặt & phụ phí",
    moTa: "Chính sách hoàn cọc, ngưỡng tính vắng mặt, khóa đặt không cọc và chơi quá giờ.",
  },
  thanh_toan: {
    tieuDe: "Thanh toán & Điều khoản",
    moTa: "Tỷ lệ đặt cọc tối thiểu, phiên bản điều khoản và công tắc mô phỏng sự cố cổng.",
  },
  hoi_vien: {
    tieuDe: "Hội viên & Tích điểm",
    moTa: "Quy đổi điểm thưởng và ngưỡng điểm để nâng hạng Đồng, Bạc, Vàng.",
  },
  khau_hao: {
    tieuDe: "Khấu hao dụng cụ",
    moTa: "Tỷ lệ đề xuất bồi thường khi dụng cụ thuê bị hư hỏng hoặc mất.",
  },
};

export const DANH_MUC_THAM_SO: readonly DinhNghiaThamSo[] = [
  {
    khoa: "buoc_thoi_gian_phut",
    nhan: "Bước thời gian đặt sân",
    moTa: "Độ dài mỗi ô trên lưới lịch trống (phút).",
    nhom: "dat_san",
    kieu: "integer",
    macDinh: "30",
    donVi: "phút",
    giaTriChoPhep: ["15", "30", "60"],
  },
  {
    khoa: "thoi_gian_giu_cho_phut",
    nhan: "Thời gian giữ chỗ chờ cọc",
    moTa: "Quá thời gian này chưa thanh toán, đơn tự chuyển Hết hạn và nhả slot.",
    nhom: "dat_san",
    kieu: "integer",
    macDinh: "10",
    donVi: "phút",
    min: 1,
    max: 120,
  },
  {
    khoa: "dat_truoc_toi_da_ngay",
    nhan: "Đặt trước tối đa",
    moTa: "Số ngày tối đa kể từ hôm nay mà khách được đặt online.",
    nhom: "dat_san",
    kieu: "integer",
    macDinh: "30",
    donVi: "ngày",
    min: 1,
    max: 365,
  },
  {
    khoa: "dat_lap_lai_toi_da_tuan",
    nhan: "Số tuần tối đa cho lịch lặp lại",
    moTa: "Giới hạn số tuần khi lễ tân tạo chuỗi đặt sân cố định.",
    nhom: "dat_san",
    kieu: "integer",
    macDinh: "13",
    donVi: "tuần",
    min: 1,
    max: 52,
  },
  {
    khoa: "dat_lap_lai_toi_da_ngay",
    nhan: "Số ngày tối đa cho lịch lặp lại",
    moTa: "Phạm vi ngày tối đa của một chuỗi lịch lặp lại khách cố định.",
    nhom: "dat_san",
    kieu: "integer",
    macDinh: "90",
    donVi: "ngày",
    min: 7,
    max: 366,
  },
  {
    khoa: "nhac_lich_truoc_phut",
    nhan: "Nhắc lịch trước giờ chơi",
    moTa: "Mốc thời gian xếp hàng đợi email nhắc lịch tự động.",
    nhom: "dat_san",
    kieu: "integer",
    macDinh: "60",
    donVi: "phút",
    min: 5,
    max: 1440,
  },
  {
    khoa: "gio_huy_mien_phi",
    nhan: "Ngưỡng hủy miễn phí",
    moTa: "Số giờ tối thiểu trước giờ bắt đầu để khách được hoàn toàn bộ cọc.",
    nhom: "huy_phat",
    kieu: "integer",
    macDinh: "24",
    donVi: "giờ",
    min: 0,
    max: 168,
  },
  {
    khoa: "tre_check_in_vang_mat_phut",
    nhan: "Ngưỡng trễ check-in tính vắng mặt",
    moTa: "Quá số phút này sau giờ bắt đầu mà chưa check-in sẽ chuyển Vắng mặt.",
    nhom: "huy_phat",
    kieu: "integer",
    macDinh: "15",
    donVi: "phút",
    min: 5,
    max: 120,
    khoaDongBoPhu: "tre_check_in_phut",
  },
  {
    khoa: "nguong_diem_phat_ep_coc",
    nhan: "Ngưỡng điểm phạt ép đặt cọc",
    moTa: "Khách có số điểm phạt no-show vượt quá ngưỡng này bắt buộc đặt cọc.",
    nhom: "huy_phat",
    kieu: "integer",
    macDinh: "3",
    donVi: "điểm",
    min: 0,
    max: 20,
    khoaDongBoPhu: "diem_phat_khoa_khong_coc",
  },
  {
    khoa: "choi_qua_gio_phu_phi_phut",
    nhan: "Ngưỡng chơi quá giờ tính phụ phí",
    moTa: "Chơi quá giờ kết thúc vượt ngưỡng này (khi slot kế trống) sẽ đề xuất phụ phí.",
    nhom: "huy_phat",
    kieu: "integer",
    macDinh: "15",
    donVi: "phút",
    min: 0,
    max: 120,
  },
  {
    khoa: "ty_le_coc_toi_thieu",
    nhan: "Tỷ lệ cọc tối thiểu",
    moTa: "Phần trăm tiền sân yêu cầu đặt cọc khi tạo lượt đặt mới.",
    nhom: "thanh_toan",
    kieu: "integer",
    macDinh: "30",
    donVi: "%",
    min: 0,
    max: 100,
  },
  {
    khoa: "phien_ban_dieu_khoan",
    nhan: "Phiên bản điều khoản hiện hành",
    moTa: "Lưu kèm mỗi lượt đặt để đối chiếu nội dung chính sách khách đã xác nhận.",
    nhom: "thanh_toan",
    kieu: "text",
    macDinh: "v1.0-2026-12-01",
  },
  {
    khoa: "cong_thanh_toan_dang_loi",
    nhan: "Mô phỏng cổng thanh toán gặp sự cố",
    moTa: "Bật khi cần diễn tập dự phòng: ẩn thanh toán online và cho giữ chỗ trả tại quầy.",
    nhom: "thanh_toan",
    kieu: "boolean",
    macDinh: "false",
  },
  {
    khoa: "diem_tich_luy_moi_vnd",
    nhan: "Mức chi tiêu để tích 1 điểm",
    moTa: "Số VNĐ chi tiêu hợp lệ tương ứng với 1 điểm thưởng hội viên.",
    nhom: "hoi_vien",
    kieu: "integer",
    macDinh: "10000",
    donVi: "đ/điểm",
    min: 1000,
    max: 1_000_000,
  },
  {
    khoa: "nguong_hang_dong",
    nhan: "Điểm tối thiểu hạng Đồng",
    moTa: "Tổng điểm tích lũy để đạt hạng Đồng.",
    nhom: "hoi_vien",
    kieu: "integer",
    macDinh: "100",
    donVi: "điểm",
    min: 1,
    max: 100_000,
  },
  {
    khoa: "nguong_hang_bac",
    nhan: "Điểm tối thiểu hạng Bạc",
    moTa: "Tổng điểm tích lũy để đạt hạng Bạc (phải lớn hơn hạng Đồng).",
    nhom: "hoi_vien",
    kieu: "integer",
    macDinh: "500",
    donVi: "điểm",
    min: 1,
    max: 100_000,
  },
  {
    khoa: "nguong_hang_vang",
    nhan: "Điểm tối thiểu hạng Vàng",
    moTa: "Tổng điểm tích lũy để đạt hạng Vàng (phải lớn hơn hạng Bạc).",
    nhom: "hoi_vien",
    kieu: "integer",
    macDinh: "1500",
    donVi: "điểm",
    min: 1,
    max: 100_000,
  },
  {
    khoa: "khau_hao_hu_hong_nhe_pct",
    nhan: "Đề xuất đền bù hỏng nhẹ",
    moTa: "Phần trăm giá trị mua mới đề xuất khi dụng cụ hư hỏng nhẹ.",
    nhom: "khau_hao",
    kieu: "integer",
    macDinh: "30",
    donVi: "%",
    min: 0,
    max: 100,
  },
  {
    khoa: "khau_hao_hu_hong_nang_pct",
    nhan: "Đề xuất đền bù hỏng nặng",
    moTa: "Phần trăm giá trị mua mới đề xuất khi dụng cụ hư hỏng nặng.",
    nhom: "khau_hao",
    kieu: "integer",
    macDinh: "70",
    donVi: "%",
    min: 0,
    max: 100,
  },
  {
    khoa: "khau_hao_mat_pct",
    nhan: "Đề xuất đền bù làm mất",
    moTa: "Phần trăm giá trị mua mới đề xuất khi khách làm mất dụng cụ.",
    nhom: "khau_hao",
    kieu: "integer",
    macDinh: "100",
    donVi: "%",
    min: 0,
    max: 100,
  },
];

const BAN_DO_THAM_SO = new Map(DANH_MUC_THAM_SO.map((d) => [d.khoa, d]));

export function timDinhNghiaThamSo(khoa: string): DinhNghiaThamSo | null {
  return BAN_DO_THAM_SO.get(khoa) ?? null;
}

export type KetQuaKiemTraThamSo =
  | { readonly ok: true; readonly dinhNghia: DinhNghiaThamSo; readonly giaTri: string }
  | { readonly ok: false; readonly thongBao: string };

export function kiemTraGiaTriThamSo(khoa: string, rawValue: string): KetQuaKiemTraThamSo {
  const dinhNghia = timDinhNghiaThamSo(khoa);
  if (!dinhNghia) {
    return { ok: false, thongBao: "Mã tham số không nằm trong danh mục cho phép cấu hình." };
  }

  const trimmed = rawValue.trim();

  if (dinhNghia.kieu === "boolean") {
    if (trimmed !== "true" && trimmed !== "false") {
      return {
        ok: false,
        thongBao: `${dinhNghia.nhan} chỉ nhận giá trị bật (true) hoặc tắt (false).`,
      };
    }
    return { ok: true, dinhNghia, giaTri: trimmed };
  }

  if (dinhNghia.kieu === "text") {
    if (trimmed.length === 0) {
      return { ok: false, thongBao: `${dinhNghia.nhan} không được để trống.` };
    }
    if (trimmed.length > 64) {
      return { ok: false, thongBao: `${dinhNghia.nhan} tối đa 64 ký tự.` };
    }
    return { ok: true, dinhNghia, giaTri: trimmed };
  }

  if (!/^-?\d+$/.test(trimmed)) {
    return { ok: false, thongBao: `${dinhNghia.nhan} phải là số nguyên.` };
  }

  const num = Number(trimmed);
  if (!Number.isSafeInteger(num)) {
    return { ok: false, thongBao: `${dinhNghia.nhan} vượt quá phạm vi số nguyên an toàn.` };
  }

  if (dinhNghia.giaTriChoPhep && !dinhNghia.giaTriChoPhep.includes(String(num))) {
    return {
      ok: false,
      thongBao: `${dinhNghia.nhan} chỉ chấp nhận một trong các giá trị: ${dinhNghia.giaTriChoPhep.join(", ")}.`,
    };
  }

  if (dinhNghia.min !== undefined && num < dinhNghia.min) {
    return {
      ok: false,
      thongBao: `${dinhNghia.nhan} phải lớn hơn hoặc bằng ${dinhNghia.min}${dinhNghia.donVi ? ` ${dinhNghia.donVi}` : ""}.`,
    };
  }

  if (dinhNghia.max !== undefined && num > dinhNghia.max) {
    return {
      ok: false,
      thongBao: `${dinhNghia.nhan} phải nhỏ hơn hoặc bằng ${dinhNghia.max}${dinhNghia.donVi ? ` ${dinhNghia.donVi}` : ""}.`,
    };
  }

  return { ok: true, dinhNghia, giaTri: String(num) };
}

function docSoNguyen(banDo: ReadonlyMap<string, string>, khoa: string, macDinh: number): number {
  const raw = banDo.get(khoa);
  if (raw === undefined || !/^\d+$/.test(raw)) return macDinh;
  return Number(raw);
}

/** Kiểm tra ràng buộc liên tham số (ngưỡng hạng hội viên và tỷ lệ khấu hao tăng dần). */
export function kiemTraRangBuocCheoThamSo(
  giaTriSauCapNhat: ReadonlyMap<string, string>,
): string | null {
  const dong = docSoNguyen(giaTriSauCapNhat, "nguong_hang_dong", 100);
  const bac = docSoNguyen(giaTriSauCapNhat, "nguong_hang_bac", 500);
  const vang = docSoNguyen(giaTriSauCapNhat, "nguong_hang_vang", 1500);
  if (!(dong < bac && bac < vang)) {
    return "Ngưỡng điểm hội viên phải tăng dần: Đồng < Bạc < Vàng.";
  }

  const nhe = docSoNguyen(giaTriSauCapNhat, "khau_hao_hu_hong_nhe_pct", 30);
  const nang = docSoNguyen(giaTriSauCapNhat, "khau_hao_hu_hong_nang_pct", 70);
  const mat = docSoNguyen(giaTriSauCapNhat, "khau_hao_mat_pct", 100);
  if (!(nhe <= nang && nang <= mat)) {
    return "Tỷ lệ khấu hao phải không giảm dần: Hỏng nhẹ ≤ Hỏng nặng ≤ Mất.";
  }

  return null;
}

export interface BanGhiThamSoDB {
  readonly khoa: string;
  readonly gia_tri: string;
  readonly kieu_du_lieu: KieuThamSo;
  readonly mo_ta: string;
}

/** Tạo danh sách bản ghi cập nhật (gồm khóa bí danh SQL cũ nếu có). */
export function taoBanGhiDongBoThamSo(
  dinhNghia: DinhNghiaThamSo,
  giaTri: string,
): readonly BanGhiThamSoDB[] {
  const chinh: BanGhiThamSoDB = {
    khoa: dinhNghia.khoa,
    gia_tri: giaTri,
    kieu_du_lieu: dinhNghia.kieu,
    mo_ta: dinhNghia.moTa,
  };
  if (!dinhNghia.khoaDongBoPhu) return [chinh];
  return [
    chinh,
    {
      khoa: dinhNghia.khoaDongBoPhu,
      gia_tri: giaTri,
      kieu_du_lieu: dinhNghia.kieu,
      mo_ta: `${dinhNghia.moTa} (đồng bộ từ ${dinhNghia.khoa})`,
    },
  ];
}

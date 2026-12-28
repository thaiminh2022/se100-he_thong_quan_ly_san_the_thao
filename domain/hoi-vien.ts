export type HangHoiVien = "thuong" | "dong" | "bac" | "vang";
export type DoiTuongVoucher = "khach_vang_lai" | HangHoiVien;
export type LoaiGiamVoucher = "phan_tram" | "so_tien";

export const TAT_CA_DOI_TUONG_VOUCHER: readonly DoiTuongVoucher[] = [
  "khach_vang_lai",
  "thuong",
  "dong",
  "bac",
  "vang",
];

export const NHAN_DOI_TUONG_VOUCHER: Record<DoiTuongVoucher, string> = {
  khach_vang_lai: "Khách vãng lai",
  thuong: "Thường",
  dong: "Đồng",
  bac: "Bạc",
  vang: "Vàng",
};

export interface CauHinhHoiVien {
  readonly vndMoiDiem: number;
  readonly nguongDong: number;
  readonly nguongBac: number;
  readonly nguongVang: number;
}

export interface ThongTinVoucher {
  readonly maVoucher: string;
  readonly loaiGiam: LoaiGiamVoucher;
  readonly giaTri: number;
  readonly giamToiDa: number | null;
  readonly donToiThieu: number;
  readonly hangToiThieu: HangHoiVien;
  readonly hangApDung?: readonly DoiTuongVoucher[] | null;
  readonly soLuotToiDa: number | null;
  readonly daDung: number;
  readonly hieuLucTu: string; // YYYY-MM-DD
  readonly hetHanTu: string | null; // YYYY-MM-DD (exclusive)
  readonly trangThai: "cho_duyet" | "da_duyet" | "tam_dung" | "het_han";
}

export const CAU_HINH_HOI_VIEN_MAC_DINH: CauHinhHoiVien = {
  vndMoiDiem: 10_000,
  nguongDong: 100,
  nguongBac: 500,
  nguongVang: 1_500,
};

const THU_TU_HANG: Record<HangHoiVien, number> = {
  thuong: 0,
  dong: 1,
  bac: 2,
  vang: 3,
};

export const NHAN_HANG_HOI_VIEN: Record<HangHoiVien, string> = {
  thuong: "Thường",
  dong: "Đồng",
  bac: "Bạc",
  vang: "Vàng",
};

export class HoiVien {
  private readonly cauHinh: CauHinhHoiVien;

  constructor(cauHinh: Partial<CauHinhHoiVien> = {}) {
    this.cauHinh = {
      vndMoiDiem: cauHinh.vndMoiDiem ?? CAU_HINH_HOI_VIEN_MAC_DINH.vndMoiDiem,
      nguongDong: cauHinh.nguongDong ?? CAU_HINH_HOI_VIEN_MAC_DINH.nguongDong,
      nguongBac: cauHinh.nguongBac ?? CAU_HINH_HOI_VIEN_MAC_DINH.nguongBac,
      nguongVang: cauHinh.nguongVang ?? CAU_HINH_HOI_VIEN_MAC_DINH.nguongVang,
    };
    if (!Number.isInteger(this.cauHinh.vndMoiDiem) || this.cauHinh.vndMoiDiem <= 0) {
      throw new Error("vndMoiDiem phải là số nguyên dương.");
    }
  }

  xacDinhHang(diemTichLuy: number): HangHoiVien {
    if (!Number.isInteger(diemTichLuy) || diemTichLuy < 0) {
      throw new Error("Điểm tích lũy phải là số nguyên không âm.");
    }
    if (diemTichLuy >= this.cauHinh.nguongVang) return "vang";
    if (diemTichLuy >= this.cauHinh.nguongBac) return "bac";
    if (diemTichLuy >= this.cauHinh.nguongDong) return "dong";
    return "thuong";
  }

  tinhDiemTichLuy(soTienHopLeVnd: number): number {
    if (!Number.isInteger(soTienHopLeVnd) || soTienHopLeVnd < 0) {
      throw new Error("Số tiền hợp lệ phải là số nguyên không âm.");
    }
    return Math.floor(soTienHopLeVnd / this.cauHinh.vndMoiDiem);
  }

  tinhGiamGiaVoucher(input: {
    readonly voucher: ThongTinVoucher;
    readonly tongTruocGiam: number;
    readonly hangKhachHang: DoiTuongVoucher;
    readonly ngayHienTaiYYYYMMDD: string;
  }):
    | { readonly ok: true; readonly soTienGiam: number }
    | { readonly ok: false; readonly lyDo: string } {
    const { voucher, tongTruocGiam, hangKhachHang, ngayHienTaiYYYYMMDD } = input;
    if (!Number.isInteger(tongTruocGiam) || tongTruocGiam < 0) {
      return { ok: false, lyDo: "Tổng tiền hóa đơn không hợp lệ." };
    }
    if (voucher.trangThai !== "da_duyet") {
      return { ok: false, lyDo: "Voucher chưa được Chủ trung tâm phê duyệt hoặc đang tạm dừng." };
    }
    if (
      ngayHienTaiYYYYMMDD < voucher.hieuLucTu ||
      (voucher.hetHanTu !== null && ngayHienTaiYYYYMMDD >= voucher.hetHanTu)
    ) {
      return { ok: false, lyDo: "Voucher đã hết hạn hoặc chưa đến ngày hiệu lực." };
    }
    if (voucher.soLuotToiDa !== null && voucher.daDung >= voucher.soLuotToiDa) {
      return { ok: false, lyDo: "Voucher đã hết lượt sử dụng." };
    }
    if (voucher.hangApDung && voucher.hangApDung.length > 0) {
      if (!voucher.hangApDung.includes(hangKhachHang)) {
        return {
          ok: false,
          lyDo: "Đối tượng hoặc hạng hội viên chưa thuộc phạm vi áp dụng voucher.",
        };
      }
    } else if (
      hangKhachHang === "khach_vang_lai"
        ? voucher.hangToiThieu !== "thuong"
        : THU_TU_HANG[hangKhachHang] < THU_TU_HANG[voucher.hangToiThieu]
    ) {
      return { ok: false, lyDo: "Hạng hội viên chưa đủ điều kiện áp dụng voucher." };
    }
    if (tongTruocGiam < voucher.donToiThieu) {
      return { ok: false, lyDo: "Chưa đạt giá trị đơn tối thiểu để áp dụng voucher." };
    }

    let giam =
      voucher.loaiGiam === "phan_tram"
        ? Math.round((tongTruocGiam * voucher.giaTri) / 100)
        : voucher.giaTri;

    if (voucher.loaiGiam === "phan_tram" && voucher.giamToiDa !== null) {
      giam = Math.min(giam, voucher.giamToiDa);
    }

    giam = Math.min(giam, tongTruocGiam);
    if (giam <= 0) {
      return { ok: false, lyDo: "Số tiền giảm bằng 0." };
    }

    return { ok: true, soTienGiam: giam };
  }
}

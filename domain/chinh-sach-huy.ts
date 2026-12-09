// ChinhSachHuy – tính phí hủy và hoàn cọc theo chính sách lúc đặt (đặc tả C4, mục 6.1, 6.5).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type LoaiHuy = "khach_huy" | "vang_mat";

export interface TuyChonChinhSachHuy {
  /** Số giờ tối thiểu trước giờ bắt đầu để được hoàn toàn bộ cọc (mặc định 24 giờ, mục 6.1). */
  readonly gioHuyMienPhi?: number;
}

export interface YeuCauTinhHuy {
  readonly gioBatDau: Date;
  readonly thoiDiemHuy: Date;
  /** Tổng tiền cọc / tiền đã thu của lượt đặt (số nguyên VNĐ không âm). */
  readonly tienCocDaThu: number;
  /** Số tiền cọc yêu cầu theo chính sách lúc đặt (mặc định bằng tienCocDaThu). */
  readonly tienCocYeuCau?: number;
  readonly loai?: LoaiHuy;
}

export interface KetQuaHuy {
  readonly duocHoanCoc: boolean;
  /** Phí hủy (số nguyên VNĐ không âm). */
  readonly phiHuy: number;
  /** Số tiền hoàn lại cho khách (số nguyên VNĐ không âm). */
  readonly tienHoan: number;
}

const MOT_GIO_MS = 60 * 60 * 1000;

function kiemTraTienCoc(giaTri: number, tenTruong: string): void {
  if (!Number.isInteger(giaTri) || giaTri < 0) {
    throw new Error(`${tenTruong} phải là số nguyên VNĐ không âm.`);
  }
}

export class ChinhSachHuy {
  readonly gioHuyMienPhi: number;

  constructor(tuyChon: TuyChonChinhSachHuy = {}) {
    const gioHuyMienPhi = tuyChon.gioHuyMienPhi ?? 24;
    if (!Number.isFinite(gioHuyMienPhi) || gioHuyMienPhi < 0) {
      throw new Error("Số giờ hủy miễn phí phải là số không âm.");
    }
    this.gioHuyMienPhi = gioHuyMienPhi;
  }

  /**
   * Tính phí hủy và tiền hoàn:
   * - Hủy trước >= gioHuyMienPhi giờ: hoàn toàn bộ cọc (phiHuy = 0).
   * - Hủy muộn hoặc vắng mặt: phí hủy bằng số cọc đã yêu cầu (mục 6.1).
   */
  tinhKetQuaHuy(yeuCau: YeuCauTinhHuy): KetQuaHuy {
    kiemTraTienCoc(yeuCau.tienCocDaThu, "Tiền cọc đã thu");
    const tienCocYeuCau = yeuCau.tienCocYeuCau ?? yeuCau.tienCocDaThu;
    kiemTraTienCoc(tienCocYeuCau, "Tiền cọc yêu cầu");

    if (Number.isNaN(yeuCau.gioBatDau.getTime()) || Number.isNaN(yeuCau.thoiDiemHuy.getTime())) {
      throw new Error("Thời điểm giờ bắt đầu hoặc thời điểm hủy không hợp lệ.");
    }

    const loai = yeuCau.loai ?? "khach_huy";
    const khoangCachMs = yeuCau.gioBatDau.getTime() - yeuCau.thoiDiemHuy.getTime();
    const truocMocMienPhi = loai === "khach_huy" && khoangCachMs >= this.gioHuyMienPhi * MOT_GIO_MS;

    if (truocMocMienPhi) {
      return {
        duocHoanCoc: true,
        phiHuy: 0,
        tienHoan: yeuCau.tienCocDaThu,
      };
    }

    const phiHuy = tienCocYeuCau;
    const tienHoan = Math.max(0, yeuCau.tienCocDaThu - phiHuy);
    return {
      duocHoanCoc: false,
      phiHuy,
      tienHoan,
    };
  }
}

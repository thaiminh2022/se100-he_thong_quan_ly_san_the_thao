// ChienLuocGiamGia – áp dụng Strategy Pattern (đa hình OOP) cho tính giảm giá hóa đơn
// theo docs/dac-ta.md mục 6.3 và mục 7 (mở rộng biến thể không phải sửa luồng chính HoaDon).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type GiamGia =
  | {
      readonly ma?: string;
      readonly loai: "so_tien";
      readonly soTien: number;
    }
  | {
      readonly ma?: string;
      readonly loai: "phan_tram";
      /** Phần trăm giảm trong khoảng [0, 100]. */
      readonly phanTram: number;
      /** Mức giảm tối đa (số nguyên VNĐ không âm), tùy chọn. */
      readonly toiDa?: number;
    };

/** Giao diện chung cho mọi chiến lược tính giảm giá (Open/Closed). */
export interface ChienLuocGiamGia {
  readonly ma?: string;
  /** Trả về số tiền giảm (số nguyên VNĐ >= 0) trên tổng trước giảm. */
  tinhSoTienGiam(truocGiam: number): number;
  /** Mô tả ngắn phục vụ đối soát và hiển thị trên hóa đơn. */
  moTa(): string;
}

function kiemTraSoNguyenKhongAm(giaTri: number, tenTruong: string): void {
  if (!Number.isInteger(giaTri) || giaTri < 0) {
    throw new Error(`${tenTruong} phải là số nguyên VNĐ không âm.`);
  }
}

export class GiamGiaTheoSoTien implements ChienLuocGiamGia {
  readonly ma?: string;
  readonly soTien: number;

  constructor(soTien: number, ma?: string) {
    kiemTraSoNguyenKhongAm(soTien, "Số tiền giảm giá");
    this.soTien = soTien;
    this.ma = ma;
  }

  tinhSoTienGiam(truocGiam: number): number {
    kiemTraSoNguyenKhongAm(truocGiam, "Tổng tiền trước giảm");
    return Math.min(this.soTien, truocGiam);
  }

  moTa(): string {
    return this.ma ? `Giảm ${this.soTien}đ (${this.ma})` : `Giảm ${this.soTien}đ`;
  }
}

export class GiamGiaTheoPhanTram implements ChienLuocGiamGia {
  readonly ma?: string;
  readonly phanTram: number;
  readonly toiDa?: number;

  constructor(phanTram: number, toiDa?: number, ma?: string) {
    if (!Number.isFinite(phanTram) || phanTram < 0 || phanTram > 100) {
      throw new Error("Phần trăm giảm giá phải nằm trong khoảng 0–100.");
    }
    if (toiDa !== undefined) {
      kiemTraSoNguyenKhongAm(toiDa, "Mức giảm tối đa");
    }
    this.phanTram = phanTram;
    this.toiDa = toiDa;
    this.ma = ma;
  }

  tinhSoTienGiam(truocGiam: number): number {
    kiemTraSoNguyenKhongAm(truocGiam, "Tổng tiền trước giảm");
    const theoPhanTram = Math.round((truocGiam * this.phanTram) / 100);
    const sauGioiHan = this.toiDa !== undefined ? Math.min(theoPhanTram, this.toiDa) : theoPhanTram;
    return Math.min(sauGioiHan, truocGiam);
  }

  moTa(): string {
    const phanTran = this.toiDa !== undefined ? `, tối đa ${this.toiDa}đ` : "";
    const phanMa = this.ma ? ` (${this.ma})` : "";
    return `Giảm ${this.phanTram}%${phanTran}${phanMa}`;
  }
}

export function taoChienLuocGiamGia(giamGia: GiamGia): ChienLuocGiamGia {
  if (giamGia.loai === "so_tien") {
    return new GiamGiaTheoSoTien(giamGia.soTien, giamGia.ma);
  }
  return new GiamGiaTheoPhanTram(giamGia.phanTram, giamGia.toiDa, giamGia.ma);
}

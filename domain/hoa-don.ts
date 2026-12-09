// HoaDon – hóa đơn gộp theo công thức mục 6.3 (đặc tả D3, D4, mục 6.3–6.4).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type LoaiDichVu = "fb" | "thue_dung_cu";

export interface DongDichVu {
  readonly ten: string;
  readonly loai: LoaiDichVu;
  /** Số lượng nguyên dương (> 0). */
  readonly soLuong: number;
  /** Đơn giá số nguyên VNĐ không âm. */
  readonly donGia: number;
}

export interface PhiPhatSinh {
  readonly moTa: string;
  /** Số tiền số nguyên VNĐ không âm. */
  readonly soTien: number;
}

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

export type LoaiGiaoDich = "thu" | "hoan";
export type TrangThaiGiaoDich = "thanh_cong" | "cho_xu_ly" | "that_bai";

export interface GiaoDichThanhToan {
  readonly loai: LoaiGiaoDich;
  readonly trangThai: TrangThaiGiaoDich;
  /** Số tiền số nguyên VNĐ dương (> 0). */
  readonly soTien: number;
}

/** Trạng thái thanh toán quản lý độc lập với trạng thái lượt đặt (mục 6.4). */
export type TrangThaiThanhToan = "chua_thu" | "thu_mot_phan" | "da_thu_du" | "cho_hoan" | "da_hoan";

export interface DauVaoHoaDon {
  readonly tienSan: number;
  readonly cacDichVu?: readonly DongDichVu[];
  readonly cacPhiPhatSinh?: readonly PhiPhatSinh[];
  readonly cacGiamGia?: readonly GiamGia[];
  /** Cọc dụng cụ có thể hoàn, theo dõi riêng khỏi doanh thu thuê (D3, mục 6.3). */
  readonly cocDungCu?: number;
  readonly cacGiaoDich?: readonly GiaoDichThanhToan[];
}

function kiemTraSoNguyenKhongAm(giaTri: number, tenTruong: string): void {
  if (!Number.isInteger(giaTri) || giaTri < 0) {
    throw new Error(`${tenTruong} phải là số nguyên VNĐ không âm.`);
  }
}

function kiemTraSoNguyenDuong(giaTri: number, tenTruong: string): void {
  if (!Number.isInteger(giaTri) || giaTri <= 0) {
    throw new Error(`${tenTruong} phải là số nguyên lớn hơn 0.`);
  }
}

export class HoaDon {
  readonly tienSan: number;
  /** Cọc dụng cụ tách riêng, không tính vào doanh thu thuê hay tổng phải trả. */
  readonly cocDungCu: number;
  readonly #cacDichVu: DongDichVu[] = [];
  readonly #cacPhiPhatSinh: PhiPhatSinh[] = [];
  readonly #cacGiamGia: GiamGia[] = [];
  readonly #cacGiaoDich: GiaoDichThanhToan[] = [];

  constructor(dauVao: DauVaoHoaDon) {
    kiemTraSoNguyenKhongAm(dauVao.tienSan, "Tiền sân");
    const cocDungCu = dauVao.cocDungCu ?? 0;
    kiemTraSoNguyenKhongAm(cocDungCu, "Cọc dụng cụ");

    this.tienSan = dauVao.tienSan;
    this.cocDungCu = cocDungCu;

    for (const dv of dauVao.cacDichVu ?? []) {
      this.themDichVu(dv);
    }
    for (const phi of dauVao.cacPhiPhatSinh ?? []) {
      this.themPhiPhatSinh(phi);
    }
    for (const giam of dauVao.cacGiamGia ?? []) {
      this.themGiamGia(giam);
    }
    for (const gd of dauVao.cacGiaoDich ?? []) {
      this.ghiNhanGiaoDich(gd);
    }
  }

  get cacDichVu(): readonly DongDichVu[] {
    return this.#cacDichVu;
  }

  get cacPhiPhatSinh(): readonly PhiPhatSinh[] {
    return this.#cacPhiPhatSinh;
  }

  get cacGiamGia(): readonly GiamGia[] {
    return this.#cacGiamGia;
  }

  get cacGiaoDich(): readonly GiaoDichThanhToan[] {
    return this.#cacGiaoDich;
  }

  themDichVu(dong: DongDichVu): void {
    kiemTraSoNguyenDuong(dong.soLuong, "Số lượng dịch vụ");
    kiemTraSoNguyenKhongAm(dong.donGia, "Đơn giá dịch vụ");
    this.#cacDichVu.push({ ...dong });
  }

  themPhiPhatSinh(phi: PhiPhatSinh): void {
    kiemTraSoNguyenKhongAm(phi.soTien, "Phí phát sinh");
    this.#cacPhiPhatSinh.push({ ...phi });
  }

  themGiamGia(giamGia: GiamGia): void {
    if (giamGia.loai === "so_tien") {
      kiemTraSoNguyenKhongAm(giamGia.soTien, "Số tiền giảm giá");
    } else {
      if (!Number.isFinite(giamGia.phanTram) || giamGia.phanTram < 0 || giamGia.phanTram > 100) {
        throw new Error("Phần trăm giảm giá phải nằm trong khoảng 0–100.");
      }
      if (giamGia.toiDa !== undefined) {
        kiemTraSoNguyenKhongAm(giamGia.toiDa, "Mức giảm tối đa");
      }
    }
    this.#cacGiamGia.push({ ...giamGia });
  }

  /** Giao dịch thanh toán bất biến (chỉ thêm); tổng hoàn không vượt tổng đã thu (D4). */
  ghiNhanGiaoDich(giaoDich: GiaoDichThanhToan): void {
    kiemTraSoNguyenDuong(giaoDich.soTien, "Số tiền giao dịch");
    if (giaoDich.loai === "hoan" && giaoDich.trangThai === "thanh_cong") {
      if (this.tongHoanThanhCong + giaoDich.soTien > this.tongThuThanhCong) {
        throw new Error("Tổng tiền hoàn không được vượt quá khoản đã thu thành công.");
      }
    }
    this.#cacGiaoDich.push({ ...giaoDich });
  }

  /** Tổng tiền dịch vụ F&B và phí thuê dụng cụ (không gồm cọc dụng cụ). */
  get tongDichVu(): number {
    return this.#cacDichVu.reduce((tong, d) => tong + d.soLuong * d.donGia, 0);
  }

  get tongPhiPhatSinh(): number {
    return this.#cacPhiPhatSinh.reduce((tong, p) => tong + p.soTien, 0);
  }

  get tongGiamGia(): number {
    const truocGiam = this.tienSan + this.tongDichVu + this.tongPhiPhatSinh;
    const tongTho = this.#cacGiamGia.reduce((tong, g) => {
      if (g.loai === "so_tien") {
        return tong + g.soTien;
      }
      const theoPhanTram = Math.round((truocGiam * g.phanTram) / 100);
      return tong + (g.toiDa !== undefined ? Math.min(theoPhanTram, g.toiDa) : theoPhanTram);
    }, 0);
    return Math.min(tongTho, truocGiam);
  }

  /** Tổng phải trả = Tiền sân + Dịch vụ + Phí phát sinh - Giảm giá (mục 6.3). */
  get tongPhaiTra(): number {
    return this.tienSan + this.tongDichVu + this.tongPhiPhatSinh - this.tongGiamGia;
  }

  get tongThuThanhCong(): number {
    return this.#cacGiaoDich
      .filter((g) => g.loai === "thu" && g.trangThai === "thanh_cong")
      .reduce((tong, g) => tong + g.soTien, 0);
  }

  get tongHoanThanhCong(): number {
    return this.#cacGiaoDich
      .filter((g) => g.loai === "hoan" && g.trangThai === "thanh_cong")
      .reduce((tong, g) => tong + g.soTien, 0);
  }

  /** Còn phải thu = Tổng phải trả - (Thu thành công - Hoàn thành công); âm thì là tiền cần hoàn. */
  get conPhaiThu(): number {
    return this.tongPhaiTra - (this.tongThuThanhCong - this.tongHoanThanhCong);
  }

  /** Số tiền cần hoàn cho khách (số nguyên VNĐ >= 0). */
  get tienCanHoan(): number {
    return this.conPhaiThu < 0 ? -this.conPhaiThu : 0;
  }

  get trangThaiThanhToan(): TrangThaiThanhToan {
    const conLai = this.conPhaiThu;
    if (conLai < 0) return "cho_hoan";
    if (this.tongHoanThanhCong > 0 && this.tongThuThanhCong === this.tongHoanThanhCong) {
      return "da_hoan";
    }
    if (conLai === 0) return "da_thu_du";
    if (this.tongThuThanhCong - this.tongHoanThanhCong === 0) return "chua_thu";
    return "thu_mot_phan";
  }
}

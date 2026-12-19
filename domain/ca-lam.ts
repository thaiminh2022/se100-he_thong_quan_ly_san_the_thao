// CaLam – quản lý ca làm việc, đối soát thu chi và chênh lệch (đặc tả G1, D5, T11).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type TrangThaiCaLam = "dang_mo" | "da_chot";
export type TrangThaiXuLyChenhLech = "khong_chenh_lech" | "cho_xu_ly" | "da_xu_ly";
export type PhuongThucCaLam =
  "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap" | "cong_online_gia_lap";

export interface GiaoDichCaLam {
  readonly loai: "thu" | "hoan";
  readonly phuongThuc: PhuongThucCaLam;
  readonly soTien: number;
}

export interface YeuCauChotCa {
  readonly thucTeTienMat: number;
  readonly thucTePos: number;
  readonly thucTeQr: number;
  readonly lyDoChenhLech?: string;
  readonly nguoiPhuTrachId?: string;
  readonly thoiDiemChot?: Date;
}

export interface KetQuaDoiSoatCa {
  readonly chenhLechTienMat: number;
  readonly chenhLechPos: number;
  readonly chenhLechQr: number;
  readonly tongChenhLech: number;
  readonly trangThaiXuLy: TrangThaiXuLyChenhLech;
}

function kiemTraNguyenKhongAm(giaTri: number, tenTruong: string): void {
  if (!Number.isInteger(giaTri) || giaTri < 0) {
    throw new Error(`${tenTruong} phải là số nguyên VNĐ không âm.`);
  }
}

export class CaLam {
  readonly maCa: string;
  readonly nhanVienId: string;
  readonly tienMatDauCa: number;
  readonly thoiDiemMo: Date;

  #trangThai: TrangThaiCaLam = "dang_mo";
  #thoiDiemChot: Date | null = null;
  #duKienTienMat = 0;
  #duKienPos = 0;
  #duKienQr = 0;
  #duKienOnline = 0;
  #duKienHoanTien = 0;
  // Tiền hoàn trong ca theo kênh: đi ra khỏi két/POS/QR nên trừ khi đối soát.
  #hoanTienMat = 0;
  #hoanPos = 0;
  #hoanQr = 0;
  #thucTeTienMat: number | null = null;
  #thucTePos: number | null = null;
  #thucTeQr: number | null = null;
  #chenhLechTienMat = 0;
  #chenhLechPos = 0;
  #chenhLechQr = 0;
  #lyDoChenhLech: string | null = null;
  #nguoiPhuTrachId: string | null = null;
  #trangThaiXuLy: TrangThaiXuLyChenhLech = "khong_chenh_lech";

  constructor(dauVao: {
    readonly maCa: string;
    readonly nhanVienId: string;
    readonly tienMatDauCa?: number;
    readonly thoiDiemMo?: Date;
  }) {
    if (dauVao.maCa.trim().length === 0) {
      throw new Error("Mã ca làm không được để trống.");
    }
    if (dauVao.nhanVienId.trim().length === 0) {
      throw new Error("Nhân viên mở ca không được để trống.");
    }
    const tienMatDauCa = dauVao.tienMatDauCa ?? 0;
    kiemTraNguyenKhongAm(tienMatDauCa, "Tiền mặt đầu ca");

    this.maCa = dauVao.maCa.trim();
    this.nhanVienId = dauVao.nhanVienId.trim();
    this.tienMatDauCa = tienMatDauCa;
    this.thoiDiemMo = dauVao.thoiDiemMo ? new Date(dauVao.thoiDiemMo.getTime()) : new Date();
  }

  get trangThai(): TrangThaiCaLam {
    return this.#trangThai;
  }

  get thoiDiemChot(): Date | null {
    return this.#thoiDiemChot ? new Date(this.#thoiDiemChot.getTime()) : null;
  }

  get duKienTienMat(): number {
    return this.#duKienTienMat;
  }

  get duKienPos(): number {
    return this.#duKienPos;
  }

  get duKienQr(): number {
    return this.#duKienQr;
  }

  get duKienOnline(): number {
    return this.#duKienOnline;
  }

  get duKienHoanTien(): number {
    return this.#duKienHoanTien;
  }

  get tongTienMatDuKienTrongKet(): number {
    return this.tienMatDauCa + this.#duKienTienMat - this.#hoanTienMat;
  }

  /** POS dự kiến sau khi trừ tiền hoàn qua POS trong ca. */
  get duKienPosSauHoan(): number {
    return this.#duKienPos - this.#hoanPos;
  }

  /** QR dự kiến sau khi trừ tiền hoàn qua QR trong ca. */
  get duKienQrSauHoan(): number {
    return this.#duKienQr - this.#hoanQr;
  }

  get thucTeTienMat(): number | null {
    return this.#thucTeTienMat;
  }

  get thucTePos(): number | null {
    return this.#thucTePos;
  }

  get thucTeQr(): number | null {
    return this.#thucTeQr;
  }

  get lyDoChenhLech(): string | null {
    return this.#lyDoChenhLech;
  }

  get nguoiPhuTrachId(): string | null {
    return this.#nguoiPhuTrachId;
  }

  get trangThaiXuLy(): TrangThaiXuLyChenhLech {
    return this.#trangThaiXuLy;
  }

  ghiNhanGiaoDich(giaoDich: GiaoDichCaLam): void {
    if (this.#trangThai === "da_chot") {
      throw new Error("Ca làm đã chốt, không thể ghi thêm giao dịch.");
    }
    if (!Number.isInteger(giaoDich.soTien) || giaoDich.soTien <= 0) {
      throw new Error("Số tiền giao dịch phải là số nguyên VNĐ lớn hơn 0.");
    }

    if (giaoDich.loai === "hoan") {
      this.#duKienHoanTien += giaoDich.soTien;
      if (giaoDich.phuongThuc === "tien_mat") this.#hoanTienMat += giaoDich.soTien;
      if (giaoDich.phuongThuc === "pos_gia_lap") this.#hoanPos += giaoDich.soTien;
      if (giaoDich.phuongThuc === "qr_tinh_gia_lap") this.#hoanQr += giaoDich.soTien;
      return;
    }

    switch (giaoDich.phuongThuc) {
      case "tien_mat":
        this.#duKienTienMat += giaoDich.soTien;
        break;
      case "pos_gia_lap":
        this.#duKienPos += giaoDich.soTien;
        break;
      case "qr_tinh_gia_lap":
        this.#duKienQr += giaoDich.soTien;
        break;
      case "cong_online_gia_lap":
        this.#duKienOnline += giaoDich.soTien;
        break;
    }
  }

  chotCa(yeuCau: YeuCauChotCa): KetQuaDoiSoatCa {
    if (this.#trangThai === "da_chot") {
      throw new Error("Ca làm này đã được chốt trước đó.");
    }

    kiemTraNguyenKhongAm(yeuCau.thucTeTienMat, "Thực tế tiền mặt");
    kiemTraNguyenKhongAm(yeuCau.thucTePos, "Thực tế POS");
    kiemTraNguyenKhongAm(yeuCau.thucTeQr, "Thực tế QR");

    const chenhLechTienMat = yeuCau.thucTeTienMat - this.tongTienMatDuKienTrongKet;
    const chenhLechPos = yeuCau.thucTePos - this.duKienPosSauHoan;
    const chenhLechQr = yeuCau.thucTeQr - this.duKienQrSauHoan;
    const coChenhLech = chenhLechTienMat !== 0 || chenhLechPos !== 0 || chenhLechQr !== 0;

    const lyDo = yeuCau.lyDoChenhLech?.trim() ?? "";
    const nguoiPhuTrach = yeuCau.nguoiPhuTrachId?.trim() ?? "";

    if (coChenhLech) {
      if (lyDo.length === 0) {
        throw new Error("Chốt ca có chênh lệch bắt buộc nhập lý do.");
      }
      if (nguoiPhuTrach.length === 0) {
        throw new Error("Chốt ca có chênh lệch bắt buộc chỉ định người phụ trách.");
      }
    }

    this.#trangThai = "da_chot";
    this.#thoiDiemChot = yeuCau.thoiDiemChot ? new Date(yeuCau.thoiDiemChot.getTime()) : new Date();
    this.#thucTeTienMat = yeuCau.thucTeTienMat;
    this.#thucTePos = yeuCau.thucTePos;
    this.#thucTeQr = yeuCau.thucTeQr;
    this.#chenhLechTienMat = chenhLechTienMat;
    this.#chenhLechPos = chenhLechPos;
    this.#chenhLechQr = chenhLechQr;
    this.#lyDoChenhLech = lyDo.length > 0 ? lyDo : null;
    this.#nguoiPhuTrachId = coChenhLech ? nguoiPhuTrach : null;
    this.#trangThaiXuLy = coChenhLech ? "cho_xu_ly" : "khong_chenh_lech";

    return {
      chenhLechTienMat,
      chenhLechPos,
      chenhLechQr,
      tongChenhLech: chenhLechTienMat + chenhLechPos + chenhLechQr,
      trangThaiXuLy: this.#trangThaiXuLy,
    };
  }

  danhDauDaXuLyChenhLech(): void {
    if (this.#trangThai !== "da_chot") {
      throw new Error("Chỉ xử lý chênh lệch sau khi ca làm đã chốt.");
    }
    if (this.#trangThaiXuLy === "khong_chenh_lech") {
      throw new Error("Ca làm không có chênh lệch.");
    }
    this.#trangThaiXuLy = "da_xu_ly";
  }
}

// Kho – quản lý tồn kho, cho thuê dụng cụ và phiếu biến động (đặc tả E2, E3, E4, E5).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type LoaiHangHoa = "ban_dut" | "cho_thue";

export type LoaiPhieuKho = "nhap" | "xuat" | "cho_thue" | "tra" | "bao_hong";

export interface MatHangKho {
  readonly maHang: string;
  readonly tenHang: string;
  readonly loai: LoaiHangHoa;
  /** Tổng số lượng sở hữu trong kho (số nguyên >= 0). */
  readonly tonKho: number;
  /** Số lượng hiện sẵn sàng trên kệ (0 <= soLuongKhaDung <= tonKho). */
  readonly soLuongKhaDung: number;
  /** Ngưỡng cảnh báo tồn tối thiểu (số nguyên >= 0). */
  readonly mucCanhBao: number;
}

export interface DongPhieuKho {
  readonly maHang: string;
  /** Số lượng nguyên dương (> 0). */
  readonly soLuong: number;
  /** Đơn giá số nguyên VNĐ không âm, tùy chọn. */
  readonly donGia?: number;
}

export interface PhieuKho {
  readonly maPhieu: string;
  readonly loaiPhieu: LoaiPhieuKho;
  readonly thoiDiem: Date;
  readonly cacDong: readonly DongPhieuKho[];
  readonly ghiChu?: string;
}

export type DauVaoPhieuKho = Omit<PhieuKho, "loaiPhieu"> & {
  readonly loaiPhieu?: LoaiPhieuKho;
};

function kiemTraSoNguyenKhongAm(giaTri: number, tenTruong: string): void {
  if (!Number.isInteger(giaTri) || giaTri < 0) {
    throw new Error(`${tenTruong} phải là số nguyên không âm.`);
  }
}

function kiemTraSoNguyenDuong(giaTri: number, tenTruong: string): void {
  if (!Number.isInteger(giaTri) || giaTri <= 0) {
    throw new Error(`${tenTruong} phải là số nguyên lớn hơn 0.`);
  }
}

export class Kho {
  readonly #matHang = new Map<string, MatHangKho>();
  readonly #cacPhieu: PhieuKho[] = [];
  readonly #maPhieuDaGhi = new Set<string>();

  constructor(cacMatHangBanDau: readonly MatHangKho[] = []) {
    for (const mh of cacMatHangBanDau) {
      if (mh.maHang.trim().length === 0) {
        throw new Error("Mã hàng hóa không được để trống.");
      }
      if (this.#matHang.has(mh.maHang)) {
        throw new Error(`Mã hàng hóa "${mh.maHang}" bị trùng khi khởi tạo kho.`);
      }
      kiemTraSoNguyenKhongAm(mh.tonKho, "Tồn kho");
      kiemTraSoNguyenKhongAm(mh.soLuongKhaDung, "Số lượng khả dụng");
      kiemTraSoNguyenKhongAm(mh.mucCanhBao, "Mức cảnh báo");
      if (mh.soLuongKhaDung > mh.tonKho) {
        throw new Error("Số lượng khả dụng không được vượt quá tồn kho.");
      }
      this.#matHang.set(mh.maHang, { ...mh });
    }
  }

  get cacPhieu(): readonly PhieuKho[] {
    return this.#cacPhieu.map((p) => ({
      ...p,
      thoiDiem: new Date(p.thoiDiem.getTime()),
      cacDong: p.cacDong.map((d) => ({ ...d })),
    }));
  }

  layMatHang(maHang: string): MatHangKho | undefined {
    const mh = this.#matHang.get(maHang);
    return mh ? { ...mh } : undefined;
  }

  danhSachCanhBao(): readonly MatHangKho[] {
    const ketQua: MatHangKho[] = [];
    for (const mh of this.#matHang.values()) {
      if (mh.tonKho <= mh.mucCanhBao) {
        ketQua.push({ ...mh });
      }
    }
    return ketQua;
  }

  nhapKho(phieu: DauVaoPhieuKho): void {
    this.#apDungPhieu(phieu, "nhap", (mh, dong) => ({
      ...mh,
      tonKho: mh.tonKho + dong.soLuong,
      soLuongKhaDung: mh.soLuongKhaDung + dong.soLuong,
    }));
  }

  xuatKho(phieu: DauVaoPhieuKho): void {
    this.#apDungPhieu(phieu, "xuat", (mh, dong) => {
      if (mh.soLuongKhaDung < dong.soLuong || mh.tonKho < dong.soLuong) {
        throw new Error(`Mặt hàng "${mh.maHang}" không đủ tồn khả dụng để xuất kho.`);
      }
      return {
        ...mh,
        tonKho: mh.tonKho - dong.soLuong,
        soLuongKhaDung: mh.soLuongKhaDung - dong.soLuong,
      };
    });
  }

  choThue(phieu: DauVaoPhieuKho): void {
    this.#apDungPhieu(phieu, "cho_thue", (mh, dong) => {
      if (mh.loai !== "cho_thue") {
        throw new Error(`Mặt hàng "${mh.maHang}" là hàng bán đứt, không thể cho thuê.`);
      }
      if (mh.soLuongKhaDung < dong.soLuong) {
        throw new Error(`Mặt hàng "${mh.maHang}" không đủ số lượng khả dụng để cho thuê.`);
      }
      return {
        ...mh,
        soLuongKhaDung: mh.soLuongKhaDung - dong.soLuong,
      };
    });
  }

  nhanTra(phieu: DauVaoPhieuKho): void {
    this.#apDungPhieu(phieu, "tra", (mh, dong) => {
      if (mh.loai !== "cho_thue") {
        throw new Error(`Mặt hàng "${mh.maHang}" là hàng bán đứt, không thể nhận trả.`);
      }
      if (mh.soLuongKhaDung + dong.soLuong > mh.tonKho) {
        throw new Error(`Số lượng trả của "${mh.maHang}" vượt quá số lượng đang cho thuê.`);
      }
      return {
        ...mh,
        soLuongKhaDung: mh.soLuongKhaDung + dong.soLuong,
      };
    });
  }

  baoHong(phieu: DauVaoPhieuKho): void {
    this.#apDungPhieu(phieu, "bao_hong", (mh, dong) => {
      if (mh.tonKho < dong.soLuong) {
        throw new Error(`Số lượng báo hỏng của "${mh.maHang}" vượt quá tồn kho hiện tại.`);
      }
      const tonMoi = mh.tonKho - dong.soLuong;
      return {
        ...mh,
        tonKho: tonMoi,
        soLuongKhaDung: Math.min(mh.soLuongKhaDung, tonMoi),
      };
    });
  }

  #apDungPhieu(
    phieu: DauVaoPhieuKho,
    loaiMongDoi: LoaiPhieuKho,
    capNhatDong: (matHang: MatHangKho, dong: DongPhieuKho) => MatHangKho,
  ): void {
    if (phieu.loaiPhieu !== undefined && phieu.loaiPhieu !== loaiMongDoi) {
      throw new Error("Loại phiếu không khớp với thao tác kho đang thực hiện.");
    }
    if (phieu.maPhieu.trim().length === 0) {
      throw new Error("Mã phiếu kho không được để trống.");
    }
    if (this.#maPhieuDaGhi.has(phieu.maPhieu)) {
      throw new Error(`Mã phiếu kho "${phieu.maPhieu}" đã tồn tại.`);
    }
    if (Number.isNaN(phieu.thoiDiem.getTime())) {
      throw new Error("Thời điểm lập phiếu không hợp lệ.");
    }
    if (phieu.cacDong.length === 0) {
      throw new Error("Phiếu kho phải có ít nhất một dòng hàng hóa.");
    }

    // Kiểm tra và tính toán trên bản sao trước để đảm bảo nguyên vẹn cả phiếu khi có lỗi.
    const trangThaiTam = new Map<string, MatHangKho>(this.#matHang);
    const cacDongDaSao: DongPhieuKho[] = [];

    for (const dong of phieu.cacDong) {
      kiemTraSoNguyenDuong(dong.soLuong, "Số lượng");
      if (dong.donGia !== undefined) {
        kiemTraSoNguyenKhongAm(dong.donGia, "Đơn giá");
      }
      const matHang = trangThaiTam.get(dong.maHang);
      if (!matHang) {
        throw new Error(`Không tìm thấy mặt hàng "${dong.maHang}" trong kho.`);
      }
      const sauCapNhat = capNhatDong(matHang, dong);
      trangThaiTam.set(dong.maHang, sauCapNhat);
      cacDongDaSao.push({ ...dong });
    }

    for (const [maHang, matHangMoi] of trangThaiTam) {
      this.#matHang.set(maHang, matHangMoi);
    }

    const phieuChinhThuc: PhieuKho = {
      maPhieu: phieu.maPhieu,
      loaiPhieu: loaiMongDoi,
      thoiDiem: new Date(phieu.thoiDiem.getTime()),
      cacDong: cacDongDaSao,
      ...(phieu.ghiChu !== undefined ? { ghiChu: phieu.ghiChu } : {}),
    };

    this.#maPhieuDaGhi.add(phieu.maPhieu);
    this.#cacPhieu.push(phieuChinhThuc);
  }
}

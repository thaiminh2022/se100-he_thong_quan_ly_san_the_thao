export type MucDoHuHong = "nhe" | "nang" | "mat";

export interface CauHinhKhauHao {
  readonly nhePct: number;
  readonly nangPct: number;
  readonly matPct: number;
}

export const CAU_HINH_KHAU_HAO_MAC_DINH: CauHinhKhauHao = {
  nhePct: 30,
  nangPct: 70,
  matPct: 100,
};

export class DenBuDungCu {
  private readonly cauHinh: CauHinhKhauHao;

  constructor(cauHinh: Partial<CauHinhKhauHao> = {}) {
    this.cauHinh = {
      nhePct: cauHinh.nhePct ?? CAU_HINH_KHAU_HAO_MAC_DINH.nhePct,
      nangPct: cauHinh.nangPct ?? CAU_HINH_KHAU_HAO_MAC_DINH.nangPct,
      matPct: cauHinh.matPct ?? CAU_HINH_KHAU_HAO_MAC_DINH.matPct,
    };
  }

  deXuatMucDen(input: {
    readonly giaTriMuaMoi: number;
    readonly tienCocMacDinh: number;
    readonly giaThue: number;
    readonly soLuong: number;
    readonly mucDo: MucDoHuHong;
  }): number {
    if (!Number.isInteger(input.soLuong) || input.soLuong <= 0) {
      throw new Error("Số lượng dụng cụ phải là số nguyên dương.");
    }
    const giaTriGoc = Math.max(input.giaTriMuaMoi, input.tienCocMacDinh, input.giaThue * 10, 0);
    const pct =
      input.mucDo === "nhe"
        ? this.cauHinh.nhePct
        : input.mucDo === "nang"
          ? this.cauHinh.nangPct
          : this.cauHinh.matPct;
    return Math.round((giaTriGoc * input.soLuong * pct) / 100);
  }
}

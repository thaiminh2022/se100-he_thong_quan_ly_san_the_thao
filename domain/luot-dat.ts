const chuyenHopLe = {
  cho_coc: ["da_xac_nhan", "het_han"],
  da_xac_nhan: ["dang_su_dung", "da_huy", "vang_mat"],
  dang_su_dung: ["hoan_thanh"],
  hoan_thanh: [],
  da_huy: [],
  het_han: [],
  vang_mat: [],
} as const;

export type TrangThaiLuotDat = keyof typeof chuyenHopLe;

export class LuotDat {
  #trangThai: TrangThaiLuotDat;

  constructor(trangThai: TrangThaiLuotDat = "cho_coc") {
    this.#trangThai = trangThai;
  }

  get trangThai(): TrangThaiLuotDat {
    return this.#trangThai;
  }

  chuyenTrangThai(den: TrangThaiLuotDat): void {
    const dichHopLe: readonly TrangThaiLuotDat[] = chuyenHopLe[this.#trangThai];
    if (!dichHopLe.includes(den)) {
      throw new Error(`Không thể chuyển trạng thái từ ${this.#trangThai} sang ${den}.`);
    }
    this.#trangThai = den;
  }
}

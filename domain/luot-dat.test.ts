import { describe, expect, it } from "vitest";
import { LuotDat, type TrangThaiLuotDat } from "./luot-dat";

const hopLe = [
  ["cho_coc", "da_xac_nhan"],
  ["cho_coc", "het_han"],
  ["da_xac_nhan", "dang_su_dung"],
  ["da_xac_nhan", "da_huy"],
  ["da_xac_nhan", "vang_mat"],
  ["dang_su_dung", "hoan_thanh"],
] as const satisfies ReadonlyArray<readonly [TrangThaiLuotDat, TrangThaiLuotDat]>;

const trangThais: readonly TrangThaiLuotDat[] = [
  "cho_coc",
  "da_xac_nhan",
  "dang_su_dung",
  "hoan_thanh",
  "da_huy",
  "het_han",
  "vang_mat",
];

describe("LuotDat", () => {
  it("khởi tạo lượt đặt ở trạng thái Chờ cọc", () => {
    expect(new LuotDat().trangThai).toBe("cho_coc");
  });

  it.each(hopLe)("cho phép chuyển từ %s sang %s", (tu, den) => {
    const luotDat = new LuotDat(tu);
    luotDat.chuyenTrangThai(den);
    expect(luotDat.trangThai).toBe(den);
  });

  const khongHopLe = trangThais.flatMap((tu) =>
    trangThais
      .filter((den) => !hopLe.some(([a, b]) => a === tu && b === den))
      .map((den) => [tu, den] as const),
  );

  it.each(khongHopLe)("từ chối chuyển từ %s sang %s", (tu, den) => {
    const luotDat = new LuotDat(tu);
    expect(() => luotDat.chuyenTrangThai(den)).toThrow(/Không thể chuyển trạng thái/);
    expect(luotDat.trangThai).toBe(tu);
  });
});

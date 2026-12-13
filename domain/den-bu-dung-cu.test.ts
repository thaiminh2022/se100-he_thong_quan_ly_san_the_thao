import { describe, expect, it } from "vitest";
import { DenBuDungCu } from "./den-bu-dung-cu";

describe("DenBuDungCu", () => {
  const calc = new DenBuDungCu();

  it("đề xuất mức đền bù theo tỷ lệ khấu hao 30% / 70% / 100%", () => {
    expect(
      calc.deXuatMucDen({
        giaTriMuaMoi: 1_000_000,
        tienCocMacDinh: 200_000,
        giaThue: 50_000,
        soLuong: 1,
        mucDo: "nhe",
      }),
    ).toBe(300_000);

    expect(
      calc.deXuatMucDen({
        giaTriMuaMoi: 1_000_000,
        tienCocMacDinh: 200_000,
        giaThue: 50_000,
        soLuong: 2,
        mucDo: "nang",
      }),
    ).toBe(1_400_000);

    expect(
      calc.deXuatMucDen({
        giaTriMuaMoi: 0,
        tienCocMacDinh: 200_000,
        giaThue: 30_000,
        soLuong: 1,
        mucDo: "mat",
      }),
    ).toBe(300_000);
  });
});

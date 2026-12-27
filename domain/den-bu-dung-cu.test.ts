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

  it("chọn giá trị gốc lớn nhất giữa giá mua mới, cọc mặc định và 10 lần giá thuê rồi làm tròn VNĐ nguyên", () => {
    expect(
      calc.deXuatMucDen({
        giaTriMuaMoi: 100_000,
        tienCocMacDinh: 250_000,
        giaThue: 20_000,
        soLuong: 1,
        mucDo: "nhe",
      }),
    ).toBe(75_000);

    expect(
      calc.deXuatMucDen({
        giaTriMuaMoi: 333_333,
        tienCocMacDinh: 0,
        giaThue: 0,
        soLuong: 1,
        mucDo: "nhe",
      }),
    ).toBe(100_000);
  });

  it("hỗ trợ cấu hình tỷ lệ khấu hao tùy biến từ tham số hệ thống", () => {
    const tuyBien = new DenBuDungCu({ nhePct: 25, nangPct: 60, matPct: 95 });
    expect(
      tuyBien.deXuatMucDen({
        giaTriMuaMoi: 500_000,
        tienCocMacDinh: 0,
        giaThue: 0,
        soLuong: 1,
        mucDo: "nang",
      }),
    ).toBe(300_000);
  });

  it("từ chối số lượng dụng cụ không phải số nguyên dương", () => {
    const dauVao = {
      giaTriMuaMoi: 500_000,
      tienCocMacDinh: 0,
      giaThue: 0,
      mucDo: "nhe" as const,
    };
    expect(() => calc.deXuatMucDen({ ...dauVao, soLuong: 0 })).toThrow(/số nguyên dương/i);
    expect(() => calc.deXuatMucDen({ ...dauVao, soLuong: -2 })).toThrow(/số nguyên dương/i);
    expect(() => calc.deXuatMucDen({ ...dauVao, soLuong: 1.5 })).toThrow(/số nguyên dương/i);
  });
});

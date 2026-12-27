import { describe, expect, it } from "vitest";
import { dinhDangThoiLuong, MAU_SLOT } from "./helpers";

describe("components/lich-trong/helpers", () => {
  it("định dạng thời lượng tự nhiên bằng tiếng Việt", () => {
    expect(dinhDangThoiLuong(30)).toBe("30 phút");
    expect(dinhDangThoiLuong(60)).toBe("1 giờ");
    expect(dinhDangThoiLuong(90)).toBe("1 giờ 30 phút");
    expect(dinhDangThoiLuong(120)).toBe("2 giờ");
  });

  it("khai báo đủ nhãn và màu cho 4 trạng thái ô lịch", () => {
    expect(Object.keys(MAU_SLOT).sort()).toEqual(["bao_tri", "da_dat", "dang_giu_cho", "trong"]);
    expect(MAU_SLOT.trong.nhan).toBe("Trống");
    expect(MAU_SLOT.bao_tri.ngan).toBe("Bảo trì");
  });
});

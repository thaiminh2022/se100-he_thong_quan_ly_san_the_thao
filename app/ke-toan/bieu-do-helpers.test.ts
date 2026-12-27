import { describe, expect, it } from "vitest";
import { dinhDangNhanTrucVnd, tinhBoCucCotSvg } from "./bieu-do-helpers";

describe("dinhDangNhanTrucVnd", () => {
  it("rút gọn gọn gàng mốc 0, nghìn và triệu VNĐ", () => {
    expect(dinhDangNhanTrucVnd(0)).toBe("0");
    expect(dinhDangNhanTrucVnd(250_000)).toBe("250k");
    expect(dinhDangNhanTrucVnd(1_000_000)).toBe("1tr");
    expect(dinhDangNhanTrucVnd(1_500_000)).toBe("1,5tr");
    expect(dinhDangNhanTrucVnd(17_420_000)).toBe("17,4tr");
  });
});

describe("tinhBoCucCotSvg", () => {
  it("trả mảng rỗng khi không có dữ liệu", () => {
    const res = tinhBoCucCotSvg([], 500, 180);
    expect(res.bars).toEqual([]);
    expect(res.maxTick).toBe(0);
    expect(res.ticks).toEqual([]);
  });

  it("tính chiều cao tỷ lệ chuẩn và giữ nguyên thứ tự cột", () => {
    const res = tinhBoCucCotSvg(
      [
        { nhan: "Cầu lông", giaTri: 100_000 },
        { nhan: "Tennis", giaTri: 200_000 },
        { nhan: "Trống", giaTri: 0 },
      ],
      600,
      200,
    );
    expect(res.bars).toHaveLength(3);
    expect(res.bars[1]!.height).toBeGreaterThan(res.bars[0]!.height);
    expect(res.bars[2]!.height).toBe(0);
    expect(res.bars[0]!.y + res.bars[0]!.height).toBeCloseTo(res.baselineY, 4);
    expect(res.ticks).toHaveLength(4);
    expect(res.maxTick).toBeGreaterThanOrEqual(200_000);
  });

  it("không tạo NaN khi mọi giá trị đều là 0 hoặc âm", () => {
    const res = tinhBoCucCotSvg(
      [
        { nhan: "A", giaTri: 0 },
        { nhan: "B", giaTri: -50_000 },
      ],
      400,
      160,
    );
    expect(res.bars.every((b) => Number.isFinite(b.height) && b.height === 0)).toBe(true);
    expect(res.maxTick).toBe(0);
  });
});

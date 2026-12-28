import { describe, expect, it } from "vitest";
import { SO_ANH_TOI_DA, chuanHoaDanhSachAnh } from "./anh-dinh-kem";

describe("chuanHoaDanhSachAnh", () => {
  const base = "http://127.0.0.1:54321/storage/v1/object/public/minh-chung/u1/su-co";

  it("chỉ giữ URL hợp lệ thuộc bucket minh-chung và loại bỏ trùng lặp", () => {
    const input = [
      `${base}/a.webp`,
      `${base}/a.webp`,
      "https://evil.example.com/phishing.png",
      "javascript:alert(1)",
      `  ${base}/b.jpg  `,
    ];

    expect(chuanHoaDanhSachAnh(input)).toEqual([`${base}/a.webp`, `${base}/b.jpg`]);
  });

  it("giới hạn tối đa 5 ảnh theo mặc định", () => {
    const input = Array.from({ length: 8 }, (_, idx) => `${base}/img-${idx + 1}.webp`);
    const result = chuanHoaDanhSachAnh(input);

    expect(result).toHaveLength(SO_ANH_TOI_DA);
    expect(result[4]).toBe(`${base}/img-5.webp`);
  });

  it("trả về mảng rỗng khi đầu vào trống hoặc null", () => {
    expect(chuanHoaDanhSachAnh(null)).toEqual([]);
    expect(chuanHoaDanhSachAnh(undefined)).toEqual([]);
    expect(chuanHoaDanhSachAnh([])).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { taoNoiDungCsv, taoPhanHoiCsv, thoatOCsv } from "./csv";

describe("lib/export/csv", () => {
  it("thoát dấu phẩy, ngoặc kép, xuống dòng và giữ nguyên số âm hợp lệ", () => {
    expect(thoatOCsv('Nước "suối", chai')).toBe('"Nước ""suối"", chai"');
    expect(thoatOCsv("Dòng 1\nDòng 2")).toBe('"Dòng 1\nDòng 2"');
    expect(thoatOCsv(-20000)).toBe("-20000");
    expect(thoatOCsv(null)).toBe("");
    expect(thoatOCsv(true)).toBe("Có");
  });

  it("chống formula injection cho chuỗi bắt đầu bằng =, +, -, @", () => {
    expect(thoatOCsv("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(thoatOCsv("+1+1")).toBe("'+1+1");
    expect(thoatOCsv("@cmd")).toBe("'@cmd");
    expect(thoatOCsv("-20000")).toBe("'-20000");
  });

  it("sinh CSV có UTF-8 BOM và CRLF chuẩn Excel", () => {
    const csv = taoNoiDungCsv(["Mã sân", "Doanh thu"], [["CL-01", 120000]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toBe("\uFEFFMã sân,Doanh thu\r\nCL-01,120000\r\n");
  });

  it("gắn header Content-Disposition an toàn và Cache-Control no-store", async () => {
    const res = taoPhanHoiCsv("a,b\r\n", 'bao cao/2026"x.csv');
    expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toBe(
      'attachment; filename="bao-cao-2026-x.csv"',
    );
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});

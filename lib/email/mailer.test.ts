import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { taoMaChongTrungEmail } from "./mailer";

describe("mailer", () => {
  it("tạo mã chống trùng email nhất quán cho từng loại thông báo và lượt đặt", () => {
    expect(taoMaChongTrungEmail("xac_nhan_dat_san", "abc-123")).toBe("xac_nhan_dat_san:abc-123");
    expect(taoMaChongTrungEmail(" thong_bao_dong_san ", " ld-1:doi_san_gio ")).toBe(
      "thong_bao_dong_san:ld-1:doi_san_gio",
    );
    expect(taoMaChongTrungEmail("nhac_lich_60p", "ld-1:1765000000")).toBe(
      "nhac_lich_60p:ld-1:1765000000",
    );
  });
});

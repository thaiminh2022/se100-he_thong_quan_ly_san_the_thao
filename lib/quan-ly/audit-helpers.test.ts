import { describe, expect, it } from "vitest";
import {
  chuyenNgayVNThanhKhoangUtc,
  laUuidHopLe,
  nhanBangNhatKy,
  tinhKhacBietJson,
} from "./audit-helpers";

describe("lib/quan-ly/audit-helpers", () => {
  it("kiểm tra UUID và ánh xạ nhãn bảng tiếng Việt", () => {
    expect(laUuidHopLe("11111111-2222-3333-4444-555555555555")).toBe(true);
    expect(laUuidHopLe("LD-2026-001")).toBe(false);
    expect(nhanBangNhatKy("luot_dat")).toBe("Lượt đặt sân");
    expect(nhanBangNhatKy("bang_moi")).toBe("bang_moi");
  });

  it("tính đúng khác biệt JSON trước/sau, bỏ updated_at và ẩn trường nhạy cảm", () => {
    const diff = tinhKhacBietJson(
      {
        trang_thai: "cho_coc",
        tien_san: 120000,
        updated_at: "2026-12-27T00:00:00Z",
        mat_khau_hash: "old-hash",
      },
      {
        trang_thai: "da_xac_nhan",
        tien_san: 120000,
        updated_at: "2026-12-27T00:05:00Z",
        mat_khau_hash: "new-hash",
      },
    );

    expect(diff).toEqual([
      { truong: "mat_khau_hash", truoc: "[Đã ẩn]", sau: "[Đã ẩn]" },
      { truong: "trang_thai", truoc: "cho_coc", sau: "da_xac_nhan" },
    ]);
  });

  it("quy đổi ngày giờ Việt Nam (+07:00) sang khoảng UTC hợp lệ", () => {
    const { tuIso, denIso } = chuyenNgayVNThanhKhoangUtc("2026-12-27", "2026-12-27");
    expect(tuIso).toBe("2026-12-26T17:00:00.000Z");
    expect(denIso).toBe("2026-12-27T16:59:59.999Z");
    expect(chuyenNgayVNThanhKhoangUtc("sai", "")).toEqual({ tuIso: null, denIso: null });
  });
});

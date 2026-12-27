import { describe, expect, it } from "vitest";
import {
  nhanHangHoiVien,
  nhanLoaiGiaoDich,
  nhanPhuongThucThanhToan,
  nhanTinhTrangDungCu,
  nhanTrangThaiGiaoDich,
  nhanTrangThaiLuotDat,
  nhanTrangThaiPhieuThue,
  nhanTrangThaiThanhToan,
  nhanXuLyCa,
} from "./status-labels";

describe("lib/ui/status-labels", () => {
  it("dịch đầy đủ trạng thái lượt đặt và thanh toán sang tiếng Việt tự nhiên", () => {
    expect(nhanTrangThaiLuotDat("cho_coc").label).toBe("Chờ cọc");
    expect(nhanTrangThaiLuotDat("da_xac_nhan").tone).toBe("emerald");
    expect(nhanTrangThaiThanhToan("thu_mot_phan").label).toBe("Đã thu cọc");
    expect(nhanTrangThaiThanhToan("cho_hoan").tone).toBe("amber");
  });

  it("dịch giao dịch, phương thức, ca làm, phiếu thuê và dụng cụ", () => {
    expect(nhanLoaiGiaoDich("hoan")).toEqual({ label: "Hoàn", tone: "crimson" });
    expect(nhanTrangThaiGiaoDich("thanh_cong").label).toBe("Thành công");
    expect(nhanPhuongThucThanhToan("cong_online_gia_lap")).toBe("Cổng online (thử nghiệm)");
    expect(nhanXuLyCa("khop").label).toBe("Khớp sổ");
    expect(nhanTinhTrangDungCu("hu_hong")).toBe("Hư hỏng");
    expect(nhanTrangThaiPhieuThue("dang_thue")).toEqual({ label: "Đang thuê", tone: "cobalt" });
    expect(nhanTrangThaiPhieuThue("da_tra")).toEqual({ label: "Đã trả", tone: "emerald" });
    expect(nhanHangHoiVien("kim_cuong").label).toBe("Hạng Kim cương");
  });

  it("fallback an toàn với mã không xác định", () => {
    expect(nhanTrangThaiLuotDat("unknown_code")).toEqual({
      label: "unknown_code",
      tone: "neutral",
    });
  });
});

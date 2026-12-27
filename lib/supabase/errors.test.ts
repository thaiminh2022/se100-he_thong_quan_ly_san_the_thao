import { describe, expect, it } from "vitest";
import { chuanHoaLoiCSDL } from "./errors";

describe("chuanHoaLoiCSDL", () => {
  it("ánh xạ lỗi trùng dữ liệu (23505) sang thông báo tiếng Việt thân thiện", () => {
    const msg = chuanHoaLoiCSDL(
      { code: "23505", message: 'duplicate key value violates unique constraint "san_ma_san_key"' },
      "Không thể lưu dữ liệu.",
    );
    expect(msg).toBe("Dữ liệu bị trùng lặp. Vui lòng kiểm tra mã định danh và thử lại.");
  });

  it("ánh xạ lỗi xung đột lịch (23P01) sang thông báo gợi ý chọn khung khác", () => {
    const msg = chuanHoaLoiCSDL(
      { code: "23P01", message: "conflicting key value violates exclusion constraint" },
      "Không thể đặt sân.",
    );
    expect(msg).toBe(
      "Khung giờ này đã trùng với lịch khác. Vui lòng chọn sân hoặc khung giờ khác.",
    );
  });

  it("ánh xạ lỗi không đủ quyền (42501) sang thông báo tiếng Việt", () => {
    const msg = chuanHoaLoiCSDL(
      { code: "42501", message: "permission denied for table thanh_toan" },
      "Thao tác thất bại.",
    );
    expect(msg).toBe("Bạn không có quyền thực hiện thao tác này.");
  });

  it("ánh xạ lỗi định dạng đầu vào (22P02) và ràng buộc kiểm tra (23514)", () => {
    expect(
      chuanHoaLoiCSDL({ code: "22P02", message: "invalid input syntax for type uuid" }, "Lỗi"),
    ).toBe("Dữ liệu đầu vào không đúng định dạng. Vui lòng kiểm tra lại và thử lại.");
    expect(chuanHoaLoiCSDL({ code: "23514", message: "violates check constraint" }, "Lỗi")).toBe(
      "Giá trị nhập vào chưa đáp ứng quy định của hệ thống. Vui lòng kiểm tra lại.",
    );
  });

  it("ánh xạ lỗi khóa ngoại (23503) và phiên hết hạn (PGRST301)", () => {
    expect(
      chuanHoaLoiCSDL({ code: "23503", message: "violates foreign key constraint" }, "Lỗi"),
    ).toBe("Không tìm thấy dữ liệu liên quan hoặc bản ghi đang được sử dụng.");
    expect(chuanHoaLoiCSDL({ code: "PGRST301", message: "JWT expired" }, "Lỗi")).toBe(
      "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
    );
  });

  it("không để lộ thông báo SQL thô khi mã lỗi không nằm trong danh sách ánh xạ", () => {
    const msg = chuanHoaLoiCSDL(
      { code: "XX000", message: "ERROR: relation public.secret_tbl does not exist" },
      "Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.",
    );
    expect(msg).toBe("Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.");
  });

  it("giữ lại thông báo nghiệp vụ tiếng Việt an toàn từ RAISE EXCEPTION (P0001)", () => {
    const msg = chuanHoaLoiCSDL(
      { code: "P0001", message: "Chưa mở ca làm, không thể thu tiền tại quầy." },
      "Thao tác thất bại.",
    );
    expect(msg).toBe("Chưa mở ca làm, không thể thu tiền tại quầy.");
  });

  it("dùng fallback khi error là null hoặc không hợp lệ", () => {
    expect(chuanHoaLoiCSDL(null, "Thử lại sau.")).toBe("Thử lại sau.");
    expect(chuanHoaLoiCSDL(undefined, "Thử lại sau.")).toBe("Thử lại sau.");
  });
});

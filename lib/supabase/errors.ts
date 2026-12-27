export interface LoiSupabaseToiThieu {
  readonly code?: string | null;
  readonly message?: string | null;
}

const MA_LOI_THAN_THIEN: Record<string, string> = {
  "23505": "Dữ liệu bị trùng lặp. Vui lòng kiểm tra mã định danh và thử lại.",
  "23P01": "Khung giờ này đã trùng với lịch khác. Vui lòng chọn sân hoặc khung giờ khác.",
  "23503": "Không tìm thấy dữ liệu liên quan hoặc bản ghi đang được sử dụng.",
  "23514": "Giá trị nhập vào chưa đáp ứng quy định của hệ thống. Vui lòng kiểm tra lại.",
  "22P02": "Dữ liệu đầu vào không đúng định dạng. Vui lòng kiểm tra lại và thử lại.",
  "42501": "Bạn không có quyền thực hiện thao tác này.",
  PGRST301: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  PGRST116: "Không tìm thấy bản ghi yêu cầu.",
};

const DAU_HIEU_SQL_THO =
  /\b(ERROR|SELECT|INSERT|UPDATE|DELETE|relation|constraint|syntax|permission denied|violates|JWT|column|table|schema)\b/i;

/**
 * Chuyển mã lỗi Postgres/PostgREST sang thông báo tiếng Việt thân thiện, tránh lộ tên bảng,
 * tên ràng buộc hoặc chi tiết SQL ra giao diện người dùng.
 */
export function chuanHoaLoiCSDL(
  error: LoiSupabaseToiThieu | null | undefined,
  fallback: string,
): string {
  if (!error) return fallback;

  const code = error.code?.trim();
  if (code && code in MA_LOI_THAN_THIEN) {
    return MA_LOI_THAN_THIEN[code];
  }

  // Cho phép thông điệp nghiệp vụ tiếng Việt phát từ RAISE EXCEPTION (ERRCODE P0001).
  if (code === "P0001") {
    const message = error.message?.trim();
    if (message && message.length > 0 && !DAU_HIEU_SQL_THO.test(message)) {
      return message;
    }
  }

  return fallback;
}

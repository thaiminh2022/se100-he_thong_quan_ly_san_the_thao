import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

// Client không trạng thái (không đọc cookies) dùng cho truy vấn danh mục công khai
// (sân, bảng giá, giờ mở cửa, lịch giữ chỗ), tương thích với cacheComponents: true.
export function createPublicClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

import "server-only";
import { createClient } from "@supabase/supabase-js";

// Client quản trị dùng SUPABASE_SERVICE_ROLE_KEY (vượt qua RLS).
// CHỈ dùng phía máy chủ cho tác vụ hệ thống: webhook thanh toán, thu hồi phiên nhân viên (A3, W5).
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY ở môi trường máy chủ.",
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

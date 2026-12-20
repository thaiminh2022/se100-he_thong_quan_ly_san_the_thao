import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSupabaseEnv } from "./env";

// Dùng trong Server Component, Server Action, Route Handler. Truy vấn chạy với quyền của
// người dùng đang đăng nhập, nên row-level security luôn được áp dụng (N1).
export async function createClient() {
  // Partial Prefetching dựng sẵn nội dung phụ thuộc cookie vào App Shell; supabase.auth so
  // Date.now() với hạn token nên phải chờ request thật. Không dùng "use cache: private" vì
  // phiên của nhân viên bị thu hồi phải mất hiệu lực ngay (A3).
  await connection();
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseEnv();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component không ghi cookie được; proxy.ts đã làm mới phiên.
        }
      },
    },
  });
}

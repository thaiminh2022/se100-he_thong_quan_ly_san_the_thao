import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

// Dùng trong Server Component, Server Action, Route Handler. Truy vấn chạy với quyền của
// người dùng đang đăng nhập, nên row-level security luôn được áp dụng (N1).
export async function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  const cookieStore = await cookies();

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

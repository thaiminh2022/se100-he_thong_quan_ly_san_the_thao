import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

// Dùng trong Client Component ("use client"): Realtime, đăng nhập phía trình duyệt.
export function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient(url, anonKey);
}

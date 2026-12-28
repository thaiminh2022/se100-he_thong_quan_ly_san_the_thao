import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "./env";

// Làm mới phiên đăng nhập Supabase trên mỗi request (gọi từ proxy.ts ở gốc dự án).
// Phân quyền theo vai trò được cưỡng chế phía máy chủ bằng RLS, yeuCauVaiTro và kiemTraVaiTroAction.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();
  const laPhienTam = request.cookies.get("ff_session_only")?.value === "1";

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          if (laPhienTam && options && options.maxAge !== 0) {
            const { maxAge: _maxAge, expires: _expires, ...sessionOpts } = options;
            void _maxAge;
            void _expires;
            response.cookies.set(name, value, sessionOpts);
          } else {
            response.cookies.set(name, value, options);
          }
        }
      },
    },
  });

  // Không chèn code giữa createServerClient và getClaims: dễ gây lỗi đăng xuất ngẫu nhiên.
  await supabase.auth.getClaims();

  return response;
}

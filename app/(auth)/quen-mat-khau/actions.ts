"use server";

import { createClient } from "@/lib/supabase/server";

export interface TrangThaiQuenMatKhau {
  error?: string;
  success?: string;
}

export async function quenMatKhauAction(
  _prevState: TrangThaiQuenMatKhau,
  formData: FormData,
): Promise<TrangThaiQuenMatKhau> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Vui lòng nhập địa chỉ email hợp lệ." };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/dat-lai-mat-khau`,
  });

  if (error) {
    return { error: `Không thể gửi email đặt lại mật khẩu: ${error.message}` };
  }

  return {
    success:
      "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư.",
  };
}

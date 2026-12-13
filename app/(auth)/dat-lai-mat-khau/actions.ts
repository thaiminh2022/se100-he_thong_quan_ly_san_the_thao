"use server";

import { createClient } from "@/lib/supabase/server";

export interface TrangThaiDatLaiMatKhau {
  error?: string;
  success?: string;
}

export async function datLaiMatKhauAction(
  _prevState: TrangThaiDatLaiMatKhau,
  formData: FormData,
): Promise<TrangThaiDatLaiMatKhau> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (password.length < 6) {
    return { error: "Mật khẩu mới phải có ít nhất 6 ký tự." };
  }

  if (password !== confirmPassword) {
    return { error: "Mật khẩu xác nhận không khớp." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return {
      error: `Không thể cập nhật mật khẩu (liên kết có thể đã hết hạn): ${error.message}`,
    };
  }

  return {
    success: "Đã đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.",
  };
}

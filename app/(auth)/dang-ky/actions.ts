"use server";

import { redirect } from "next/navigation";
import { chuanHoaDuongDanAnToan } from "@/lib/dat-san/booking-url";
import { createClient } from "@/lib/supabase/server";

export interface TrangThaiDangKy {
  error?: string;
  success?: string;
}

export async function dangKyAction(
  _prevState: TrangThaiDangKy,
  formData: FormData,
): Promise<TrangThaiDangKy> {
  const hoTen = String(formData.get("ho_ten") ?? "").trim();
  const soDienThoai = String(formData.get("so_dien_thoai") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const dongYDieuKhoan = formData.get("dong_y_dieu_khoan") === "on";
  const claimToken = String(formData.get("claim_token") ?? "").trim();
  const redirectTo = chuanHoaDuongDanAnToan(formData.get("redirectTo")) ?? "/";

  if (hoTen.length < 2) {
    return { error: "Vui lòng nhập họ và tên hợp lệ (ít nhất 2 ký tự)." };
  }

  if (!/^[0-9+\s()-]{8,15}$/.test(soDienThoai)) {
    return { error: "Vui lòng nhập số điện thoại hợp lệ (8–15 ký tự số)." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Vui lòng nhập địa chỉ email hợp lệ." };
  }

  if (password.length < 6) {
    return { error: "Mật khẩu phải có ít nhất 6 ký tự." };
  }

  if (!dongYDieuKhoan) {
    return {
      error: "Bạn cần đồng ý điều khoản sử dụng và chính sách bảo mật trước khi đăng ký.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        ho_ten: hoTen,
        so_dien_thoai: soDienThoai,
      },
    },
  });

  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      return {
        error: "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.",
      };
    }
    return { error: `Không thể đăng ký tài khoản: ${error.message}` };
  }

  if (data.session) {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(claimToken)) {
      await supabase.rpc("gan_luot_dat_vang_lai_vao_tai_khoan", {
        p_access_token: claimToken,
      });
    }
    redirect(redirectTo);
  }

  return {
    success: "Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản.",
  };
}

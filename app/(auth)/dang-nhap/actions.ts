"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { chuanHoaDuongDanAnToan } from "@/lib/dat-san/booking-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { COOKIE_PHIEN_TAM, createClient } from "@/lib/supabase/server";

export interface TrangThaiDangNhap {
  error?: string;
}

export async function dangNhapAction(
  _prevState: TrangThaiDangNhap,
  formData: FormData,
): Promise<TrangThaiDangNhap> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ghiNho = formData.get("rememberMe") === "on";
  const redirectTo = chuanHoaDuongDanAnToan(formData.get("redirectTo")) ?? null;

  if (!email || !password) {
    return { error: "Vui lòng nhập đầy đủ email và mật khẩu." };
  }

  const cookieStore = await cookies();
  if (!ghiNho) {
    cookieStore.set(COOKIE_PHIEN_TAM, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    cookieStore.delete("ff_remembered_email");
  } else {
    cookieStore.delete(COOKIE_PHIEN_TAM);
    cookieStore.set("ff_remembered_email", email, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  const supabase = await createClient({ sessionOnly: !ghiNho });
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    const code = (error as { code?: string } | null)?.code;
    const message = error?.message ?? "";
    if (code === "user_banned" || /banned/i.test(message)) {
      return { error: "Tài khoản nhân viên đã bị thu hồi quyền." };
    }
    return { error: "Email hoặc mật khẩu không đúng." };
  }

  const admin = createAdminClient();
  const { data: nhanVien, error: nvError } = await admin
    .from("nhan_vien")
    .select("id, trang_thai, vai_tro")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (nvError) {
    await supabase.auth.signOut();
    return { error: "Không thể xác minh trạng thái tài khoản. Vui lòng thử lại." };
  }

  if (nhanVien) {
    if (nhanVien.trang_thai !== "hoat_dong") {
      await supabase.auth.signOut();
      return { error: "Tài khoản nhân viên đã bị thu hồi quyền." };
    }

    redirect(redirectTo ?? "/quan-ly");
  }

  if (data.user.app_metadata?.is_staff === true) {
    await supabase.auth.signOut();
    return { error: "Tài khoản nhân viên đã bị thu hồi quyền." };
  }

  const { data: khachHang } = await admin
    .from("khach_hang")
    .select("id, trang_thai")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (khachHang && khachHang.trang_thai !== "hoat_dong") {
    await supabase.auth.signOut();
    return { error: "Tài khoản khách hàng đã bị khóa." };
  }

  redirect(redirectTo ?? "/");
}

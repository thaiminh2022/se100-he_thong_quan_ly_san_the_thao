"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface TrangThaiDangNhap {
  error?: string;
}

function chuanHoaDuongDanChuyenHuong(raw: FormDataEntryValue | null): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  return trimmed;
}

export async function dangNhapAction(
  _prevState: TrangThaiDangNhap,
  formData: FormData,
): Promise<TrangThaiDangNhap> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const redirectTo = chuanHoaDuongDanChuyenHuong(formData.get("redirectTo"));

  if (!email || !password) {
    return { error: "Vui lòng nhập đầy đủ email và mật khẩu." };
  }

  const supabase = await createClient();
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

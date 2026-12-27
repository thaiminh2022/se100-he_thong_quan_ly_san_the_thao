"use server";

import { revalidatePath } from "next/cache";
import { NHAN_VAI_TRO, kiemTraVaiTroAction, laVaiTroNhanVien } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export interface KetQuaHanhDongNhanVien {
  error?: string;
  success?: string;
}

export async function taoNhanVienAction(
  _prevState: KetQuaHanhDongNhanVien,
  formData: FormData,
): Promise<KetQuaHanhDongNhanVien> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const maNhanVien = String(formData.get("ma_nhan_vien") ?? "")
    .trim()
    .toUpperCase();
  const hoTen = String(formData.get("ho_ten") ?? "").trim();
  const soDienThoai = String(formData.get("so_dien_thoai") ?? "").trim();
  const cccd = String(formData.get("cccd") ?? "").trim();
  const tenDangNhap = String(formData.get("ten_dang_nhap") ?? "")
    .trim()
    .toLowerCase();
  const vaiTroRaw = formData.get("vai_tro");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Email nhân viên không hợp lệ." };
  }
  if (password.length < 6) {
    return { error: "Mật khẩu tạm phải có ít nhất 6 ký tự." };
  }
  if (!maNhanVien) {
    return { error: "Vui lòng nhập mã nhân viên (ví dụ: NV-006)." };
  }
  if (hoTen.length < 2) {
    return { error: "Vui lòng nhập họ tên nhân viên." };
  }
  if (!/^[0-9+\s()-]{8,15}$/.test(soDienThoai)) {
    return { error: "Số điện thoại nhân viên không hợp lệ." };
  }
  if (cccd.length < 9) {
    return { error: "Vui lòng nhập số CCCD/CMND hợp lệ." };
  }
  if (tenDangNhap.length < 3) {
    return { error: "Tên đăng nhập phải có ít nhất 3 ký tự." };
  }
  if (!laVaiTroNhanVien(vaiTroRaw)) {
    return { error: "Vai trò nhân viên không hợp lệ." };
  }

  const admin = createAdminClient();
  const { data: createdAuth, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { is_staff: true },
    user_metadata: {
      ho_ten: hoTen,
      so_dien_thoai: soDienThoai,
    },
  });

  if (authError || !createdAuth.user) {
    if (authError && /already|exists|registered/i.test(authError.message)) {
      return { error: "Email này đã được sử dụng cho một tài khoản khác." };
    }
    return {
      error: `Không thể tạo tài khoản Auth: ${authError?.message ?? "Lỗi không xác định"}`,
    };
  }

  // Dùng user client của chủ trung tâm để trigger nhật ký thao tác ghi nhận đúng người thực hiện.
  const supabase = await createClient();
  const { error: insertError } = await supabase.from("nhan_vien").insert({
    user_id: createdAuth.user.id,
    ma_nhan_vien: maNhanVien,
    ho_ten: hoTen,
    so_dien_thoai: soDienThoai,
    cccd,
    ten_dang_nhap: tenDangNhap,
    vai_tro: vaiTroRaw,
    trang_thai: "hoat_dong",
  });

  if (insertError) {
    await admin.auth.admin.deleteUser(createdAuth.user.id);
    if (insertError.code === "23505") {
      return { error: "Mã nhân viên hoặc tên đăng nhập đã tồn tại." };
    }
    return {
      error: chuanHoaLoiCSDL(insertError, "Không thể lưu hồ sơ nhân viên. Vui lòng thử lại."),
    };
  }

  revalidatePath("/quan-ly/nhan-vien");
  return {
    success: `Đã tạo nhân viên ${hoTen} (${maNhanVien}) với vai trò ${NHAN_VAI_TRO[vaiTroRaw]}.`,
  };
}

export async function doiVaiTroNhanVienAction(
  _prevState: KetQuaHanhDongNhanVien,
  formData: FormData,
): Promise<KetQuaHanhDongNhanVien> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const nhanVienId = String(formData.get("nhan_vien_id") ?? "").trim();
  const vaiTroRaw = formData.get("vai_tro");

  if (!nhanVienId || !laVaiTroNhanVien(vaiTroRaw)) {
    return { error: "Thông tin đổi vai trò không hợp lệ." };
  }

  const supabase = await createClient();
  const { data: target, error: findError } = await supabase
    .from("nhan_vien")
    .select("id, user_id, ho_ten, vai_tro")
    .eq("id", nhanVienId)
    .maybeSingle();

  if (findError || !target) {
    return { error: "Không tìm thấy hồ sơ nhân viên." };
  }

  if (target.user_id === auth.nguoiDung.id && vaiTroRaw !== "chu_trung_tam") {
    return {
      error: "Không thể tự hạ vai trò khỏi Chủ trung tâm của chính tài khoản đang đăng nhập.",
    };
  }

  const { error: updateError } = await supabase
    .from("nhan_vien")
    .update({ vai_tro: vaiTroRaw })
    .eq("id", nhanVienId);

  if (updateError) {
    return { error: chuanHoaLoiCSDL(updateError, "Không thể cập nhật vai trò. Vui lòng thử lại.") };
  }

  revalidatePath("/quan-ly/nhan-vien");
  return {
    success: `Đã đổi vai trò của ${target.ho_ten} sang ${NHAN_VAI_TRO[vaiTroRaw]}.`,
  };
}

export async function thuHoiNhanVienAction(
  _prevState: KetQuaHanhDongNhanVien,
  formData: FormData,
): Promise<KetQuaHanhDongNhanVien> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const nhanVienId = String(formData.get("nhan_vien_id") ?? "").trim();
  if (!nhanVienId) {
    return { error: "Thiếu mã hồ sơ nhân viên." };
  }

  const supabase = await createClient();
  const { data: target, error: findError } = await supabase
    .from("nhan_vien")
    .select("id, user_id, ho_ten, trang_thai")
    .eq("id", nhanVienId)
    .maybeSingle();

  if (findError || !target) {
    return { error: "Không tìm thấy hồ sơ nhân viên." };
  }

  if (target.user_id === auth.nguoiDung.id) {
    return { error: "Không thể tự thu hồi quyền của chính tài khoản đang đăng nhập." };
  }

  const { error: updateError } = await supabase
    .from("nhan_vien")
    .update({ trang_thai: "thu_hoi" })
    .eq("id", nhanVienId);

  if (updateError) {
    return {
      error: chuanHoaLoiCSDL(
        updateError,
        "Không thể cập nhật trạng thái nhân viên. Vui lòng thử lại.",
      ),
    };
  }

  const admin = createAdminClient();
  const { error: banError } = await admin.auth.admin.updateUserById(target.user_id, {
    ban_duration: "876000h",
  });

  if (banError) {
    return {
      error:
        "Đã đổi trạng thái thu hồi nhưng chưa khóa được tài khoản đăng nhập. Vui lòng thử lại.",
    };
  }

  const { error: rpcError } = await admin.rpc("thu_hoi_phien_nhan_vien", {
    p_user_id: target.user_id,
  });

  if (rpcError) {
    return {
      error:
        "Đã thu hồi quyền và khóa đăng nhập nhưng chưa xóa hết phiên đang mở. Vui lòng thử lại.",
    };
  }

  revalidatePath("/quan-ly/nhan-vien");
  return {
    success: `Đã thu hồi quyền và vô hiệu hóa toàn bộ phiên của ${target.ho_ten}.`,
  };
}

export async function khoiPhucNhanVienAction(
  _prevState: KetQuaHanhDongNhanVien,
  formData: FormData,
): Promise<KetQuaHanhDongNhanVien> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const nhanVienId = String(formData.get("nhan_vien_id") ?? "").trim();
  if (!nhanVienId) {
    return { error: "Thiếu mã hồ sơ nhân viên." };
  }

  const supabase = await createClient();
  const { data: target, error: findError } = await supabase
    .from("nhan_vien")
    .select("id, user_id, ho_ten, trang_thai")
    .eq("id", nhanVienId)
    .maybeSingle();

  if (findError || !target) {
    return { error: "Không tìm thấy hồ sơ nhân viên." };
  }

  const admin = createAdminClient();
  const { error: unbanError } = await admin.auth.admin.updateUserById(target.user_id, {
    ban_duration: "none",
  });

  if (unbanError) {
    return { error: "Không thể mở khóa tài khoản đăng nhập. Vui lòng thử lại." };
  }

  const { error: updateError } = await supabase
    .from("nhan_vien")
    .update({ trang_thai: "hoat_dong" })
    .eq("id", nhanVienId);

  if (updateError) {
    return {
      error: chuanHoaLoiCSDL(updateError, "Không thể khôi phục hồ sơ nhân viên. Vui lòng thử lại."),
    };
  }

  revalidatePath("/quan-ly/nhan-vien");
  return {
    success: `Đã khôi phục quyền hoạt động cho ${target.ho_ten}.`,
  };
}

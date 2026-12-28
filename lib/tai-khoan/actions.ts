"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction, layNguoiDungHienTai } from "@/lib/auth/session";
import { chuanHoaDanhSachAnh } from "@/lib/storage/anh-dinh-kem";
import { createAdminClient } from "@/lib/supabase/admin";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export async function guiDanhGiaAction(input: {
  readonly luotDatId: string;
  readonly soSao: number;
  readonly noiDung: string;
  readonly anhDinhKem?: readonly string[];
}): Promise<{ ok: boolean; thongBao: string }> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung || nguoiDung.loai !== "khach_hang") {
    return { ok: false, thongBao: "Vui lòng đăng nhập bằng tài khoản khách hàng." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gui_danh_gia_luot_dat", {
    p_luot_dat_id: input.luotDatId,
    p_so_sao: input.soSao,
    p_noi_dung: input.noiDung,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể gửi đánh giá.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string; danh_gia_id?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể gửi đánh giá." };
  }

  const anhHopLe = chuanHoaDanhSachAnh(input.anhDinhKem);
  if (anhHopLe.length > 0 && res.danh_gia_id) {
    const admin = createAdminClient();
    await admin
      .from("phan_hoi_danh_gia")
      .update({ anh_dinh_kem: anhHopLe })
      .eq("id", res.danh_gia_id);
  }

  revalidatePath("/lich-su-dat-san");
  revalidatePath("/quan-ly/danh-gia");
  return { ok: true, thongBao: "Cảm ơn bạn đã gửi đánh giá!" };
}

export async function phanHoiDanhGiaAction(input: {
  readonly danhGiaId: string;
  readonly phanHoi: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("phan_hoi_danh_gia_quan_ly", {
    p_danh_gia_id: input.danhGiaId,
    p_phan_hoi: input.phanHoi,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể phản hồi đánh giá.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể phản hồi đánh giá." };
  }

  revalidatePath("/quan-ly/danh-gia");
  revalidatePath("/lich-su-dat-san");
  return { ok: true, thongBao: "Đã gửi phản hồi đánh giá." };
}

export async function capNhatRiengTuAction(input: {
  readonly hoTen?: string;
  readonly soDienThoai?: string;
  readonly dongYQuangBa: boolean;
  readonly dongYNhacLich: boolean;
}): Promise<{ ok: boolean; thongBao: string }> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung || nguoiDung.loai !== "khach_hang") {
    return { ok: false, thongBao: "Vui lòng đăng nhập bằng tài khoản khách hàng." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cap_nhat_tuy_chon_rieng_tu_khach", {
    p_ho_ten: input.hoTen?.trim() || undefined,
    p_so_dien_thoai: input.soDienThoai?.trim() ?? "",
    p_dong_y_quang_ba: input.dongYQuangBa,
    p_dong_y_nhac_lich: input.dongYNhacLich,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể cập nhật tùy chọn.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể cập nhật tùy chọn." };
  }

  revalidatePath("/tai-khoan");
  return { ok: true, thongBao: "Đã lưu thông tin và tùy chọn liên lạc." };
}

export async function taoYeuCauXoaDuLieuAction(input: {
  readonly loaiYeuCau: "xoa_du_lieu" | "xuat_du_lieu";
  readonly lyDo?: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung || nguoiDung.loai !== "khach_hang") {
    return { ok: false, thongBao: "Vui lòng đăng nhập bằng tài khoản khách hàng." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_yeu_cau_xoa_du_lieu", {
    p_loai_yeu_cau: input.loaiYeuCau,
    p_ly_do: input.lyDo?.trim() || undefined,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể gửi yêu cầu dữ liệu cá nhân."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể gửi yêu cầu dữ liệu cá nhân." };
  }

  revalidatePath("/tai-khoan");
  revalidatePath("/quan-ly/danh-gia");
  return { ok: true, thongBao: "Đã ghi nhận yêu cầu dữ liệu cá nhân (Chờ xử lý)." };
}

export async function xuLyYeuCauDuLieuAction(input: {
  readonly yeuCauId: string;
  readonly trangThai: "dang_xu_ly" | "da_hoan_thanh" | "tu_choi";
  readonly ghiChu?: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("xu_ly_yeu_cau_du_lieu_ca_nhan", {
    p_yeu_cau_id: input.yeuCauId,
    p_trang_thai: input.trangThai,
    p_ghi_chu: input.ghiChu?.trim() || undefined,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể xử lý yêu cầu dữ liệu cá nhân."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể xử lý yêu cầu dữ liệu cá nhân." };
  }

  revalidatePath("/quan-ly/danh-gia");
  return { ok: true, thongBao: "Đã cập nhật trạng thái yêu cầu dữ liệu cá nhân." };
}

"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { layDanhSachBangGia } from "@/lib/quan-ly/queries";
import {
  chuanHoaVaKiemTraBangGia,
  formatPhutSangGio,
  formatTienVnd,
  parseGioSangPhut,
  phanTichLoiPostgresQuanLy,
} from "@/lib/quan-ly/validation";
import { createClient } from "@/lib/supabase/server";
import type { KetQuaHanhDongQuanLy } from "../san/actions";

function docFormBangGia(formData: FormData) {
  const tuPhut = parseGioSangPhut(String(formData.get("tu_gio") ?? ""));
  const denPhut = parseGioSangPhut(String(formData.get("den_gio") ?? ""));
  const donGiaGio = Number(formData.get("don_gia_gio"));

  if (tuPhut === null || denPhut === null) {
    return { ok: false as const, error: "Khung giờ bắt đầu/kết thúc không hợp lệ (HH:MM)." };
  }

  return {
    ok: true as const,
    raw: {
      maBangGia: String(formData.get("ma_bang_gia") ?? ""),
      loaiMon: formData.get("loai_mon"),
      loaiNgay: formData.get("loai_ngay"),
      tuPhut,
      denPhut,
      donGiaGio,
      hieuLucTu: String(formData.get("hieu_luc_tu") ?? ""),
      hetHanTu: String(formData.get("het_han_tu") ?? ""),
    },
  };
}

export async function taoBangGiaAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const formParsed = docFormBangGia(formData);
  if (!formParsed.ok) {
    return { error: formParsed.error };
  }

  const existingRes = await layDanhSachBangGia();
  if (existingRes.error !== null) {
    return { error: `Không thể đọc bảng giá hiện tại: ${existingRes.error}` };
  }

  const validated = chuanHoaVaKiemTraBangGia(formParsed.raw, existingRes.data);
  if (!validated.ok) {
    return { error: validated.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("bang_gia").insert(validated.data);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "bang_gia") };
  }

  revalidatePath("/quan-ly/bang-gia");
  revalidatePath("/bang-gia");
  revalidatePath("/lich-trong");

  return {
    success: `Đã thêm quy tắc giá ${validated.data.ma_bang_gia} (${formatPhutSangGio(validated.data.tu_phut)}–${formatPhutSangGio(validated.data.den_phut)}: ${formatTienVnd(validated.data.don_gia_gio)}/giờ).`,
  };
}

export async function capNhatBangGiaAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const bangGiaId = String(formData.get("bang_gia_id") ?? "").trim();
  if (!bangGiaId) {
    return { error: "Thiếu mã định danh dòng bảng giá." };
  }

  const formParsed = docFormBangGia(formData);
  if (!formParsed.ok) {
    return { error: formParsed.error };
  }

  const existingRes = await layDanhSachBangGia();
  if (existingRes.error !== null) {
    return { error: `Không thể đọc bảng giá hiện tại: ${existingRes.error}` };
  }

  const validated = chuanHoaVaKiemTraBangGia(formParsed.raw, existingRes.data, bangGiaId);
  if (!validated.ok) {
    return { error: validated.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("bang_gia").update(validated.data).eq("id", bangGiaId);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "bang_gia") };
  }

  revalidatePath("/quan-ly/bang-gia");
  revalidatePath("/bang-gia");
  revalidatePath("/lich-trong");

  return {
    success: `Đã cập nhật dòng giá ${validated.data.ma_bang_gia} (${formatTienVnd(validated.data.don_gia_gio)}/giờ).`,
  };
}

export async function xoaBangGiaAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const bangGiaId = String(formData.get("bang_gia_id") ?? "").trim();
  if (!bangGiaId) {
    return { error: "Thiếu mã định danh dòng bảng giá cần xóa." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("bang_gia").delete().eq("id", bangGiaId);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "bang_gia") };
  }

  revalidatePath("/quan-ly/bang-gia");
  revalidatePath("/bang-gia");
  revalidatePath("/lich-trong");

  return {
    success: "Đã xóa quy tắc bảng giá.",
  };
}

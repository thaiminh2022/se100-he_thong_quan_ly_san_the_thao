"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { layDanhSachGioMoCua } from "@/lib/quan-ly/queries";
import {
  TEN_THU_TRONG_TUAN,
  chuanHoaVaKiemTraGioMoCua,
  formatPhutSangGio,
  parseGioSangPhut,
  phanTichLoiPostgresQuanLy,
} from "@/lib/quan-ly/validation";
import { createClient } from "@/lib/supabase/server";
import type { KetQuaHanhDongQuanLy } from "../san/actions";

function docFormGioMoCua(formData: FormData) {
  const thuTrongTuan = Number(formData.get("thu_trong_tuan"));
  const gioMoPhut = parseGioSangPhut(String(formData.get("gio_mo") ?? ""));
  const gioDongPhut = parseGioSangPhut(String(formData.get("gio_dong") ?? ""));
  const dangMoCua = formData.get("dang_mo_cua") === "true";

  if (gioMoPhut === null || gioDongPhut === null) {
    return { ok: false as const, error: "Giờ mở cửa hoặc giờ đóng cửa không hợp lệ (HH:MM)." };
  }

  return {
    ok: true as const,
    raw: {
      thuTrongTuan,
      mua: String(formData.get("mua") ?? "mac_dinh"),
      hieuLucTu: String(formData.get("hieu_luc_tu") ?? ""),
      hetHanTu: String(formData.get("het_han_tu") ?? ""),
      gioMoPhut,
      gioDongPhut,
      dangMoCua,
    },
  };
}

export async function taoGioMoCuaAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const formParsed = docFormGioMoCua(formData);
  if (!formParsed.ok) {
    return { error: formParsed.error };
  }

  const existingRes = await layDanhSachGioMoCua();
  if (existingRes.error !== null) {
    return { error: `Không thể đọc cấu hình giờ mở cửa hiện tại: ${existingRes.error}` };
  }

  const validated = chuanHoaVaKiemTraGioMoCua(formParsed.raw, existingRes.data);
  if (!validated.ok) {
    return { error: validated.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("gio_mo_cua").insert(validated.data);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "gio_mo_cua") };
  }

  revalidatePath("/quan-ly/gio-mo-cua");
  revalidatePath("/gioi-thieu");
  revalidatePath("/lich-trong");

  return {
    success: `Đã thêm giờ mở cửa ${TEN_THU_TRONG_TUAN[validated.data.thu_trong_tuan]} (${formatPhutSangGio(validated.data.gio_mo_phut)}–${formatPhutSangGio(validated.data.gio_dong_phut)}).`,
  };
}

export async function capNhatGioMoCuaAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const gioMoCuaId = String(formData.get("gio_mo_cua_id") ?? "").trim();
  if (!gioMoCuaId) {
    return { error: "Thiếu mã định danh cấu hình giờ mở cửa." };
  }

  const formParsed = docFormGioMoCua(formData);
  if (!formParsed.ok) {
    return { error: formParsed.error };
  }

  const existingRes = await layDanhSachGioMoCua();
  if (existingRes.error !== null) {
    return { error: `Không thể đọc cấu hình giờ mở cửa hiện tại: ${existingRes.error}` };
  }

  const validated = chuanHoaVaKiemTraGioMoCua(formParsed.raw, existingRes.data, gioMoCuaId);
  if (!validated.ok) {
    return { error: validated.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("gio_mo_cua").update(validated.data).eq("id", gioMoCuaId);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "gio_mo_cua") };
  }

  revalidatePath("/quan-ly/gio-mo-cua");
  revalidatePath("/gioi-thieu");
  revalidatePath("/lich-trong");

  return {
    success: `Đã cập nhật giờ mở cửa ${TEN_THU_TRONG_TUAN[validated.data.thu_trong_tuan]} (${formatPhutSangGio(validated.data.gio_mo_phut)}–${formatPhutSangGio(validated.data.gio_dong_phut)}).`,
  };
}

export async function xoaGioMoCuaAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const gioMoCuaId = String(formData.get("gio_mo_cua_id") ?? "").trim();
  if (!gioMoCuaId) {
    return { error: "Thiếu mã định danh cấu hình giờ mở cửa cần xóa." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("gio_mo_cua").delete().eq("id", gioMoCuaId);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "gio_mo_cua") };
  }

  revalidatePath("/quan-ly/gio-mo-cua");
  revalidatePath("/gioi-thieu");
  revalidatePath("/lich-trong");

  return {
    success: "Đã xóa cấu hình giờ mở cửa.",
  };
}

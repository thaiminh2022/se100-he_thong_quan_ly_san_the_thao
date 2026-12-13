"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import {
  NHAN_TRANG_THAI_SAN,
  chuanHoaVaKiemTraSan,
  laTrangThaiSan,
  phanTichLoiPostgresQuanLy,
} from "@/lib/quan-ly/validation";
import { createClient } from "@/lib/supabase/server";

export interface KetQuaHanhDongQuanLy {
  error?: string;
  success?: string;
}

function docFormSan(formData: FormData) {
  const sucChuaRaw = Number(formData.get("suc_chua"));
  const demVeSinhRaw = Number(formData.get("dem_ve_sinh_phut") ?? 0);

  return chuanHoaVaKiemTraSan({
    maSan: String(formData.get("ma_san") ?? ""),
    tenSan: String(formData.get("ten_san") ?? ""),
    loaiMon: formData.get("loai_mon"),
    sucChua: sucChuaRaw,
    viTri: String(formData.get("vi_tri") ?? ""),
    anhUrl: String(formData.get("anh_url") ?? ""),
    trangThai: formData.get("trang_thai") ?? "trong",
    demVeSinhPhut: demVeSinhRaw,
    ghiChu: String(formData.get("ghi_chu") ?? ""),
  });
}

export async function taoSanAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const parsed = docFormSan(formData);
  if (!parsed.ok) {
    return { error: parsed.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("san").insert(parsed.data);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "san") };
  }

  revalidatePath("/quan-ly/san");
  revalidatePath("/san");
  revalidatePath("/lich-trong");

  return {
    success: `Đã thêm sân ${parsed.data.ma_san} (${parsed.data.ten_san}).`,
  };
}

export async function capNhatSanAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const sanId = String(formData.get("san_id") ?? "").trim();
  if (!sanId) {
    return { error: "Thiếu mã định danh sân cần cập nhật." };
  }

  const parsed = docFormSan(formData);
  if (!parsed.ok) {
    return { error: parsed.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("san").update(parsed.data).eq("id", sanId);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "san") };
  }

  revalidatePath("/quan-ly/san");
  revalidatePath("/san");
  revalidatePath("/lich-trong");

  return {
    success: `Đã cập nhật thông tin sân ${parsed.data.ma_san}.`,
  };
}

export async function doiTrangThaiSanAction(
  _prevState: KetQuaHanhDongQuanLy,
  formData: FormData,
): Promise<KetQuaHanhDongQuanLy> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const sanId = String(formData.get("san_id") ?? "").trim();
  const trangThaiRaw = formData.get("trang_thai");

  if (!sanId || !laTrangThaiSan(trangThaiRaw)) {
    return { error: "Trạng thái sân không hợp lệ." };
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("san")
    .update({ trang_thai: trangThaiRaw })
    .eq("id", sanId)
    .select("ma_san")
    .maybeSingle();

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "san") };
  }

  if (!updated) {
    return { error: "Không tìm thấy sân cần đổi trạng thái." };
  }

  revalidatePath("/quan-ly/san");
  revalidatePath("/san");
  revalidatePath("/lich-trong");

  return {
    success: `Đã chuyển sân ${updated.ma_san} sang trạng thái ${NHAN_TRANG_THAI_SAN[trangThaiRaw]}.`,
  };
}

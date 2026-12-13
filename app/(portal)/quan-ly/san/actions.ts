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
  const { dem_ve_sinh_phut: demVeSinhPhut, ...sanFields } = parsed.data;
  const { error } = await supabase.from("san").update(sanFields).eq("id", sanId);

  if (error) {
    return { error: phanTichLoiPostgresQuanLy(error, "san") };
  }

  const { data: demData, error: demError } = await supabase.rpc("cap_nhat_dem_ve_sinh_san", {
    p_san_id: sanId,
    p_dem_ve_sinh_phut: demVeSinhPhut,
  });

  if (demError) {
    return { error: demError.message };
  }

  const rpcObj = demData as {
    ok?: boolean;
    thong_bao?: string;
    so_cap_luot_hien_huu_nho_hon_dem_moi?: number;
  } | null;
  if (rpcObj && rpcObj.ok === false) {
    return { error: rpcObj.thong_bao ?? "Không thể cập nhật đệm vệ sinh sân." };
  }

  revalidatePath("/quan-ly/san");
  revalidatePath("/san");
  revalidatePath("/lich-trong");

  const soCap = rpcObj?.so_cap_luot_hien_huu_nho_hon_dem_moi ?? 0;
  return {
    success:
      soCap > 0
        ? `Đã cập nhật sân ${parsed.data.ma_san} (đệm ${demVeSinhPhut} phút). Lưu ý: có ${soCap} cặp lượt đặt đã xác nhận trước đó giữ nguyên bản chụp đệm cũ.`
        : `Đã cập nhật thông tin sân ${parsed.data.ma_san} (đệm vệ sinh ${demVeSinhPhut} phút).`,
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

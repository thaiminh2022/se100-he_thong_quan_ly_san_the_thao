"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export async function taoNhiemVuVeSinhAction(input: {
  readonly sanId: string;
  readonly khungGioDuKien: string;
  readonly chiThi: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_nhiem_vu_ve_sinh", {
    p_san_id: input.sanId,
    p_khung_gio_du_kien: input.khungGioDuKien,
    p_chi_thi: input.chiThi,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể giao nhiệm vụ vệ sinh.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể giao nhiệm vụ vệ sinh." };
  }

  revalidatePath("/ve-sinh");
  return { ok: true, thongBao: "Đã giao nhiệm vụ vệ sinh sân." };
}

export async function capNhatNhiemVuVeSinhAction(input: {
  readonly nhiemVuId: string;
  readonly trangThai: "moi" | "dang_lam" | "hoan_thanh";
  readonly ghiChu?: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan", "nhan_vien_ve_sinh"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cap_nhat_nhiem_vu_ve_sinh", {
    p_nhiem_vu_id: input.nhiemVuId,
    p_trang_thai: input.trangThai,
    p_ghi_chu: input.ghiChu?.trim() || undefined,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể cập nhật nhiệm vụ vệ sinh."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể cập nhật nhiệm vụ vệ sinh." };
  }

  revalidatePath("/ve-sinh");
  return { ok: true, thongBao: "Đã cập nhật trạng thái nhiệm vụ vệ sinh." };
}

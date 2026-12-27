"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export interface LuotAnhHuongBaoTri {
  readonly loai_nguon: string;
  readonly nguon_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly ma_dat: string | null;
}

export interface KetQuaBaoTri {
  readonly ok: boolean;
  readonly thongBao: string;
  readonly luotAnhHuong?: readonly LuotAnhHuongBaoTri[];
}

export async function taoLichBaoTriAction(input: {
  readonly sanId: string;
  readonly batDauIso: string;
  readonly ketThucIso: string;
  readonly moTa: string;
  readonly nhanVienPhuTrachId?: string;
  readonly soTuanLap: number;
  readonly chiPhi: number;
}): Promise<KetQuaBaoTri> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_lich_bao_tri", {
    p_san_id: input.sanId,
    p_bat_dau: input.batDauIso,
    p_ket_thuc: input.ketThucIso,
    p_mo_ta: input.moTa,
    p_nhan_vien_phu_trach_id: input.nhanVienPhuTrachId || undefined,
    p_so_tuan_lap: input.soTuanLap,
    p_chi_phi: input.chiPhi,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể tạo lịch bảo trì.") };
  }

  const res = data as {
    ok?: boolean;
    thong_bao?: string;
    so_lich_da_tao?: number;
    luot_anh_huong?: LuotAnhHuongBaoTri[];
  } | null;

  if (!res || res.ok !== true) {
    return {
      ok: false,
      thongBao: res?.thong_bao ?? "Không thể tạo lịch bảo trì.",
      luotAnhHuong: res?.luot_anh_huong ?? [],
    };
  }

  revalidatePath("/quan-ly/bao-tri");
  revalidatePath("/lich-trong");
  revalidatePath("/ve-sinh");

  return {
    ok: true,
    thongBao: `Đã tạo ${res.so_lich_da_tao ?? 1} lịch bảo trì định kỳ.`,
  };
}

export async function capNhatTrangThaiBaoTriAction(
  lichBaoTriId: string,
  trangThai: "len_lich" | "dang_thuc_hien" | "hoan_thanh" | "da_huy",
): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cap_nhat_trang_thai_lich_bao_tri", {
    p_lich_bao_tri_id: lichBaoTriId,
    p_trang_thai: trangThai,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể cập nhật lịch bảo trì.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể cập nhật lịch bảo trì." };
  }

  revalidatePath("/quan-ly/bao-tri");
  revalidatePath("/lich-trong");

  return { ok: true, thongBao: "Đã cập nhật trạng thái lịch bảo trì." };
}

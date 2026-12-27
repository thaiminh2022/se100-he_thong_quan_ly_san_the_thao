"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export async function nhapChiPhiVanHanhAction(input: {
  readonly ngayChi: string;
  readonly loaiChiPhi: "bao_tri" | "dien_nuoc" | "khac";
  readonly soTien: number;
  readonly moTa: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "ke_toan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("nhap_chi_phi_van_hanh", {
    p_ngay_chi: input.ngayChi,
    p_loai_chi_phi: input.loaiChiPhi,
    p_so_tien: input.soTien,
    p_mo_ta: input.moTa,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể ghi nhận chi phí vận hành."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể ghi nhận chi phí vận hành." };
  }

  revalidatePath("/ke-toan");
  return { ok: true, thongBao: "Đã ghi nhận chi phí vận hành." };
}

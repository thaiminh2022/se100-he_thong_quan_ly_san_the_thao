"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type KetQuaVatTu =
  | {
      readonly ok: true;
      readonly maPhieu: string;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

export async function lapPhieuKhoAction(input: {
  readonly loaiPhieu: "nhap" | "xuat" | "bao_hong";
  readonly hangHoaId: string;
  readonly soLuong: number;
  readonly donGia: number;
  readonly ghiChu?: string;
}): Promise<KetQuaVatTu> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "quan_ly_vat_tu"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("lap_phieu_kho", {
    p_loai_phieu: input.loaiPhieu,
    p_cac_dong: [
      {
        hang_hoa_id: input.hangHoaId,
        so_luong: input.soLuong,
        don_gia: input.donGia,
      },
    ],
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return { ok: false, maLoi: "LOI_CSDL", thongBao: error.message };
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hệ thống không đúng định dạng.",
    };
  }

  const obj = data as Record<string, unknown>;
  if (obj["ok"] !== true) {
    return {
      ok: false,
      maLoi: typeof obj["ma_loi"] === "string" ? obj["ma_loi"] : "LOI_PHIEU_KHO",
      thongBao:
        typeof obj["thong_bao"] === "string" ? obj["thong_bao"] : "Không thể lập phiếu kho.",
    };
  }

  revalidatePath("/vat-tu");
  return {
    ok: true,
    maPhieu: typeof obj["ma_phieu"] === "string" ? obj["ma_phieu"] : "",
  };
}

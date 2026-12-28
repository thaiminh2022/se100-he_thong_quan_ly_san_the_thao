"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export type KetQuaCaLam =
  | {
      readonly ok: true;
      readonly duLieu: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

function phanTichRpc(data: unknown, fallbackError: string): KetQuaCaLam {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hệ thống không đúng định dạng.",
    };
  }
  const obj = data as Record<string, unknown>;
  if (obj["ok"] === true) {
    return { ok: true, duLieu: obj };
  }
  return {
    ok: false,
    maLoi: typeof obj["ma_loi"] === "string" ? obj["ma_loi"] : "LOI_CA_LAM",
    thongBao: typeof obj["thong_bao"] === "string" ? obj["thong_bao"] : fallbackError,
  };
}

export async function moCaLamAction(input: {
  readonly tienMatDauCa: number;
  readonly ghiChu?: string;
}): Promise<KetQuaCaLam> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mo_ca_lam", {
    p_tien_mat_dau_ca: input.tienMatDauCa,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể mở ca làm."),
    };
  }

  const kq = phanTichRpc(data, "Không thể mở ca làm.");
  if (kq.ok) {
    revalidatePath("/quan-ly");
    revalidatePath("/le-tan/ca-lam");
    revalidatePath("/le-tan/hom-nay");
  }
  return kq;
}

export async function chotCaLamAction(input: {
  readonly caLamId: string;
  readonly thucTeTienMat: number;
  readonly thucTePos: number;
  readonly thucTeQr: number;
  readonly lyDoChenhLech?: string;
  readonly nguoiPhuTrachId?: string;
  readonly ghiChu?: string;
}): Promise<KetQuaCaLam> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan", "ke_toan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chot_ca_lam", {
    p_ca_lam_id: input.caLamId,
    p_thuc_te_tien_mat: input.thucTeTienMat,
    p_thuc_te_pos: input.thucTePos,
    p_thuc_te_qr: input.thucTeQr,
    p_ly_do_chenh_lech: input.lyDoChenhLech?.trim() || null,
    p_nguoi_phu_trach_id: input.nguoiPhuTrachId?.trim() || null,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể chốt ca làm."),
    };
  }

  const kq = phanTichRpc(data, "Không thể chốt ca làm.");
  if (kq.ok) {
    revalidatePath("/le-tan/ca-lam");
    revalidatePath("/quan-ly");
    revalidatePath("/ke-toan");
  }
  return kq;
}

export async function capNhatXuLyChenhLechAction(input: {
  readonly caLamId: string;
  readonly trangThaiXuLy: "khong_chenh_lech" | "cho_xu_ly" | "da_xu_ly";
  readonly ghiChu?: string;
}): Promise<KetQuaCaLam> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "ke_toan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cap_nhat_xu_ly_chenh_lech_ca", {
    p_ca_lam_id: input.caLamId,
    p_trang_thai_xu_ly: input.trangThaiXuLy,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể cập nhật trạng thái xử lý chênh lệch."),
    };
  }

  const kq = phanTichRpc(data, "Không thể cập nhật trạng thái xử lý chênh lệch.");
  if (kq.ok) {
    revalidatePath("/le-tan/ca-lam");
    revalidatePath("/ke-toan");
  }
  return kq;
}

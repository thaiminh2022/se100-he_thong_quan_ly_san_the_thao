"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { yeuCauCaDangMoChoLeTan } from "@/lib/ca-lam/guards";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export type KetQuaCheckInOut =
  | {
      readonly ok: true;
      readonly maDat: string;
      readonly trangThai: string;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

function phanTichRpc(data: unknown, fallbackError: string): KetQuaCheckInOut {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hệ thống không đúng định dạng.",
    };
  }
  const obj = data as Record<string, unknown>;
  if (obj["ok"] === true) {
    return {
      ok: true,
      maDat: typeof obj["ma_dat"] === "string" ? obj["ma_dat"] : "",
      trangThai: typeof obj["trang_thai"] === "string" ? obj["trang_thai"] : "",
    };
  }
  return {
    ok: false,
    maLoi: typeof obj["ma_loi"] === "string" ? obj["ma_loi"] : "LOI_THAO_TAC",
    thongBao: typeof obj["thong_bao"] === "string" ? obj["thong_bao"] : fallbackError,
  };
}

export async function checkInLuotDatAction(
  luotDatId: string,
  maDat: string,
): Promise<KetQuaCheckInOut> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const checkCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!checkCa.ok) {
    return { ok: false, maLoi: "CHUA_MO_CA", thongBao: checkCa.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_in_luot_dat", {
    p_luot_dat_id: luotDatId,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể check-in lượt đặt."),
    };
  }

  const kq = phanTichRpc(data, "Không thể check-in lượt đặt.");
  if (kq.ok) {
    revalidatePath("/le-tan/hom-nay");
    revalidatePath(`/dat-san/${encodeURIComponent(maDat)}`);
    revalidatePath("/lich-trong");
  }
  return kq;
}

export async function checkOutLuotDatAction(
  luotDatId: string,
  maDat: string,
): Promise<KetQuaCheckInOut> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const checkCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!checkCa.ok) {
    return { ok: false, maLoi: "CHUA_MO_CA", thongBao: checkCa.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_out_luot_dat", {
    p_luot_dat_id: luotDatId,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể check-out lượt đặt."),
    };
  }

  const kq = phanTichRpc(data, "Không thể check-out lượt đặt.");
  if (kq.ok) {
    revalidatePath("/le-tan/hom-nay");
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(maDat)}`);
    revalidatePath(`/dat-san/${encodeURIComponent(maDat)}`);
    revalidatePath("/lich-trong");
  }
  return kq;
}

"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { yeuCauCaDangMoChoLeTan } from "@/lib/ca-lam/guards";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export interface TuanTrungItem {
  readonly tuan: number;
  readonly ngay: string;
  readonly ly_do: string;
}

export interface TuanDaTaoItem {
  readonly tuan: number;
  readonly ngay: string;
  readonly luot_dat_id: string;
  readonly ma_dat: string;
  readonly tien_san: number;
}

export interface KetQuaLichLapLai {
  readonly ok: boolean;
  readonly thongBao: string;
  readonly maChuoi?: string;
  readonly tuanTrung?: readonly TuanTrungItem[];
  readonly cacTuanDaTao?: readonly TuanDaTaoItem[];
}

export async function taoLichLapLaiAction(input: {
  readonly sanId: string;
  readonly khachHangId: string;
  readonly ngayBatDau: string;
  readonly tuPhut: number;
  readonly denPhut: number;
  readonly soTuan: number;
  readonly boQuaTrung: boolean;
  readonly ghiChu?: string;
}): Promise<KetQuaLichLapLai> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const checkCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!checkCa.ok) {
    return { ok: false, thongBao: checkCa.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_lich_lap_lai", {
    p_san_id: input.sanId,
    p_khach_hang_id: input.khachHangId,
    p_ngay_bat_dau: input.ngayBatDau,
    p_tu_phut: input.tuPhut,
    p_den_phut: input.denPhut,
    p_so_tuan: input.soTuan,
    p_bo_qua_trung: input.boQuaTrung,
    p_xac_nhan_dieu_khoan: true,
    p_ghi_chu: input.ghiChu?.trim() || undefined,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể tạo chuỗi lịch lặp lại.") };
  }

  const res = data as {
    ok?: boolean;
    thong_bao?: string;
    ma_chuoi?: string;
    tuan_trung?: TuanTrungItem[];
    cac_tuan_da_tao?: TuanDaTaoItem[];
  } | null;

  if (!res || res.ok !== true) {
    return {
      ok: false,
      thongBao: res?.thong_bao ?? "Không thể tạo chuỗi lịch lặp lại.",
      tuanTrung: res?.tuan_trung ?? [],
    };
  }

  revalidatePath("/le-tan/lich-lap-lai");
  revalidatePath("/le-tan/hom-nay");
  revalidatePath("/lich-trong");

  return {
    ok: true,
    thongBao: `Đã tạo chuỗi ${res.ma_chuoi ?? ""} (${res.cac_tuan_da_tao?.length ?? 0} tuần).`,
    maChuoi: res.ma_chuoi,
    tuanTrung: res.tuan_trung ?? [],
    cacTuanDaTao: res.cac_tuan_da_tao ?? [],
  };
}

export async function huyChuoiLichLapLaiAction(
  lichLapLaiId: string,
  lyDo?: string,
): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const checkCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!checkCa.ok) {
    return { ok: false, thongBao: checkCa.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("huy_chuoi_lich_lap_lai", {
    p_lich_lap_lai_id: lichLapLaiId,
    p_ly_do: lyDo?.trim() || undefined,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể hủy chuỗi lịch lặp lại.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string; so_luot_da_huy?: number } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể hủy chuỗi lịch lặp lại." };
  }

  revalidatePath("/le-tan/lich-lap-lai");
  revalidatePath("/le-tan/hom-nay");
  revalidatePath("/lich-trong");

  return {
    ok: true,
    thongBao: `Đã hủy chuỗi lịch lặp lại (${res.so_luot_da_huy ?? 0} lượt tương lai được giải phóng).`,
  };
}

"use server";

import { revalidatePath } from "next/cache";
import type { DoiTuongVoucher, HangHoiVien } from "@/domain/hoi-vien";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export async function taoVoucherAction(input: {
  readonly maVoucher: string;
  readonly tenChuongTrinh: string;
  readonly loaiGiam: "phan_tram" | "so_tien";
  readonly giaTri: number;
  readonly giamToiDa?: number | null;
  readonly donToiThieu: number;
  readonly hangToiThieu?: HangHoiVien;
  readonly hangApDung?: readonly DoiTuongVoucher[] | null;
  readonly soLuotToiDa?: number | null;
  readonly hieuLucTu: string;
  readonly hetHanTu?: string | null;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_voucher", {
    p_ma_voucher: input.maVoucher,
    p_ten_chuong_trinh: input.tenChuongTrinh,
    p_loai_giam: input.loaiGiam,
    p_gia_tri: input.giaTri,
    p_giam_toi_da: input.giamToiDa ?? undefined,
    p_don_toi_thieu: input.donToiThieu,
    p_hang_toi_thieu: input.hangToiThieu ?? "thuong",
    p_hang_ap_dung: input.hangApDung ? [...input.hangApDung] : undefined,
    p_so_luot_toi_da: input.soLuotToiDa ?? undefined,
    p_hieu_luc_tu: input.hieuLucTu,
    p_het_han_tu: input.hetHanTu || undefined,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể tạo voucher.") };
  }

  const res = data as {
    ok?: boolean;
    thong_bao?: string;
    ma_voucher?: string;
    trang_thai?: string;
  } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể tạo voucher." };
  }

  revalidatePath("/quan-ly/khuyen-mai");
  return {
    ok: true,
    thongBao: `Đã tạo voucher ${res.ma_voucher ?? ""} (${res.trang_thai === "da_duyet" ? "Đã duyệt" : "Chờ chủ trung tâm duyệt"}).`,
  };
}

export async function duyetVoucherAction(
  voucherId: string,
  trangThai: "da_duyet" | "tam_dung" | "het_han",
): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("duyet_voucher", {
    p_voucher_id: voucherId,
    p_trang_thai: trangThai,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể cập nhật trạng thái voucher."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể cập nhật trạng thái voucher." };
  }

  revalidatePath("/quan-ly/khuyen-mai");
  return { ok: true, thongBao: "Đã cập nhật trạng thái voucher." };
}

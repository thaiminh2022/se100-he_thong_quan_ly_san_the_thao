"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

export interface TrangThaiTraCuu {
  readonly error?: string;
}

function chuanHoaSdt(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("84") && digits.length >= 10) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export async function traCuuLuotDatAction(
  _prevState: TrangThaiTraCuu,
  formData: FormData,
): Promise<TrangThaiTraCuu> {
  const maDat = String(formData.get("maDat") ?? "")
    .trim()
    .toUpperCase();
  const soDienThoai = chuanHoaSdt(String(formData.get("soDienThoai") ?? ""));

  if (!maDat || soDienThoai.length < 8) {
    return {
      error: "Vui lòng nhập đầy đủ mã đặt sân (VD: LD-...) và số điện thoại hợp lệ.",
    };
  }

  const admin = createAdminClient();
  const { data: ld, error } = await admin
    .from("luot_dat")
    .select("id, ma_dat, access_token, khach_hang:khach_hang_id ( user_id, so_dien_thoai )")
    .eq("ma_dat", maDat)
    .maybeSingle();

  if (error || !ld) {
    return {
      error: "Không tìm thấy lượt đặt khớp với mã đặt sân và số điện thoại đã nhập.",
    };
  }

  const kh = Array.isArray(ld.khach_hang) ? ld.khach_hang[0] : ld.khach_hang;
  const sdtTrongDb = chuanHoaSdt(
    (kh as { so_dien_thoai?: string | null } | null)?.so_dien_thoai ?? "",
  );

  if (!sdtTrongDb || sdtTrongDb !== soDienThoai) {
    return {
      error: "Không tìm thấy lượt đặt khớp với mã đặt sân và số điện thoại đã nhập.",
    };
  }

  const userId = (kh as { user_id?: string | null } | null)?.user_id ?? null;
  if (userId) {
    return {
      error:
        "Lượt đặt này thuộc tài khoản hội viên. Vui lòng đăng nhập để xem chi tiết trong Lịch sử đặt sân.",
    };
  }

  let token = ld.access_token;
  if (!token) {
    token = crypto.randomBytes(16).toString("hex");
    await admin.from("luot_dat").update({ access_token: token }).eq("id", ld.id);
  }

  redirect(`/dat-san/${encodeURIComponent(ld.ma_dat)}?token=${encodeURIComponent(token)}`);
}

"use server";

import { revalidatePath } from "next/cache";
import {
  kiemTraGiaTriThamSo,
  kiemTraRangBuocCheoThamSo,
  taoBanGhiDongBoThamSo,
} from "@/domain/tham-so";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export interface KetQuaCapNhatThamSo {
  readonly error?: string;
  readonly success?: string;
}

export async function capNhatThamSoAction(
  _prevState: KetQuaCapNhatThamSo,
  formData: FormData,
): Promise<KetQuaCapNhatThamSo> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { error: auth.thongBao };
  }

  const khoa = String(formData.get("khoa") ?? "").trim();
  const giaTriTho = String(formData.get("gia_tri") ?? "");

  const ketQua = kiemTraGiaTriThamSo(khoa, giaTriTho);
  if (!ketQua.ok) {
    return { error: ketQua.thongBao };
  }

  const supabase = await createClient();
  const { data: hienTai, error: errDoc } = await supabase
    .from("tham_so_he_thong")
    .select("khoa, gia_tri");

  if (errDoc) {
    return {
      error: chuanHoaLoiCSDL(errDoc, "Không thể đọc cấu hình tham số hiện tại để kiểm tra."),
    };
  }

  const banDoSauCapNhat = new Map<string, string>();
  for (const row of hienTai ?? []) {
    banDoSauCapNhat.set(row.khoa, row.gia_tri);
  }
  banDoSauCapNhat.set(ketQua.dinhNghia.khoa, ketQua.giaTri);

  const loiCheo = kiemTraRangBuocCheoThamSo(banDoSauCapNhat);
  if (loiCheo) {
    return { error: loiCheo };
  }

  const banGhiCapNhat = [...taoBanGhiDongBoThamSo(ketQua.dinhNghia, ketQua.giaTri)];
  const { error: errGhi } = await supabase
    .from("tham_so_he_thong")
    .upsert(banGhiCapNhat, { onConflict: "khoa" });

  if (errGhi) {
    return { error: chuanHoaLoiCSDL(errGhi, "Không thể lưu thay đổi tham số hệ thống.") };
  }

  revalidatePath("/quan-ly/cau-hinh");
  revalidatePath("/quy-dinh");
  revalidatePath("/lich-trong");
  revalidatePath("/le-tan/dat-ho");
  revalidatePath("/thanh-toan/gia-lap");
  revalidatePath("/");

  const nhanGiaTri =
    ketQua.dinhNghia.kieu === "boolean"
      ? ketQua.giaTri === "true"
        ? "Đang bật"
        : "Đang tắt"
      : `${ketQua.giaTri}${ketQua.dinhNghia.donVi ? ` ${ketQua.dinhNghia.donVi}` : ""}`;

  return {
    success: `Đã cập nhật "${ketQua.dinhNghia.nhan}" thành ${nhanGiaTri}.`,
  };
}

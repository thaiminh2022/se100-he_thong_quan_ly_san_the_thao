"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction, layNguoiDungHienTai } from "@/lib/auth/session";
import type { LoaiMon } from "@/lib/dat-san/types";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export async function taoGiaiDauAction(input: {
  readonly tenGiai: string;
  readonly loaiMon: LoaiMon;
  readonly ngayBatDau: string;
  readonly ngayKetThuc: string;
  readonly lePhi: number;
  readonly soLuongToiDa: number;
  readonly moTa?: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_giai_dau", {
    p_ten_giai: input.tenGiai,
    p_loai_mon: input.loaiMon,
    p_ngay_bat_dau: input.ngayBatDau,
    p_ngay_ket_thuc: input.ngayKetThuc,
    p_le_phi: input.lePhi,
    p_so_luong_toi_da: input.soLuongToiDa,
    p_mo_ta: input.moTa?.trim() || undefined,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể tạo giải đấu.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string; ma_giai?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể tạo giải đấu." };
  }

  revalidatePath("/quan-ly/giai-dau");
  revalidatePath("/giai-dau");
  return { ok: true, thongBao: `Đã tạo giải đấu ${res.ma_giai ?? ""}.` };
}

export async function ganLichSanGiaiDauAction(input: {
  readonly giaiDauId: string;
  readonly sanId: string;
  readonly batDauIso: string;
  readonly ketThucIso: string;
  readonly tenTranDau: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gan_lich_san_giai_dau", {
    p_giai_dau_id: input.giaiDauId,
    p_san_id: input.sanId,
    p_bat_dau: input.batDauIso,
    p_ket_thuc: input.ketThucIso,
    p_ten_tran_dau: input.tenTranDau,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể gán lịch sân giải đấu.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể gán lịch sân giải đấu." };
  }

  revalidatePath("/quan-ly/giai-dau");
  revalidatePath("/giai-dau");
  revalidatePath("/lich-trong");
  return { ok: true, thongBao: "Đã gán lịch thi đấu và khóa sân thành công." };
}

export async function dangKyGiaiDauAction(input: {
  readonly giaiDauId: string;
  readonly tenDoiHoacVdv: string;
  readonly soDienThoai?: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung || nguoiDung.loai !== "khach_hang") {
    return { ok: false, thongBao: "Vui lòng đăng nhập bằng tài khoản khách hàng để đăng ký." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dang_ky_tham_gia_giai_dau", {
    p_giai_dau_id: input.giaiDauId,
    p_ten_doi_hoac_vdv: input.tenDoiHoacVdv,
    p_so_dien_thoai: input.soDienThoai?.trim() || undefined,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể đăng ký giải đấu.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể đăng ký giải đấu." };
  }

  revalidatePath("/giai-dau");
  return { ok: true, thongBao: "Đã đăng ký tham gia giải đấu thành công!" };
}

export async function thuLePhiGiaiDauGiaLapAction(input: {
  readonly dangKyId: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return { ok: false, thongBao: "Vui lòng đăng nhập." };
  }

  const maGd = `GD-GIAI-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("thu_le_phi_giai_dau_gia_lap", {
    p_dang_ky_id: input.dangKyId,
    p_ma_giao_dich: maGd,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể thanh toán lệ phí giải đấu."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể thanh toán lệ phí giải đấu." };
  }

  revalidatePath("/giai-dau");
  return { ok: true, thongBao: `Đã thanh toán lệ phí thử nghiệm (${maGd}).` };
}

import "server-only";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import type {
  CauHinhGioMoCua,
  DongBangGia,
  HoSoSan,
  LoaiMonTheThao,
  LoaiNgay,
  TrangThaiSan,
} from "./validation";

export async function layDanhSachSan(): Promise<
  { data: HoSoSan[]; error: null } | { data: null; error: string }
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("san")
    .select(
      "id, ma_san, ten_san, loai_mon, suc_chua, vi_tri, anh_url, trang_thai, dem_ve_sinh_phut, ghi_chu",
    )
    .order("ma_san", { ascending: true });

  if (error) {
    return { data: null, error: chuanHoaLoiCSDL(error, "Không thể tải danh sách sân.") };
  }

  return {
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      maSan: row.ma_san as string,
      tenSan: row.ten_san as string,
      loaiMon: row.loai_mon as LoaiMonTheThao,
      sucChua: Number(row.suc_chua),
      viTri: row.vi_tri as string,
      anhUrl: (row.anh_url as string | null) ?? null,
      trangThai: row.trang_thai as TrangThaiSan,
      demVeSinhPhut: Number(row.dem_ve_sinh_phut),
      ghiChu: (row.ghi_chu as string | null) ?? null,
    })),
    error: null,
  };
}

export async function layDanhSachBangGia(): Promise<
  { data: DongBangGia[]; error: null } | { data: null; error: string }
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bang_gia")
    .select(
      "id, ma_bang_gia, loai_mon, loai_ngay, tu_phut, den_phut, don_gia_gio, hieu_luc_tu, het_han_tu",
    )
    .order("loai_mon", { ascending: true })
    .order("loai_ngay", { ascending: true })
    .order("tu_phut", { ascending: true });

  if (error) {
    return { data: null, error: chuanHoaLoiCSDL(error, "Không thể tải bảng giá.") };
  }

  return {
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      maBangGia: row.ma_bang_gia as string,
      loaiMon: row.loai_mon as LoaiMonTheThao,
      loaiNgay: row.loai_ngay as LoaiNgay,
      tuPhut: Number(row.tu_phut),
      denPhut: Number(row.den_phut),
      donGiaGio: Number(row.don_gia_gio),
      hieuLucTu: row.hieu_luc_tu as string,
      hetHanTu: (row.het_han_tu as string | null) ?? null,
    })),
    error: null,
  };
}

export async function layDanhSachGioMoCua(): Promise<
  { data: CauHinhGioMoCua[]; error: null } | { data: null; error: string }
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gio_mo_cua")
    .select(
      "id, thu_trong_tuan, mua, hieu_luc_tu, het_han_tu, gio_mo_phut, gio_dong_phut, dang_mo_cua",
    )
    .order("thu_trong_tuan", { ascending: true })
    .order("hieu_luc_tu", { ascending: true });

  if (error) {
    return { data: null, error: chuanHoaLoiCSDL(error, "Không thể tải cấu hình giờ mở cửa.") };
  }

  return {
    data: (data ?? []).map((row) => ({
      id: row.id as string,
      thuTrongTuan: Number(row.thu_trong_tuan),
      mua: row.mua as string,
      hieuLucTu: row.hieu_luc_tu as string,
      hetHanTu: (row.het_han_tu as string | null) ?? null,
      gioMoPhut: Number(row.gio_mo_phut),
      gioDongPhut: Number(row.gio_dong_phut),
      dangMoCua: Boolean(row.dang_mo_cua),
    })),
    error: null,
  };
}

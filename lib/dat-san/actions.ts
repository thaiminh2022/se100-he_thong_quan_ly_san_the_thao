"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction, layNguoiDungHienTai } from "@/lib/auth/session";
import { yeuCauCaDangMoChoLeTan } from "@/lib/ca-lam/guards";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import {
  type GoiYDatSan,
  type KetQuaDatSan,
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
} from "./types";

export interface DauVaoDatSanOnline {
  readonly sanId: string;
  readonly batDauIso: string;
  readonly ketThucIso: string;
  readonly xacNhanDieuKhoan: boolean;
  readonly ghiChu?: string;
}

export interface DauVaoDatSanTaiQuay {
  readonly sanId: string;
  readonly batDauIso: string;
  readonly ketThucIso: string;
  readonly xacNhanDieuKhoan: boolean;
  readonly loaiKhach: "tai_khoan" | "vang_lai";
  readonly khachHangId?: string;
  readonly khachVangLaiHoTen?: string;
  readonly khachVangLaiSoDienThoai?: string;
  readonly ghiChu?: string;
}

function laObjectThuan(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function docChuoi(obj: Record<string, unknown>, key: string, fallback = ""): string {
  const val = obj[key];
  return typeof val === "string" ? val : fallback;
}

function docSo(obj: Record<string, unknown>, key: string, fallback = 0): number {
  const val = obj[key];
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function phanTichGoiY(raw: unknown): GoiYDatSan[] {
  if (!Array.isArray(raw)) return [];
  const ketQua: GoiYDatSan[] = [];
  for (const item of raw) {
    if (!laObjectThuan(item)) continue;
    const loaiRaw = item["loai"];
    const loai = loaiRaw === "san_khac" || loaiRaw === "gio_khac" ? loaiRaw : null;
    if (!loai) continue;
    const sanId = docChuoi(item, "san_id");
    const maSan = docChuoi(item, "ma_san");
    const tenSan = docChuoi(item, "ten_san");
    const batDau = docChuoi(item, "bat_dau");
    const ketThuc = docChuoi(item, "ket_thuc");
    if (!sanId || !batDau || !ketThuc) continue;
    ketQua.push({ loai, sanId, maSan, tenSan, batDau, ketThuc });
  }
  return ketQua;
}

function phanTichKetQuaRpc(data: unknown): KetQuaDatSan {
  if (!laObjectThuan(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hệ thống đặt sân không đúng định dạng.",
    };
  }

  if (data["ok"] === true) {
    return {
      ok: true,
      luotDatId: docChuoi(data, "luot_dat_id"),
      maDat: docChuoi(data, "ma_dat"),
      trangThai: docChuoi(data, "trang_thai", "cho_coc") as TrangThaiLuotDat,
      trangThaiThanhToan: docChuoi(data, "trang_thai_thanh_toan", "chua_thu") as TrangThaiThanhToan,
      tienSan: docSo(data, "tien_san"),
      tienCocYeuCau: docSo(data, "tien_coc_yeu_cau"),
      tongDuKien: docSo(data, "tong_du_kien"),
      hetHanGiuCho: typeof data["het_han_giu_cho"] === "string" ? data["het_han_giu_cho"] : null,
      phienBanDieuKhoan: docChuoi(data, "phien_ban_dieu_khoan", "v1.0-2026-12-01"),
    };
  }

  const goiY = phanTichGoiY(data["goi_y"]);
  return {
    ok: false,
    maLoi: docChuoi(data, "ma_loi", "LOI_DAT_SAN"),
    thongBao: docChuoi(data, "thong_bao", "Không thể tạo lượt đặt sân."),
    ...(goiY.length > 0 ? { goiY } : {}),
  };
}

export async function datSanOnlineAction(input: DauVaoDatSanOnline): Promise<KetQuaDatSan> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return {
      ok: false,
      maLoi: "CHUA_DANG_NHAP",
      thongBao: "Vui lòng đăng nhập tài khoản khách hàng trước khi đặt sân.",
    };
  }

  if (nguoiDung.loai !== "khach_hang") {
    return {
      ok: false,
      maLoi: "TAI_KHOAN_NHAN_VIEN",
      thongBao:
        "Tài khoản nhân viên không tự đặt trực tuyến tại đây. Lễ tân/Chủ trung tâm vui lòng dùng trang Đặt sân tại quầy.",
    };
  }

  if (!input.xacNhanDieuKhoan) {
    return {
      ok: false,
      maLoi: "CHUA_XAC_NHAN_DIEU_KHOAN",
      thongBao: "Vui lòng xác nhận đồng ý điều khoản và chính sách hủy trước khi đặt sân.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dat_san", {
    p_san_id: input.sanId,
    p_bat_dau: input.batDauIso,
    p_ket_thuc: input.ketThucIso,
    p_khach_hang_id: null,
    p_khach_vang_lai: null,
    p_kenh_dat: "online",
    p_xac_nhan_dieu_khoan: input.xacNhanDieuKhoan,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể đặt sân lúc này. Vui lòng thử lại."),
    };
  }

  const ketQua = phanTichKetQuaRpc(data);
  if (ketQua.ok) {
    revalidatePath("/lich-trong");
    revalidatePath("/san");
  }
  return ketQua;
}

export async function datSanTaiQuayAction(input: DauVaoDatSanTaiQuay): Promise<KetQuaDatSan> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return {
      ok: false,
      maLoi: "KHONG_CO_QUYEN",
      thongBao: auth.thongBao,
    };
  }

  const kiemTraCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!kiemTraCa.ok) {
    return { ok: false, maLoi: "CHUA_MO_CA", thongBao: kiemTraCa.thongBao };
  }

  if (!input.xacNhanDieuKhoan) {
    return {
      ok: false,
      maLoi: "CHUA_XAC_NHAN_DIEU_KHOAN",
      thongBao: "Vui lòng xác nhận đã thông báo giá, cọc và chính sách hủy cho khách.",
    };
  }

  let pKhachHangId: string | null = null;
  let pKhachVangLai: { ho_ten: string; so_dien_thoai: string | null } | null = null;

  if (input.loaiKhach === "tai_khoan") {
    const id = input.khachHangId?.trim() ?? "";
    if (!id) {
      return {
        ok: false,
        maLoi: "KHONG_HOP_LE",
        thongBao: "Vui lòng chọn khách hàng có tài khoản.",
      };
    }
    pKhachHangId = id;
  } else {
    const hoTen = input.khachVangLaiHoTen?.trim() ?? "";
    if (!hoTen) {
      return {
        ok: false,
        maLoi: "KHONG_HOP_LE",
        thongBao: "Vui lòng nhập họ tên khách vãng lai.",
      };
    }
    const sdt = input.khachVangLaiSoDienThoai?.trim() || null;
    pKhachVangLai = {
      ho_ten: hoTen,
      so_dien_thoai: sdt,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dat_san", {
    p_san_id: input.sanId,
    p_bat_dau: input.batDauIso,
    p_ket_thuc: input.ketThucIso,
    p_khach_hang_id: pKhachHangId,
    p_khach_vang_lai: pKhachVangLai,
    p_kenh_dat: "tai_quay",
    p_xac_nhan_dieu_khoan: input.xacNhanDieuKhoan,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể đặt sân tại quầy lúc này. Vui lòng thử lại."),
    };
  }

  const ketQua = phanTichKetQuaRpc(data);
  if (ketQua.ok) {
    revalidatePath("/lich-trong");
    revalidatePath("/le-tan/dat-ho");
    revalidatePath("/san");
  }
  return ketQua;
}

export interface KhungGioDatInput {
  readonly sanId: string;
  readonly batDauIso: string;
  readonly ketThucIso: string;
}

export type KetQuaDatNhieuKhungGio =
  | {
      readonly ok: true;
      readonly maNhomDat: string | null;
      readonly maDatDauTien: string;
      readonly tongTienSan: number;
      readonly tongTienCoc: number;
      readonly soLuotDat: number;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
      readonly goiY?: readonly GoiYDatSan[];
    };

function phanTichKetQuaDatNhieu(data: unknown): KetQuaDatNhieuKhungGio {
  if (!laObjectThuan(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hệ thống đặt sân không đúng định dạng.",
    };
  }
  if (data["ok"] === true) {
    const ds = Array.isArray(data["cac_luot_dat"]) ? data["cac_luot_dat"] : [];
    const dauTien = laObjectThuan(ds[0]) ? docChuoi(ds[0], "ma_dat") : "";
    if (!dauTien) {
      return {
        ok: false,
        maLoi: "PHAN_HOI_KHONG_HOP_LE",
        thongBao: "Không đọc được mã đặt sân đầu tiên của nhóm.",
      };
    }
    return {
      ok: true,
      maNhomDat: typeof data["ma_nhom_dat"] === "string" ? data["ma_nhom_dat"] : null,
      maDatDauTien: dauTien,
      tongTienSan: docSo(data, "tong_tien_san"),
      tongTienCoc: docSo(data, "tong_tien_coc"),
      soLuotDat: ds.length,
    };
  }
  const goiY = phanTichGoiY(data["goi_y"]);
  return {
    ok: false,
    maLoi: docChuoi(data, "ma_loi", "LOI_DAT_SAN"),
    thongBao: docChuoi(data, "thong_bao", "Không thể đặt nhiều khung giờ lúc này."),
    ...(goiY.length > 0 ? { goiY } : {}),
  };
}

export async function datNhieuKhungGioOnlineAction(input: {
  readonly cacKhungGio: readonly KhungGioDatInput[];
  readonly xacNhanDieuKhoan: boolean;
  readonly ghiChu?: string;
}): Promise<KetQuaDatNhieuKhungGio> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return {
      ok: false,
      maLoi: "CHUA_DANG_NHAP",
      thongBao: "Vui lòng đăng nhập tài khoản khách hàng trước khi đặt sân.",
    };
  }
  if (nguoiDung.loai !== "khach_hang") {
    return {
      ok: false,
      maLoi: "TAI_KHOAN_NHAN_VIEN",
      thongBao:
        "Tài khoản nhân viên không tự đặt trực tuyến tại đây. Lễ tân/Chủ trung tâm vui lòng dùng trang Đặt sân tại quầy.",
    };
  }
  if (!input.xacNhanDieuKhoan) {
    return {
      ok: false,
      maLoi: "CHUA_XAC_NHAN_DIEU_KHOAN",
      thongBao: "Vui lòng xác nhận điều khoản sử dụng và chính sách hủy trước khi đặt sân.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dat_nhieu_khung_gio", {
    p_cac_khung_gio: input.cacKhungGio.map((k) => ({
      san_id: k.sanId,
      bat_dau: k.batDauIso,
      ket_thuc: k.ketThucIso,
    })),
    p_kenh_dat: "online",
    p_xac_nhan_dieu_khoan: input.xacNhanDieuKhoan,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể đặt nhiều khung giờ lúc này. Vui lòng thử lại."),
    };
  }

  const ketQua = phanTichKetQuaDatNhieu(data);
  if (ketQua.ok) {
    revalidatePath("/lich-trong");
    revalidatePath("/san");
    revalidatePath("/lich-su-dat-san");
  }
  return ketQua;
}

export async function datNhieuKhungGioTaiQuayAction(input: {
  readonly cacKhungGio: readonly KhungGioDatInput[];
  readonly xacNhanDieuKhoan: boolean;
  readonly loaiKhach: "tai_khoan" | "vang_lai";
  readonly khachHangId?: string;
  readonly khachVangLaiHoTen?: string;
  readonly khachVangLaiSoDienThoai?: string;
  readonly ghiChu?: string;
}): Promise<KetQuaDatNhieuKhungGio> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const kiemTraCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!kiemTraCa.ok) {
    return { ok: false, maLoi: "CHUA_MO_CA", thongBao: kiemTraCa.thongBao };
  }

  if (!input.xacNhanDieuKhoan) {
    return {
      ok: false,
      maLoi: "CHUA_XAC_NHAN_DIEU_KHOAN",
      thongBao: "Vui lòng xác nhận đã thông báo giá, cọc và chính sách hủy cho khách.",
    };
  }

  let pKhachHangId: string | null = null;
  let pKhachVangLai: { ho_ten: string; so_dien_thoai: string | null } | null = null;

  if (input.loaiKhach === "tai_khoan") {
    const id = input.khachHangId?.trim() ?? "";
    if (!id) {
      return {
        ok: false,
        maLoi: "KHONG_HOP_LE",
        thongBao: "Vui lòng chọn khách hàng có tài khoản.",
      };
    }
    pKhachHangId = id;
  } else {
    const hoTen = input.khachVangLaiHoTen?.trim() ?? "";
    if (!hoTen) {
      return {
        ok: false,
        maLoi: "KHONG_HOP_LE",
        thongBao: "Vui lòng nhập họ tên khách vãng lai.",
      };
    }
    pKhachVangLai = {
      ho_ten: hoTen,
      so_dien_thoai: input.khachVangLaiSoDienThoai?.trim() || null,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dat_nhieu_khung_gio", {
    p_cac_khung_gio: input.cacKhungGio.map((k) => ({
      san_id: k.sanId,
      bat_dau: k.batDauIso,
      ket_thuc: k.ketThucIso,
    })),
    p_khach_hang_id: pKhachHangId,
    p_khach_vang_lai: pKhachVangLai,
    p_kenh_dat: "tai_quay",
    p_xac_nhan_dieu_khoan: input.xacNhanDieuKhoan,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể đặt nhiều khung giờ tại quầy lúc này."),
    };
  }

  const ketQua = phanTichKetQuaDatNhieu(data);
  if (ketQua.ok) {
    revalidatePath("/lich-trong");
    revalidatePath("/le-tan/dat-ho");
    revalidatePath("/san");
  }
  return ketQua;
}

export type KetQuaDatSanKhachVangLai =
  | {
      readonly ok: true;
      readonly maDat: string;
      readonly accessToken: string;
      readonly maNhomDat: string | null;
      readonly tongTienSan: number;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

export async function datSanKhachVangLaiOnlineAction(input: {
  readonly cacKhungGio: readonly KhungGioDatInput[];
  readonly hoTen: string;
  readonly soDienThoai: string;
  readonly xacNhanDieuKhoan: boolean;
  readonly ghiChu?: string;
}): Promise<KetQuaDatSanKhachVangLai> {
  const hoTen = input.hoTen.trim();
  const soDienThoai = input.soDienThoai.trim();

  if (hoTen.length < 2) {
    return {
      ok: false,
      maLoi: "KHONG_HOP_LE",
      thongBao: "Vui lòng nhập họ và tên hợp lệ (ít nhất 2 ký tự).",
    };
  }
  if (!/^[0-9+\s()-]{8,15}$/.test(soDienThoai)) {
    return {
      ok: false,
      maLoi: "KHONG_HOP_LE",
      thongBao: "Vui lòng nhập số điện thoại hợp lệ (8–15 ký tự số).",
    };
  }
  if (!input.xacNhanDieuKhoan) {
    return {
      ok: false,
      maLoi: "CHUA_XAC_NHAN_DIEU_KHOAN",
      thongBao: "Vui lòng xác nhận điều khoản sử dụng và chính sách hủy trước khi đặt sân.",
    };
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("dat_san_khach_vang_lai_online", {
    p_cac_khung_gio: input.cacKhungGio.map((k) => ({
      san_id: k.sanId,
      bat_dau: k.batDauIso,
      ket_thuc: k.ketThucIso,
    })),
    p_ho_ten: hoTen,
    p_so_dien_thoai: soDienThoai,
    p_xac_nhan_dieu_khoan: input.xacNhanDieuKhoan,
    p_ghi_chu: input.ghiChu?.trim() || undefined,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể tạo lượt đặt sân lúc này. Vui lòng thử lại."),
    };
  }

  if (!laObjectThuan(data) || data["ok"] !== true) {
    const obj = laObjectThuan(data) ? data : {};
    return {
      ok: false,
      maLoi: docChuoi(obj, "ma_loi", "LOI_DAT_SAN"),
      thongBao: docChuoi(obj, "thong_bao", "Không thể đặt sân trực tuyến lúc này."),
    };
  }

  const maDat = docChuoi(data, "ma_dat");
  const accessToken = docChuoi(data, "access_token");
  if (!maDat || !accessToken) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Thiếu mã đặt hoặc mã tra cứu từ hệ thống.",
    };
  }

  revalidatePath("/lich-trong");
  revalidatePath("/san");
  return {
    ok: true,
    maDat,
    accessToken,
    maNhomDat: typeof data["ma_nhom_dat"] === "string" ? data["ma_nhom_dat"] : null,
    tongTienSan: docSo(data, "tong_tien_san"),
  };
}

export type KetQuaThaoTacLuotDat =
  | {
      readonly ok: true;
      readonly duLieu: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

function phanTichKetQuaChung(data: unknown, fallbackError: string): KetQuaThaoTacLuotDat {
  if (!laObjectThuan(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hệ thống không đúng định dạng.",
    };
  }
  if (data["ok"] === true) {
    return { ok: true, duLieu: data };
  }
  return {
    ok: false,
    maLoi: docChuoi(data, "ma_loi", "LOI_THAO_TAC"),
    thongBao: docChuoi(data, "thong_bao", fallbackError),
  };
}

export async function doiLichDatSanAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly sanMoiId: string;
  readonly batDauMoiIso: string;
  readonly ketThucMoiIso: string;
  readonly ghiChu?: string;
}): Promise<KetQuaThaoTacLuotDat> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return {
      ok: false,
      maLoi: "CHUA_DANG_NHAP",
      thongBao: "Vui lòng đăng nhập trước khi dời lịch.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("doi_lich_dat_san", {
    p_luot_dat_id: input.luotDatId,
    p_san_moi_id: input.sanMoiId,
    p_bat_dau_moi: input.batDauMoiIso,
    p_ket_thuc_moi: input.ketThucMoiIso,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể dời lịch lượt đặt lúc này. Vui lòng thử lại."),
    };
  }

  const kq = phanTichKetQuaChung(data, "Không thể dời lịch lượt đặt.");
  if (kq.ok) {
    revalidatePath(`/dat-san/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/lich-trong");
    revalidatePath("/le-tan/hom-nay");
    revalidatePath("/lich-su-dat-san");
  }
  return kq;
}

export async function giaHanLuotDatAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly ketThucMoiIso: string;
  readonly ghiChu?: string;
}): Promise<KetQuaThaoTacLuotDat> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return {
      ok: false,
      maLoi: "CHUA_DANG_NHAP",
      thongBao: "Vui lòng đăng nhập trước khi gia hạn.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gia_han_luot_dat", {
    p_luot_dat_id: input.luotDatId,
    p_ket_thuc_moi: input.ketThucMoiIso,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể gia hạn lượt đặt lúc này. Vui lòng thử lại."),
    };
  }

  const kq = phanTichKetQuaChung(data, "Không thể gia hạn lượt đặt.");
  if (kq.ok) {
    revalidatePath(`/dat-san/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/lich-trong");
    revalidatePath("/le-tan/hom-nay");
    revalidatePath("/lich-su-dat-san");
  }
  return kq;
}

export async function huyLuotDatAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly lyDo?: string;
}): Promise<KetQuaThaoTacLuotDat> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return {
      ok: false,
      maLoi: "CHUA_DANG_NHAP",
      thongBao: "Vui lòng đăng nhập trước khi hủy lượt đặt.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("huy_luot_dat", {
    p_luot_dat_id: input.luotDatId,
    p_ly_do: input.lyDo?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể hủy lượt đặt lúc này. Vui lòng thử lại."),
    };
  }

  const kq = phanTichKetQuaChung(data, "Không thể hủy lượt đặt.");
  if (kq.ok) {
    revalidatePath(`/dat-san/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/lich-trong");
    revalidatePath("/le-tan/hom-nay");
    revalidatePath("/lich-su-dat-san");
    revalidatePath("/quan-ly/hoan-tien");
  }
  return kq;
}

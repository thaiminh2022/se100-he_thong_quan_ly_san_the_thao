"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction, type VaiTroNhanVien } from "@/lib/auth/session";
import { yeuCauCaDangMoChoLeTan } from "@/lib/ca-lam/guards";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

async function kiemTraQuyenVaCa(
  cacVaiTro: readonly VaiTroNhanVien[],
): Promise<KetQuaHoaDon | null> {
  const auth = await kiemTraVaiTroAction(cacVaiTro);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }
  const ca = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!ca.ok) {
    return { ok: false, maLoi: "CHUA_MO_CA", thongBao: ca.thongBao };
  }
  return null;
}

export type KetQuaHoaDon =
  | {
      readonly ok: true;
      readonly duLieu: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

function phanTichRpc(data: unknown, fallbackError: string): KetQuaHoaDon {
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
    maLoi: typeof obj["ma_loi"] === "string" ? obj["ma_loi"] : "LOI_HOA_DON",
    thongBao: typeof obj["thong_bao"] === "string" ? obj["thong_bao"] : fallbackError,
  };
}

export async function thuTienTaiQuayAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly soTien: number;
  readonly phuongThuc: "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap";
  readonly maThamChieu?: string;
  readonly tienKhachDua?: number;
  readonly idempotencyKey?: string;
  readonly ghiChu?: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("thu_tien_tai_quay", {
    p_luot_dat_id: input.luotDatId,
    p_so_tien: input.soTien,
    p_phuong_thuc: input.phuongThuc,
    p_ma_tham_chieu: input.maThamChieu?.trim() || null,
    p_tien_khach_dua: input.tienKhachDua ?? null,
    p_idempotency_key: input.idempotencyKey?.trim() || null,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể thu tiền tại quầy.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
    revalidatePath(`/dat-san/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/le-tan/hom-nay");
    revalidatePath("/le-tan/ca-lam");
  }
  return kq;
}

export async function apDungGiamGiaAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly tenMuc: string;
  readonly soTien: number;
  readonly maGiamGia?: string;
  readonly ghiChu?: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ap_dung_giam_gia_hoa_don", {
    p_luot_dat_id: input.luotDatId,
    p_ten_muc: input.tenMuc,
    p_so_tien: input.soTien,
    p_ma_giam_gia: input.maGiamGia?.trim() || null,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể áp dụng giảm giá.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
  }
  return kq;
}

export async function banHangGanLuotDatAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly hangHoaId: string;
  readonly soLuong: number;
  readonly ghiChu?: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan", "quan_ly_vat_tu"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ban_hang_gan_luot_dat", {
    p_luot_dat_id: input.luotDatId,
    p_hang_hoa_id: input.hangHoaId,
    p_so_luong: input.soLuong,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể bán hàng gắn hóa đơn.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/vat-tu");
  }
  return kq;
}

export async function choThueDungCuAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly hangHoaId: string;
  readonly soLuong: number;
  readonly tienCocDungCu?: number;
  readonly ghiChu?: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan", "quan_ly_vat_tu"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cho_thue_dung_cu", {
    p_luot_dat_id: input.luotDatId,
    p_hang_hoa_id: input.hangHoaId,
    p_so_luong: input.soLuong,
    p_tien_coc_dung_cu: input.tienCocDungCu ?? null,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể cho thuê dụng cụ.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/vat-tu");
  }
  return kq;
}

/** Chỉ nhận trả nguyên vẹn; hư/mất đi qua E5 (`xuLyHuHongDungCuAction`). */
export async function nhanTraDungCuAction(input: {
  readonly phieuThueId: string;
  readonly maDat: string;
  readonly hoanCoc: boolean;
  readonly ghiChu?: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan", "quan_ly_vat_tu"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("nhan_tra_dung_cu", {
    p_phieu_thue_id: input.phieuThueId,
    p_tinh_trang_tra: "da_tra",
    p_hoan_coc: input.hoanCoc,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể nhận trả dụng cụ.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/vat-tu");
  }
  return kq;
}

export async function dongBoGiaoDichAction(input: {
  readonly maGiaoDich: string;
  readonly maDat: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dong_bo_giao_dich_treo", {
    p_ma_giao_dich: input.maGiaoDich.trim(),
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể đồng bộ giao dịch treo.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
    revalidatePath(`/dat-san/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/le-tan/hom-nay");
  }
  return kq;
}

export async function apDungVoucherAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly maVoucher: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ap_dung_voucher_hoa_don", {
    p_luot_dat_id: input.luotDatId,
    p_ma_voucher: input.maVoucher.trim(),
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể áp dụng voucher.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
  }
  return kq;
}

export async function tichDiemLuotDatAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
}): Promise<KetQuaHoaDon> {
  const loiQuyen = await kiemTraQuyenVaCa(["chu_trung_tam", "le_tan"]);
  if (loiQuyen) return loiQuyen;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tich_diem_tu_luot_dat", {
    p_luot_dat_id: input.luotDatId,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(
        error,
        "Không thể xử lý yêu cầu hóa đơn lúc này. Vui lòng thử lại.",
      ),
    };
  }

  const kq = phanTichRpc(data, "Không thể tích điểm hội viên.");
  if (kq.ok) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
    revalidatePath("/tai-khoan");
  }
  return kq;
}

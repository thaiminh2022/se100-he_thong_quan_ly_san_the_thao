"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { yeuCauCaDangMoChoLeTan } from "@/lib/ca-lam/guards";
import { chuanHoaDanhSachAnh } from "@/lib/storage/anh-dinh-kem";
import { createAdminClient } from "@/lib/supabase/admin";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export type KetQuaVatTu =
  | {
      readonly ok: true;
      readonly maPhieu: string;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

export async function lapPhieuKhoAction(input: {
  readonly loaiPhieu: "nhap" | "xuat" | "bao_hong";
  readonly hangHoaId: string;
  readonly soLuong: number;
  readonly donGia: number;
  readonly ghiChu?: string;
}): Promise<KetQuaVatTu> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "quan_ly_vat_tu"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("lap_phieu_kho", {
    p_loai_phieu: input.loaiPhieu,
    p_cac_dong: [
      {
        hang_hoa_id: input.hangHoaId,
        so_luong: input.soLuong,
        don_gia: input.donGia,
      },
    ],
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể lập phiếu kho."),
    };
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hệ thống không đúng định dạng.",
    };
  }

  const obj = data as Record<string, unknown>;
  if (obj["ok"] !== true) {
    return {
      ok: false,
      maLoi: typeof obj["ma_loi"] === "string" ? obj["ma_loi"] : "LOI_PHIEU_KHO",
      thongBao:
        typeof obj["thong_bao"] === "string" ? obj["thong_bao"] : "Không thể lập phiếu kho.",
    };
  }

  revalidatePath("/vat-tu");
  return {
    ok: true,
    maPhieu: typeof obj["ma_phieu"] === "string" ? obj["ma_phieu"] : "",
  };
}

export async function taoYeuCauBoSungKhoAction(input: {
  readonly hangHoaId: string;
  readonly soLuongDeXuat: number;
  readonly ghiChu?: string;
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "quan_ly_vat_tu"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_yeu_cau_bo_sung_kho", {
    p_hang_hoa_id: input.hangHoaId,
    p_so_luong_de_xuat: input.soLuongDeXuat,
    p_ghi_chu: input.ghiChu?.trim() || undefined,
  });

  if (error) {
    return { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể lập yêu cầu bổ sung kho.") };
  }

  const res = data as { ok?: boolean; thong_bao?: string; ma_yeu_cau?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể lập yêu cầu bổ sung kho." };
  }

  revalidatePath("/vat-tu");
  return { ok: true, thongBao: `Đã lập yêu cầu bổ sung ${res.ma_yeu_cau ?? ""}.` };
}

export async function capNhatYeuCauBoSungAction(input: {
  readonly yeuCauId: string;
  readonly trangThai: "da_duyet" | "da_nhap_kho" | "tu_choi";
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "quan_ly_vat_tu"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cap_nhat_yeu_cau_bo_sung_kho", {
    p_yeu_cau_id: input.yeuCauId,
    p_trang_thai: input.trangThai,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể cập nhật yêu cầu bổ sung."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể cập nhật yêu cầu bổ sung." };
  }

  revalidatePath("/vat-tu");
  return { ok: true, thongBao: "Đã cập nhật trạng thái yêu cầu bổ sung." };
}

export async function xuLyHuHongDungCuAction(input: {
  readonly phieuThueId: string;
  readonly tinhTrang: "hu_hong" | "mat";
  readonly mucDoHuHong: "nhe" | "nang" | "mat";
  readonly mucDenXacNhan: number;
  readonly xacNhanDenBu: boolean;
  readonly lyDo: string;
  readonly bangChung?: string;
  readonly anhDinhKem?: readonly string[];
}): Promise<{ ok: boolean; thongBao: string }> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan", "quan_ly_vat_tu"]);
  if (!auth.ok) {
    return { ok: false, thongBao: auth.thongBao };
  }

  const kiemTraCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!kiemTraCa.ok) {
    return { ok: false, thongBao: kiemTraCa.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("xu_ly_hu_hong_dung_cu", {
    p_phieu_thue_id: input.phieuThueId,
    p_tinh_trang: input.tinhTrang,
    p_muc_do_hu_hong: input.mucDoHuHong,
    p_muc_den_xac_nhan: input.mucDenXacNhan,
    p_xac_nhan_den_bu: input.xacNhanDenBu,
    p_ly_do: input.lyDo,
    p_bang_chung: input.bangChung?.trim() || undefined,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể xử lý dụng cụ hư hỏng/mất."),
    };
  }

  const res = data as {
    ok?: boolean;
    thong_bao?: string;
    ma_phieu_bao_hong?: string;
    muc_den_xac_nhan?: number;
  } | null;

  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể xử lý dụng cụ hư hỏng/mất." };
  }

  const anhHopLe = chuanHoaDanhSachAnh(input.anhDinhKem);
  if (anhHopLe.length > 0 && res.ma_phieu_bao_hong) {
    const admin = createAdminClient();
    await admin
      .from("phieu_bao_hong_tai_san")
      .update({ anh_dinh_kem: anhHopLe })
      .eq("ma_phieu", res.ma_phieu_bao_hong);
  }

  revalidatePath("/vat-tu");
  revalidatePath("/le-tan/hom-nay");
  return {
    ok: true,
    thongBao: `Đã lập phiếu báo hỏng ${res.ma_phieu_bao_hong ?? ""} và cộng ${res.muc_den_xac_nhan?.toLocaleString("vi-VN") ?? 0} đ vào hóa đơn.`,
  };
}

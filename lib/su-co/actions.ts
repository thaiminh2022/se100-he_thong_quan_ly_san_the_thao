"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction, layNguoiDungHienTai } from "@/lib/auth/session";
import { guiEmailThongBaoDongSan } from "@/lib/email/mailer";
import { chuanHoaDanhSachAnh } from "@/lib/storage/anh-dinh-kem";
import { createAdminClient } from "@/lib/supabase/admin";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export type KetQuaSuCo =
  | {
      readonly ok: true;
      readonly duLieu: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

function phanTichRpc(data: unknown, fallbackError: string): KetQuaSuCo {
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
    maLoi: typeof obj["ma_loi"] === "string" ? obj["ma_loi"] : "LOI_SU_CO",
    thongBao: typeof obj["thong_bao"] === "string" ? obj["thong_bao"] : fallbackError,
  };
}

export async function taoTicketSuCoAction(input: {
  readonly sanId: string;
  readonly viTriChiTiet: string;
  readonly mucDo: "thap" | "trung_binh" | "nghiem_trong";
  readonly moTa: string;
  readonly chanDatSan: boolean;
  readonly anhDinhKem?: readonly string[];
}): Promise<KetQuaSuCo> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return {
      ok: false,
      maLoi: "CHUA_DANG_NHAP",
      thongBao: "Vui lòng đăng nhập trước khi báo sự cố.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_ticket_su_co", {
    p_san_id: input.sanId,
    p_vi_tri_chi_tiet: input.viTriChiTiet,
    p_muc_do: input.mucDo,
    p_mo_ta: input.moTa,
    p_chan_dat_san: input.chanDatSan,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể tạo ticket sự cố."),
    };
  }

  const kq = phanTichRpc(data, "Không thể tạo ticket sự cố.");
  if (kq.ok) {
    const anhHopLe = chuanHoaDanhSachAnh(input.anhDinhKem);
    const suCoId = typeof kq.duLieu["su_co_id"] === "string" ? kq.duLieu["su_co_id"] : null;
    if (anhHopLe.length > 0 && suCoId) {
      const admin = createAdminClient();
      await admin.from("su_co").update({ anh_dinh_kem: anhHopLe }).eq("id", suCoId);
    }
    revalidatePath("/su-co");
    revalidatePath("/lich-trong");
    revalidatePath("/quan-ly/san");
  }
  return kq;
}

export async function capNhatTicketSuCoAction(input: {
  readonly suCoId: string;
  readonly trangThai: "moi" | "dang_xu_ly" | "da_khac_phuc";
  readonly ketQuaXuLy?: string;
  readonly chiPhi?: number;
}): Promise<KetQuaSuCo> {
  const auth = await kiemTraVaiTroAction([
    "chu_trung_tam",
    "le_tan",
    "ke_toan",
    "quan_ly_vat_tu",
    "nhan_vien_ve_sinh",
  ]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cap_nhat_ticket_su_co", {
    p_su_co_id: input.suCoId,
    p_trang_thai: input.trangThai,
    p_ket_qua_xu_ly: input.ketQuaXuLy?.trim() || null,
    p_chi_phi: input.chiPhi ?? 0,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể cập nhật ticket sự cố."),
    };
  }

  const kq = phanTichRpc(data, "Không thể cập nhật ticket sự cố.");
  if (kq.ok) {
    revalidatePath("/su-co");
    revalidatePath("/lich-trong");
    revalidatePath("/quan-ly/san");
  }
  return kq;
}

export async function xacNhanTicketSuCoAction(input: {
  readonly suCoId: string;
  readonly mucDo?: "thap" | "trung_binh" | "nghiem_trong";
  readonly chanDatSan?: boolean;
}): Promise<KetQuaSuCo> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const chanDatSan = input.chanDatSan ?? true;
  const supabase = await createClient();

  const { data, error } = chanDatSan
    ? await supabase.rpc("xac_nhan_ticket_su_co", { p_su_co_id: input.suCoId })
    : await supabase.rpc("cap_nhat_ticket_su_co", {
        p_su_co_id: input.suCoId,
        p_trang_thai: "dang_xu_ly",
        p_ket_qua_xu_ly: null,
        p_chi_phi: 0,
      });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể xác nhận ticket sự cố."),
    };
  }

  const kq = phanTichRpc(data, "Không thể xác nhận ticket sự cố.");
  if (kq.ok) {
    if (input.mucDo) {
      const admin = createAdminClient();
      await admin
        .from("su_co")
        .update({ muc_do: input.mucDo, updated_at: new Date().toISOString() })
        .eq("id", input.suCoId);
    }
    revalidatePath("/su-co");
    revalidatePath("/lich-trong");
    revalidatePath("/quan-ly/san");
  }
  return kq;
}

export async function xuLyLuotBiAnhHuongAction(input: {
  readonly sanId: string;
  readonly suCoId?: string;
  readonly luotDatId: string;
  readonly maDat: string;
  readonly phuongAn: "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem";
  readonly sanMoiId?: string;
  readonly batDauMoiIso?: string;
  readonly ketThucMoiIso?: string;
  readonly diemBu?: number;
  readonly ghiChu?: string;
  readonly khachEmail?: string | null;
}): Promise<KetQuaSuCo> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("xu_ly_luot_bi_anh_huong", {
    p_san_id: input.sanId,
    p_su_co_id: input.suCoId ?? null,
    p_luot_dat_id: input.luotDatId,
    p_phuong_an: input.phuongAn,
    p_san_moi_id: input.sanMoiId ?? null,
    p_bat_dau_moi: input.batDauMoiIso ?? null,
    p_ket_thuc_moi: input.ketThucMoiIso ?? null,
    p_diem_bu: input.diemBu ?? 0,
    p_ghi_chu: input.ghiChu?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể xử lý lượt đặt bị ảnh hưởng."),
    };
  }

  const kq = phanTichRpc(data, "Không thể xử lý lượt đặt bị ảnh hưởng.");
  if (kq.ok) {
    if (input.khachEmail) {
      try {
        await guiEmailThongBaoDongSan({
          luotDatId: input.luotDatId,
          suCoId: input.suCoId,
          maDat: input.maDat,
          nguoiNhanEmail: input.khachEmail,
          phuongAn: input.phuongAn,
        });
      } catch {
        // Không làm thất bại thao tác nghiệp vụ nếu dịch vụ email lỗi
      }
    }
    revalidatePath("/su-co");
    revalidatePath("/lich-trong");
    revalidatePath("/le-tan/hom-nay");
    revalidatePath("/quan-ly/hoan-tien");
  }
  return kq;
}

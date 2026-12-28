"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { yeuCauCaDangMoChoLeTan } from "@/lib/ca-lam/guards";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export type KetQuaHoanTien =
  | {
      readonly ok: true;
      readonly duLieu: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

function phanTichRpc(data: unknown, fallbackError: string): KetQuaHoanTien {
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
    maLoi: typeof obj["ma_loi"] === "string" ? obj["ma_loi"] : "LOI_HOAN_TIEN",
    thongBao: typeof obj["thong_bao"] === "string" ? obj["thong_bao"] : fallbackError,
  };
}

export async function taoYeuCauHoanTienAction(input: {
  readonly luotDatId: string;
  readonly soTien: number;
  readonly lyDo: string;
  readonly nguonGoc?: "huy_luot_dat" | "dong_san" | "dieu_chinh";
}): Promise<KetQuaHoanTien> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "le_tan", "ke_toan"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const checkCa = await yeuCauCaDangMoChoLeTan(auth.nguoiDung.vaiTro);
  if (!checkCa.ok) {
    return { ok: false, maLoi: "CHUA_MO_CA", thongBao: checkCa.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tao_yeu_cau_hoan_tien", {
    p_luot_dat_id: input.luotDatId,
    p_so_tien: input.soTien,
    p_ly_do: input.lyDo,
    p_nguon_goc: input.nguonGoc ?? "dieu_chinh",
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể tạo yêu cầu hoàn tiền."),
    };
  }

  const kq = phanTichRpc(data, "Không thể tạo yêu cầu hoàn tiền.");
  if (kq.ok) {
    revalidatePath("/quan-ly/hoan-tien");
  }
  return kq;
}

export async function duyetYeuCauHoanTienAction(input: {
  readonly yeuCauId: string;
  readonly chapThuan: boolean;
  readonly lyDoTuChoi?: string;
}): Promise<KetQuaHoanTien> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("duyet_yeu_cau_hoan_tien", {
    p_yeu_cau_id: input.yeuCauId,
    p_chap_thuan: input.chapThuan,
    p_ly_do_tu_choi: input.lyDoTuChoi?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể duyệt yêu cầu hoàn tiền."),
    };
  }

  const kq = phanTichRpc(data, "Không thể duyệt yêu cầu hoàn tiền.");
  if (kq.ok) {
    revalidatePath("/quan-ly/hoan-tien");
  }
  return kq;
}

export async function xacNhanDaHoanTienAction(input: {
  readonly yeuCauId: string;
  readonly chungTuXacNhan: string;
  readonly phuongThuc?: "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap";
}): Promise<KetQuaHoanTien> {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam"]);
  if (!auth.ok) {
    return { ok: false, maLoi: "KHONG_CO_QUYEN", thongBao: auth.thongBao };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("xac_nhan_da_hoan_tien", {
    p_yeu_cau_id: input.yeuCauId,
    p_chung_tu_xac_nhan: input.chungTuXacNhan,
    p_phuong_thuc: input.phuongThuc ?? "qr_tinh_gia_lap",
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: chuanHoaLoiCSDL(error, "Không thể xác nhận đã hoàn tiền."),
    };
  }

  const kq = phanTichRpc(data, "Không thể xác nhận đã hoàn tiền.");
  if (kq.ok) {
    revalidatePath("/quan-ly/hoan-tien");
    revalidatePath("/ke-toan");
  }
  return kq;
}

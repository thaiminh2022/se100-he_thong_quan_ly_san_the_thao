"use server";

import { revalidatePath } from "next/cache";
import { kiemTraVaiTroAction, layNguoiDungHienTai } from "@/lib/auth/session";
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

  const res = data as { ok?: boolean; thong_bao?: string; ma_phieu?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể cập nhật yêu cầu bổ sung." };
  }

  revalidatePath("/vat-tu");
  revalidatePath("/quan-ly");
  if (input.trangThai === "da_nhap_kho" && res.ma_phieu) {
    return {
      ok: true,
      thongBao: `Đã xác nhận nhập kho, tự động lập phiếu ${res.ma_phieu} và cập nhật tồn kho.`,
    };
  }
  return { ok: true, thongBao: "Đã cập nhật trạng thái yêu cầu bổ sung." };
}

export async function xuLyHuHongDungCuAction(input: {
  readonly phieuThueId: string;
  readonly maDat?: string;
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
  if (input.maDat) {
    revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
  }
  return {
    ok: true,
    thongBao: `Đã lập phiếu báo hỏng ${res.ma_phieu_bao_hong ?? ""} và cộng ${res.muc_den_xac_nhan?.toLocaleString("vi-VN") ?? 0} đ vào hóa đơn.`,
  };
}

export async function khachBaoHuHongDungCuAction(input: {
  readonly phieuThueId: string;
  readonly maDat: string;
  readonly moTa: string;
  readonly anhDinhKem?: readonly string[];
}): Promise<{ ok: boolean; thongBao: string }> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung || nguoiDung.loai !== "khach_hang" || !nguoiDung.khachHangId) {
    return { ok: false, thongBao: "Vui lòng đăng nhập bằng tài khoản khách hàng." };
  }

  const moTa = input.moTa.trim();
  if (!moTa) {
    return { ok: false, thongBao: "Vui lòng mô tả tình trạng hư hỏng / mất dụng cụ." };
  }

  const admin = createAdminClient();
  const { data: pt, error: ptErr } = await admin
    .from("phieu_thue_dung_cu")
    .select(
      "id, ma_phieu_thue, trang_thai, hang_hoa:hang_hoa_id(ten_hang), luot_dat:luot_dat_id(id, ma_dat, khach_hang_id, san_id)",
    )
    .eq("id", input.phieuThueId)
    .maybeSingle();

  if (ptErr || !pt) {
    return { ok: false, thongBao: "Không tìm thấy phiếu thuê dụng cụ." };
  }

  const ld = Array.isArray(pt.luot_dat) ? pt.luot_dat[0] : pt.luot_dat;
  const hh = Array.isArray(pt.hang_hoa) ? pt.hang_hoa[0] : pt.hang_hoa;
  if (!ld || ld.khach_hang_id !== nguoiDung.khachHangId) {
    return { ok: false, thongBao: "Bạn không có quyền báo cáo trên phiếu thuê này." };
  }

  if (pt.trang_thai !== "dang_thue") {
    return { ok: false, thongBao: "Phiếu thuê này đã được xử lý trước đó." };
  }

  const anhHopLe = chuanHoaDanhSachAnh(input.anhDinhKem);
  const tenHang = (hh as { ten_hang?: string } | null)?.ten_hang ?? "Dụng cụ thuê";
  const tieuDe = `Khách báo hỏng dụng cụ ${pt.ma_phieu_thue} (${ld.ma_dat})`;
  const noiDung = `${nguoiDung.hoTen} báo hư hỏng/mất ${tenHang}: ${moTa}${
    anhHopLe.length > 0 ? ` (${anhHopLe.length} ảnh minh chứng đính kèm: ${anhHopLe[0]})` : ""
  }`;
  const ts = Date.now();

  const { error: tbErr } = await admin.from("thong_bao_noi_bo").insert([
    {
      ma_chong_trung: `khach_bao_hong:${pt.id}:${ts}:le_tan`,
      loai: "bao_hong_dung_cu_khach",
      vai_tro_nhan: "le_tan",
      tieu_de: tieuDe,
      noi_dung: noiDung,
      san_id: ld.san_id,
    },
    {
      ma_chong_trung: `khach_bao_hong:${pt.id}:${ts}:quan_ly_vat_tu`,
      loai: "bao_hong_dung_cu_khach",
      vai_tro_nhan: "quan_ly_vat_tu",
      tieu_de: tieuDe,
      noi_dung: noiDung,
      san_id: ld.san_id,
    },
  ]);

  if (tbErr) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(tbErr, "Không thể gửi thông báo báo hỏng dụng cụ."),
    };
  }

  revalidatePath(`/dat-san/${encodeURIComponent(input.maDat)}`);
  revalidatePath(`/le-tan/hoa-don/${encodeURIComponent(input.maDat)}`);
  revalidatePath("/vat-tu");
  return {
    ok: true,
    thongBao:
      "Đã gửi báo cáo hư hỏng dụng cụ tới Lễ tân và Quản lý vật tư. Nhân viên sẽ kiểm tra và xác nhận tại quầy.",
  };
}

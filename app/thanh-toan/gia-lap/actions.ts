"use server";

import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
import {
  kyVaXuLyThanhToanGiaLap,
  type KetQuaGiaoDichWebhook,
} from "@/lib/thanh-toan/webhook-processor";

export interface KetQuaThanhToanGiaLap {
  readonly ok: boolean;
  readonly idempotentDuplicate?: boolean;
  readonly maGiaoDich?: string;
  readonly ketQuaGiaoDich?: KetQuaGiaoDichWebhook;
  readonly soTien?: number;
  readonly trangThai?: string;
  readonly trangThaiThanhToan?: string;
  readonly thongBao: string;
}

const KET_QUA_HOP_LE = new Set<KetQuaGiaoDichWebhook>(["thanh_cong", "cho_xu_ly", "that_bai"]);

export async function moPhongThanhToanAction(input: {
  maDat: string;
  maGiaoDich: string;
  ketQua: KetQuaGiaoDichWebhook;
  mucThanhToan: "coc" | "toan_bo";
  guestToken?: string;
}): Promise<KetQuaThanhToanGiaLap> {
  const nguoiDung = await layNguoiDungHienTai();
  const tokenChuan =
    typeof input.guestToken === "string" && UUID_RE.test(input.guestToken.trim())
      ? input.guestToken.trim()
      : null;

  if (!nguoiDung && !tokenChuan) {
    return {
      ok: false,
      thongBao: "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.",
    };
  }

  const maDat = input.maDat.trim();
  const maGiaoDich = input.maGiaoDich.trim();

  if (!maDat) {
    return { ok: false, thongBao: "Thiếu mã lượt đặt sân." };
  }
  if (!maGiaoDich || maGiaoDich.length > 80) {
    return { ok: false, thongBao: "Mã giao dịch giả lập không hợp lệ." };
  }
  if (!KET_QUA_HOP_LE.has(input.ketQua)) {
    return { ok: false, thongBao: "Trạng thái mô phỏng giao dịch không hợp lệ." };
  }

  const laKhachToken = !nguoiDung && Boolean(tokenChuan);
  const supabase = laKhachToken ? createAdminClient() : await createClient();
  const { data: congLoiRow } = await supabase
    .from("tham_so_he_thong")
    .select("gia_tri")
    .eq("khoa", "cong_thanh_toan_dang_loi")
    .maybeSingle();

  if (congLoiRow?.gia_tri === "true") {
    return {
      ok: false,
      thongBao:
        "Cổng thanh toán online đang gặp sự cố. Vui lòng chọn giữ chỗ linh động để trả tiền mặt tại quầy.",
    };
  }

  let ldQuery = supabase
    .from("luot_dat")
    .select("id, ma_dat, khach_hang_id, tien_coc_yeu_cau, tong_du_kien, trang_thai")
    .eq("ma_dat", maDat);

  if (laKhachToken && tokenChuan) {
    ldQuery = ldQuery.eq("access_token", tokenChuan);
  }

  const { data: luotDat, error } = await ldQuery.maybeSingle();

  if (error || !luotDat) {
    return {
      ok: false,
      thongBao: "Không tìm thấy lượt đặt sân hoặc bạn không có quyền truy cập lượt đặt này.",
    };
  }

  const laChuDon =
    laKhachToken ||
    (nguoiDung?.loai === "khach_hang" &&
      Boolean(nguoiDung.khachHangId) &&
      luotDat.khach_hang_id === nguoiDung.khachHangId);
  const laNhanVienQuay =
    nguoiDung?.loai === "nhan_vien" &&
    (nguoiDung.vaiTro === "chu_trung_tam" || nguoiDung.vaiTro === "le_tan");

  if (!laChuDon && !laNhanVienQuay) {
    return {
      ok: false,
      thongBao: "Bạn không có quyền thực hiện thanh toán thử nghiệm cho lượt đặt này.",
    };
  }

  // Sau khi kết thúc giữ chỗ, khách chỉ được gửi lại giao dịch đã ghi nhận.
  if (laChuDon && luotDat.trang_thai !== "cho_coc") {
    const { data: giaoDich } = await supabase
      .from("thanh_toan")
      .select("id")
      .eq("luot_dat_id", luotDat.id)
      .eq("ma_giao_dich", maGiaoDich)
      .maybeSingle();
    if (!giaoDich) {
      return { ok: false, thongBao: "Lượt đặt này không còn chờ đặt cọc." };
    }
  }

  const tienCoc = Number(luotDat.tien_coc_yeu_cau);
  const tongDuKien = Number(luotDat.tong_du_kien);
  const mucThucTe = laKhachToken ? "toan_bo" : input.mucThanhToan;
  const soTien = mucThucTe === "toan_bo" ? tongDuKien : tienCoc > 0 ? tienCoc : tongDuKien;

  if (!Number.isInteger(soTien) || soTien <= 0) {
    return {
      ok: false,
      thongBao: "Số tiền thanh toán của lượt đặt không hợp lệ.",
    };
  }

  const ketQua = await kyVaXuLyThanhToanGiaLap({
    maGiaoDich,
    maDat,
    soTien,
    ketQua: input.ketQua,
    duLieuWebhook: {
      nguoi_thuc_hien: nguoiDung?.hoTen ?? "Khách vãng lai",
      loai_nguoi_dung: nguoiDung?.loai ?? "khach_vang_lai",
      muc_thanh_toan: mucThucTe,
    },
  });

  if (!ketQua.ok) {
    return {
      ok: false,
      maGiaoDich,
      thongBao: ketQua.thongBao,
    };
  }

  revalidatePath("/thanh-toan/gia-lap");
  revalidatePath(`/dat-san/${maDat}`);

  const thongBao = ketQua.idempotentDuplicate
    ? "Giao dịch đã được ghi nhận. Hệ thống không ghi tiền lần 2."
    : input.ketQua === "thanh_cong"
      ? `Đã ghi nhận thanh toán thành công (${maGiaoDich}).`
      : input.ketQua === "that_bai"
        ? `Đã ghi nhận giao dịch thất bại (${maGiaoDich}). Lượt đặt chưa được xác nhận.`
        : `Đã ghi nhận giao dịch đang chờ xử lý (${maGiaoDich}).`;

  return {
    ok: true,
    idempotentDuplicate: ketQua.idempotentDuplicate,
    maGiaoDich,
    ketQuaGiaoDich: input.ketQua,
    soTien,
    trangThai: ketQua.trangThai,
    trangThaiThanhToan: ketQua.trangThaiThanhToan,
    thongBao,
  };
}

export async function batTatLoiCongAction(dangLoi: boolean): Promise<{
  readonly ok: boolean;
  readonly thongBao: string;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("bat_tat_loi_cong_thanh_toan", {
    p_dang_loi: dangLoi,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể đổi trạng thái cổng thanh toán."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể đổi trạng thái cổng thanh toán." };
  }

  revalidatePath("/thanh-toan/gia-lap");
  return {
    ok: true,
    thongBao: dangLoi
      ? "Đã bật chế độ mô phỏng cổng thanh toán lỗi."
      : "Đã khôi phục cổng thanh toán hoạt động bình thường.",
  };
}

export async function chuyenGiuChoTraQuayAction(input: {
  readonly luotDatId: string;
  readonly maDat: string;
}): Promise<{
  readonly ok: boolean;
  readonly thongBao: string;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("chuyen_giu_cho_thanh_toan_quay", {
    p_luot_dat_id: input.luotDatId,
  });

  if (error) {
    return {
      ok: false,
      thongBao: chuanHoaLoiCSDL(error, "Không thể chuyển giữ chỗ trả tại quầy."),
    };
  }

  const res = data as { ok?: boolean; thong_bao?: string } | null;
  if (!res || res.ok !== true) {
    return { ok: false, thongBao: res?.thong_bao ?? "Không thể chuyển giữ chỗ trả tại quầy." };
  }

  revalidatePath("/thanh-toan/gia-lap");
  revalidatePath(`/dat-san/${encodeURIComponent(input.maDat)}`);
  return {
    ok: true,
    thongBao: res.thong_bao ?? "Đã giữ chỗ linh động để bạn thanh toán tiền mặt tại quầy lễ tân.",
  };
}

export async function moPhongThanhToanNhomAction(input: {
  readonly maNhomDat: string;
  readonly ketQua: KetQuaGiaoDichWebhook;
  readonly mucThanhToan: "coc" | "toan_bo";
  readonly guestToken?: string;
}): Promise<KetQuaThanhToanGiaLap> {
  const nguoiDung = await layNguoiDungHienTai();
  const tokenChuan =
    typeof input.guestToken === "string" && UUID_RE.test(input.guestToken.trim())
      ? input.guestToken.trim()
      : null;

  if (!nguoiDung && !tokenChuan) {
    return {
      ok: false,
      thongBao: "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.",
    };
  }

  const maNhomDat = input.maNhomDat.trim();
  if (!maNhomDat || !KET_QUA_HOP_LE.has(input.ketQua)) {
    return { ok: false, thongBao: "Thông tin thanh toán nhóm không hợp lệ." };
  }

  const laKhachToken = !nguoiDung && Boolean(tokenChuan);
  const supabase = laKhachToken ? createAdminClient() : await createClient();
  const { data: congLoiRow } = await supabase
    .from("tham_so_he_thong")
    .select("gia_tri")
    .eq("khoa", "cong_thanh_toan_dang_loi")
    .maybeSingle();

  if (congLoiRow?.gia_tri === "true") {
    return {
      ok: false,
      thongBao:
        "Cổng thanh toán online đang gặp sự cố. Vui lòng chuyển giữ chỗ để trả tiền mặt tại quầy.",
    };
  }

  if (laKhachToken && tokenChuan) {
    const { data: xacThucNhom } = await supabase
      .from("luot_dat")
      .select("id")
      .eq("ma_nhom_dat", maNhomDat)
      .eq("access_token", tokenChuan)
      .maybeSingle();
    if (!xacThucNhom) {
      return { ok: false, thongBao: "Mã tra cứu không khớp với nhóm lượt đặt này." };
    }
  }

  const { data: dsLuot, error } = await supabase
    .from("luot_dat")
    .select("id, ma_dat, khach_hang_id, tien_coc_yeu_cau, tong_du_kien, trang_thai")
    .eq("ma_nhom_dat", maNhomDat)
    .eq("trang_thai", "cho_coc")
    .order("bat_dau", { ascending: true });

  if (error || !dsLuot || dsLuot.length === 0) {
    return {
      ok: false,
      thongBao: "Không còn lượt đặt nào trong nhóm đang chờ đặt cọc.",
    };
  }

  const laNhanVienQuay =
    nguoiDung?.loai === "nhan_vien" &&
    (nguoiDung.vaiTro === "chu_trung_tam" || nguoiDung.vaiTro === "le_tan");

  let tongSoTien = 0;
  let soThanhCong = 0;
  const suffix = Date.now().toString().slice(-6);
  const mucThucTe = laKhachToken ? "toan_bo" : input.mucThanhToan;

  for (const ld of dsLuot) {
    const laChuDon =
      laKhachToken ||
      (nguoiDung?.loai === "khach_hang" &&
        Boolean(nguoiDung.khachHangId) &&
        ld.khach_hang_id === nguoiDung.khachHangId);

    if (!laChuDon && !laNhanVienQuay) {
      return { ok: false, thongBao: "Bạn không có quyền thanh toán nhóm lượt đặt này." };
    }

    const tienCoc = Number(ld.tien_coc_yeu_cau);
    const tongDuKien = Number(ld.tong_du_kien);
    const soTien = mucThucTe === "toan_bo" ? tongDuKien : tienCoc > 0 ? tienCoc : tongDuKien;
    const maGiaoDich = `GD-GRP-${maNhomDat.slice(-6)}-${String(ld.ma_dat).slice(-6)}-${suffix}`;

    const kq = await kyVaXuLyThanhToanGiaLap({
      maGiaoDich,
      maDat: String(ld.ma_dat),
      soTien,
      ketQua: input.ketQua,
      duLieuWebhook: {
        nguoi_thuc_hien: nguoiDung?.hoTen ?? "Khách vãng lai",
        loai_nguoi_dung: nguoiDung?.loai ?? "khach_vang_lai",
        muc_thanh_toan: mucThucTe,
        ma_nhom_dat: maNhomDat,
      },
    });

    if (kq.ok) {
      soThanhCong += 1;
      tongSoTien += soTien;
      revalidatePath(`/dat-san/${encodeURIComponent(String(ld.ma_dat))}`);
    }
  }

  revalidatePath("/thanh-toan/gia-lap");
  revalidatePath("/lich-su-dat-san");
  revalidatePath("/lich-trong");

  return {
    ok: soThanhCong > 0,
    soTien: tongSoTien,
    ketQuaGiaoDich: input.ketQua,
    thongBao:
      soThanhCong === dsLuot.length
        ? `Đã xử lý thanh toán thử nghiệm cho cả ${soThanhCong} khung giờ trong nhóm ${maNhomDat} (tổng ${tongSoTien.toLocaleString("vi-VN")} đ).`
        : `Đã xử lý ${soThanhCong}/${dsLuot.length} lượt trong nhóm ${maNhomDat}.`,
  };
}

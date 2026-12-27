import { NextRequest } from "next/server";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { taoNoiDungCsv, taoPhanHoiCsv } from "@/lib/export/csv";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import {
  nhanLoaiGiaoDich,
  nhanPhuongThucThanhToan,
  nhanTrangThaiGiaoDich,
} from "@/lib/ui/status-labels";

const LOAI_HOP_LE = new Set(["thu", "hoan", "dieu_chinh"]);
const TRANG_THAI_HOP_LE = new Set(["thanh_cong", "cho_xu_ly", "that_bai"]);

export async function GET(request: NextRequest) {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "ke_toan"]);
  if (!auth.ok) {
    return Response.json({ ok: false, thongBao: auth.thongBao }, { status: auth.status });
  }

  const sp = request.nextUrl.searchParams;
  const loai = sp.get("loai")?.trim() ?? "";
  const trangThai = sp.get("trangThai")?.trim() ?? "";

  const supabase = await createClient();
  let query = supabase
    .from("thanh_toan")
    .select("ma_giao_dich, loai, so_tien, phuong_thuc, trang_thai, ma_tham_chieu, created_at")
    .order("created_at", { ascending: false })
    .limit(5000);

  if (LOAI_HOP_LE.has(loai)) {
    query = query.eq("loai", loai as "thu" | "hoan" | "dieu_chinh");
  }
  if (TRANG_THAI_HOP_LE.has(trangThai)) {
    query = query.eq("trang_thai", trangThai as "thanh_cong" | "cho_xu_ly" | "that_bai");
  }

  const { data, error } = await query;
  if (error) {
    return Response.json(
      { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể xuất sổ cái giao dịch.") },
      { status: 500 },
    );
  }

  const cacDong = (data ?? []).map((gd) => [
    dinhDangNgayGioVN(gd.created_at),
    gd.ma_giao_dich,
    nhanLoaiGiaoDich(gd.loai).label,
    gd.so_tien,
    nhanPhuongThucThanhToan(gd.phuong_thuc),
    nhanTrangThaiGiaoDich(gd.trang_thai).label,
    gd.ma_tham_chieu ?? "",
  ]);

  const csv = taoNoiDungCsv(
    [
      "Thời gian (GMT+7)",
      "Mã giao dịch",
      "Loại giao dịch",
      "Số tiền (VNĐ)",
      "Phương thức",
      "Trạng thái",
      "Mã tham chiếu",
    ],
    cacDong,
  );
  return taoPhanHoiCsv(csv, "so-cai-giao-dich-thanh-toan.csv");
}

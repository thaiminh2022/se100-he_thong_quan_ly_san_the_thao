import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { type GiaTriO, taoNoiDungCsv, taoPhanHoiCsv } from "@/lib/export/csv";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { nhanTrangThaiLuotDat, nhanTrangThaiThanhToan } from "@/lib/ui/status-labels";
import type { CongNoKhachCoDinhData } from "@/app/ke-toan/bao-cao-nang-cao-panel";

export async function GET() {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "ke_toan"]);
  if (!auth.ok) {
    return Response.json({ ok: false, thongBao: auth.thongBao }, { status: auth.status });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("bao_cao_cong_no_khach_co_dinh");

  if (error) {
    return Response.json(
      { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể xuất báo cáo công nợ.") },
      { status: 500 },
    );
  }

  const congNo = data as unknown as CongNoKhachCoDinhData | null;
  if (!congNo || typeof congNo !== "object" || !Array.isArray(congNo.danh_sach)) {
    return Response.json(
      { ok: false, thongBao: "Dữ liệu công nợ trả về không hợp lệ." },
      { status: 500 },
    );
  }

  const cacDong: GiaTriO[][] = [];
  for (const kh of congNo.danh_sach) {
    for (const luot of kh.cac_luot ?? []) {
      cacDong.push([
        kh.ma_khach,
        kh.ho_ten,
        kh.so_dien_thoai ?? "",
        luot.ma_dat,
        dinhDangNgayGioVN(luot.bat_dau),
        nhanTrangThaiLuotDat(luot.trang_thai).label,
        nhanTrangThaiThanhToan(luot.trang_thai_thanh_toan).label,
        luot.tong_phai_tra,
        luot.thuc_thu_rong,
        luot.con_no,
        luot.tien_cho_hoan,
      ]);
    }
  }

  const csv = taoNoiDungCsv(
    [
      "Mã khách",
      "Họ tên",
      "Số điện thoại",
      "Mã lượt đặt",
      "Bắt đầu (GMT+7)",
      "Trạng thái lượt",
      "Trạng thái thanh toán",
      "Tổng phải trả (VNĐ)",
      "Thực thu ròng (VNĐ)",
      "Còn nợ (VNĐ)",
      "Chờ hoàn (VNĐ)",
    ],
    cacDong,
  );
  return taoPhanHoiCsv(csv, "bao-cao-cong-no-khach-co-dinh.csv");
}

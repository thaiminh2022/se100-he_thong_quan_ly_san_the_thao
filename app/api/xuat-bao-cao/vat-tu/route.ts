import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { taoNoiDungCsv, taoPhanHoiCsv } from "@/lib/export/csv";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

const NHAN_TINH_TRANG: Record<string, string> = {
  san_sang: "Sẵn sàng",
  dang_thue: "Đang thuê",
  hu_hong: "Hư hỏng / Mất",
  tam_ngung: "Tạm ngưng",
};

export async function GET() {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "quan_ly_vat_tu", "ke_toan"]);
  if (!auth.ok) {
    return Response.json({ ok: false, thongBao: auth.thongBao }, { status: auth.status });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hang_hoa_dung_cu")
    .select(
      "ma_hang, ten_hang, loai, don_vi, ton_kho, so_luong_kha_dung, muc_canh_bao, gia_ban, gia_thue, tinh_trang",
    )
    .order("ma_hang", { ascending: true });

  if (error) {
    return Response.json(
      { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể xuất báo cáo tồn kho.") },
      { status: 500 },
    );
  }

  const cacDong = (data ?? []).map((row) => [
    row.ma_hang,
    row.ten_hang,
    row.loai === "cho_thue" ? "Cho thuê" : "Bán đứt",
    row.don_vi,
    row.ton_kho,
    row.so_luong_kha_dung,
    row.muc_canh_bao,
    row.ton_kho <= row.muc_canh_bao,
    row.gia_ban,
    row.gia_thue,
    NHAN_TINH_TRANG[row.tinh_trang] ?? row.tinh_trang,
  ]);

  const csv = taoNoiDungCsv(
    [
      "Mã hàng",
      "Tên hàng",
      "Loại",
      "Đơn vị",
      "Tồn kho",
      "Khả dụng",
      "Ngưỡng cảnh báo",
      "Cần bổ sung",
      "Giá bán (VNĐ)",
      "Giá thuê (VNĐ)",
      "Tình trạng",
    ],
    cacDong,
  );
  return taoPhanHoiCsv(csv, "bao-cao-ton-kho-vat-tu.csv");
}

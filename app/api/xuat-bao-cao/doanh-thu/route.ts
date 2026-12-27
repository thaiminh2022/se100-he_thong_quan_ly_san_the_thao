import { NextRequest } from "next/server";
import { kiemTraVaiTroAction } from "@/lib/auth/session";
import { NHAN_MON, type LoaiMon, laNgayHopLeYYYYMMDD } from "@/lib/dat-san/types";
import { type GiaTriO, taoNoiDungCsv, taoPhanHoiCsv } from "@/lib/export/csv";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { nhanPhuongThucThanhToan } from "@/lib/ui/status-labels";
import type { BaoCaoTongHopData } from "@/app/ke-toan/bao-cao-panel";

export async function GET(request: NextRequest) {
  const auth = await kiemTraVaiTroAction(["chu_trung_tam", "ke_toan"]);
  if (!auth.ok) {
    return Response.json({ ok: false, thongBao: auth.thongBao }, { status: auth.status });
  }

  const sp = request.nextUrl.searchParams;
  const tuNgayRaw = sp.get("tuNgay") ?? "";
  const denNgayRaw = sp.get("denNgay") ?? "";
  const loaiKyRaw = sp.get("loaiKy") ?? "ngay";

  const tuNgay = laNgayHopLeYYYYMMDD(tuNgayRaw) ? tuNgayRaw : "2026-11-16";
  const denNgay = laNgayHopLeYYYYMMDD(denNgayRaw) ? denNgayRaw : "2026-11-22";
  const loaiKy =
    loaiKyRaw === "tuan" || loaiKyRaw === "thang" || loaiKyRaw === "ngay" ? loaiKyRaw : "ngay";

  if (tuNgay > denNgay) {
    return Response.json(
      { ok: false, thongBao: "Ngày bắt đầu không được lớn hơn ngày kết thúc." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("bao_cao_tong_hop", {
    p_tu_ngay: tuNgay,
    p_den_ngay: denNgay,
    p_loai_ky: loaiKy,
  });

  if (error) {
    return Response.json(
      { ok: false, thongBao: chuanHoaLoiCSDL(error, "Không thể xuất báo cáo doanh thu.") },
      { status: 500 },
    );
  }

  const baoCao = data as unknown as BaoCaoTongHopData | null;
  if (!baoCao || typeof baoCao !== "object" || !baoCao.tong_quan) {
    return Response.json(
      { ok: false, thongBao: "Dữ liệu báo cáo trả về không hợp lệ." },
      { status: 500 },
    );
  }

  const tq = baoCao.tong_quan;
  const cacDong: GiaTriO[][] = [
    ["Tong quan", "Ky bao cao", `${tuNgay} -> ${denNgay}`, loaiKy, "", ""],
    ["Tong quan", "So luot hoan thanh", tq.so_luot_hoan_thanh, "luot", "", ""],
    ["Tong quan", "Doanh thu tien san", tq.doanh_thu_san, "VND", "", ""],
    ["Tong quan", "Tong gio da ban", tq.tong_gio_ban, "gio", "", ""],
    ["Tong quan", "Ty le lap day (tat ca san)", tq.ty_le_lap_day_tat_ca_san, "%", "", ""],
    ["Tong quan", "Tong thu thanh cong", tq.tong_thu, "VND", "", ""],
    ["Tong quan", "Tong hoan thanh cong", tq.tong_hoan, "VND", "", ""],
    ["Tong quan", "Thuc thu rong", tq.thuc_thu_rong, "VND", "", ""],
  ];

  for (const ky of baoCao.theo_ky ?? []) {
    cacDong.push(["Theo ky", ky.ky, ky.doanh_thu_san, "VND", ky.so_luot, ky.gio_ban]);
  }
  for (const mon of baoCao.theo_mon ?? []) {
    const nhan = NHAN_MON[mon.loai_mon as LoaiMon] ?? mon.loai_mon;
    cacDong.push(["Theo mon", nhan, mon.doanh_thu_san, "VND", mon.so_luot, mon.gio_ban]);
  }
  for (const san of baoCao.theo_san ?? []) {
    cacDong.push([
      "Theo san",
      `${san.ma_san} - ${san.ten_san}`,
      san.doanh_thu_san,
      "VND",
      san.so_luot,
      san.gio_ban,
    ]);
  }
  for (const pt of baoCao.theo_phuong_thuc ?? []) {
    cacDong.push([
      "Theo phuong thuc",
      nhanPhuongThucThanhToan(pt.phuong_thuc),
      pt.thuc_thu_rong,
      "VND",
      pt.tong_thu,
      pt.tong_hoan,
    ]);
  }

  const csv = taoNoiDungCsv(
    ["Nhom", "Chi tieu / Muc", "Gia tri (VND/%/luot)", "Don vi", "So luot / Thu", "Gio ban / Hoan"],
    cacDong,
  );
  return taoPhanHoiCsv(csv, `bao-cao-doanh-thu-${tuNgay}-${denNgay}.csv`);
}

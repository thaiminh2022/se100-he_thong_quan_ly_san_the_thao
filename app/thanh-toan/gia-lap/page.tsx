import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { KetQuaGiaoDichWebhook } from "@/lib/thanh-toan/webhook-processor";
import {
  MockPaymentPanel,
  type GiaoDichGanDayItem,
  type ThongTinThanhToanGiaLap,
} from "./mock-payment-panel";

export const metadata: Metadata = {
  title: "Thanh toán thử nghiệm | Quản lý Sân Thể thao",
};

const DINH_DANG_NGAY_GIO_VN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});

interface SanLienKet {
  readonly ma_san: string;
  readonly ten_san: string;
  readonly vi_tri: string;
}

interface KhachHangLienKet {
  readonly ho_ten: string;
}

function layBanGhiDon<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

function formatGioVn(iso: string): string {
  return DINH_DANG_NGAY_GIO_VN.format(new Date(iso));
}

async function taiDuLieuThanhToan(
  maDat: string,
  nguoiDung: NonNullable<Awaited<ReturnType<typeof layNguoiDungHienTai>>>,
): Promise<
  | { ok: true; thongTin: ThongTinThanhToanGiaLap }
  | { ok: false; lyDo: "KHONG_TIM_THAY" | "KHONG_CO_QUYEN" }
> {
  const supabase = await createClient();
  const { data: luotDat, error } = await supabase
    .from("luot_dat")
    .select(
      "id, ma_dat, khach_hang_id, bat_dau, ket_thuc, tien_san, tien_coc_yeu_cau, tong_du_kien, het_han_giu_cho, trang_thai, trang_thai_thanh_toan, san:san_id(ma_san, ten_san, vi_tri), khach_hang:khach_hang_id(ho_ten)",
    )
    .eq("ma_dat", maDat)
    .maybeSingle();

  if (error || !luotDat) {
    return { ok: false, lyDo: "KHONG_TIM_THAY" };
  }

  const laChuDon =
    nguoiDung.loai === "khach_hang" &&
    Boolean(nguoiDung.khachHangId) &&
    luotDat.khach_hang_id === nguoiDung.khachHangId;
  const laNhanVienQuay =
    nguoiDung.loai === "nhan_vien" &&
    (nguoiDung.vaiTro === "chu_trung_tam" || nguoiDung.vaiTro === "le_tan");

  if (!laChuDon && !laNhanVienQuay) {
    return { ok: false, lyDo: "KHONG_CO_QUYEN" };
  }

  const [{ data: giaoDichRows }, { data: congLoiRow }] = await Promise.all([
    supabase
      .from("thanh_toan")
      .select("id, ma_giao_dich, so_tien, trang_thai, phuong_thuc, created_at")
      .eq("luot_dat_id", luotDat.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("tham_so_he_thong")
      .select("gia_tri")
      .eq("khoa", "cong_thanh_toan_dang_loi")
      .maybeSingle(),
  ]);

  const sanInfo = layBanGhiDon(luotDat.san as SanLienKet | SanLienKet[] | null);
  const khachInfo = layBanGhiDon(
    luotDat.khach_hang as KhachHangLienKet | KhachHangLienKet[] | null,
  );

  const hetHanIso = (luotDat.het_han_giu_cho as string | null) ?? null;
  const thoiDiemHienTai = Date.now();
  const daHetHanGiuCho = hetHanIso ? new Date(hetHanIso).getTime() <= thoiDiemHienTai : false;

  const giaoDichGanDay: GiaoDichGanDayItem[] = (giaoDichRows ?? []).map((row) => ({
    id: row.id as string,
    maGiaoDich: row.ma_giao_dich as string,
    soTien: Number(row.so_tien),
    trangThai: row.trang_thai as KetQuaGiaoDichWebhook,
    phuongThuc: row.phuong_thuc as string,
    createdAtFormatted: formatGioVn(row.created_at as string),
  }));

  return {
    ok: true,
    thongTin: {
      luotDatId: luotDat.id as string,
      maDat: luotDat.ma_dat as string,
      tenSan: sanInfo?.ten_san ?? "Sân thể thao",
      maSan: sanInfo?.ma_san ?? "",
      viTriSan: sanInfo?.vi_tri ?? "",
      batDauFormatted: formatGioVn(luotDat.bat_dau as string),
      ketThucFormatted: formatGioVn(luotDat.ket_thuc as string),
      tienSan: Number(luotDat.tien_san),
      tienCocYeuCau: Number(luotDat.tien_coc_yeu_cau),
      tongDuKien: Number(luotDat.tong_du_kien),
      hetHanGiuChoFormatted: hetHanIso ? formatGioVn(hetHanIso) : null,
      daHetHanGiuCho,
      trangThai: luotDat.trang_thai as string,
      trangThaiThanhToan: luotDat.trang_thai_thanh_toan as string,
      tenKhachHang: khachInfo?.ho_ten ?? nguoiDung.hoTen,
      giaoDichGanDay,
      congDangLoi: congLoiRow?.gia_tri === "true",
      laNhanVienQuay,
    },
  };
}

async function ThanhToanGiaLapNoiDung({
  searchParams,
}: {
  searchParams: Promise<{ maDat?: string }>;
}) {
  const params = await searchParams;
  const maDat = typeof params.maDat === "string" ? params.maDat.trim() : "";

  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    const target = maDat
      ? `/thanh-toan/gia-lap?maDat=${encodeURIComponent(maDat)}`
      : "/thanh-toan/gia-lap";
    redirect(`/dang-nhap?redirectTo=${encodeURIComponent(target)}`);
  }

  if (!maDat) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
        <span className="inline-flex items-center rounded-full border border-amber-400 bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-950">
          Thanh toán thử nghiệm
        </span>
        <h1 className="text-xl font-bold text-slate-900">Chưa có mã lượt đặt sân</h1>
        <p className="text-sm text-slate-600">
          Vui lòng chọn khung giờ và tạo lượt đặt trước khi mở cổng thanh toán thử nghiệm.
        </p>
        <div className="pt-2">
          <Link
            href="/lich-trong"
            className="inline-flex items-center rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Mở lưới lịch trống
          </Link>
        </div>
      </div>
    );
  }

  const ketQua = await taiDuLieuThanhToan(maDat, nguoiDung);
  if (!ketQua.ok) {
    if (ketQua.lyDo === "KHONG_CO_QUYEN") {
      redirect("/khong-co-quyen");
    }

    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-6 shadow-xs space-y-3">
        <span className="inline-flex items-center rounded-full border border-amber-400 bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-950">
          Thanh toán thử nghiệm
        </span>
        <h1 className="text-xl font-bold text-slate-900">Không tìm thấy lượt đặt {maDat}</h1>
        <p className="text-sm text-slate-600">
          Lượt đặt không tồn tại hoặc bạn không có quyền xem lượt đặt này.
        </p>
        <div className="pt-2">
          <Link
            href="/lich-trong"
            className="inline-flex items-center rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Quay lại lịch trống
          </Link>
        </div>
      </div>
    );
  }

  return <MockPaymentPanel thongTin={ketQua.thongTin} />;
}

export default function ThanhToanGiaLapPage({
  searchParams,
}: {
  searchParams: Promise<{ maDat?: string }>;
}) {
  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Đang tải cổng thanh toán thử nghiệm...
            </div>
          }
        >
          <ThanhToanGiaLapNoiDung searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
import type { KetQuaGiaoDichWebhook } from "@/lib/thanh-toan/webhook-processor";
import {
  MockPaymentPanel,
  type GiaoDichGanDayItem,
  type ThongTinThanhToanGiaLap,
} from "./mock-payment-panel";

export const metadata: Metadata = {
  title: "Thanh toán thử nghiệm | Fastfield",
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
  readonly so_dien_thoai?: string | null;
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
  nguoiDung: Awaited<ReturnType<typeof layNguoiDungHienTai>>,
  thanhToanCaNhom: boolean,
  guestToken: string | null,
): Promise<
  | { ok: true; thongTin: ThongTinThanhToanGiaLap }
  | { ok: false; lyDo: "KHONG_TIM_THAY" | "KHONG_CO_QUYEN" }
> {
  const laKhachToken = !nguoiDung && Boolean(guestToken);
  const supabase = laKhachToken ? createAdminClient() : await createClient();
  let query = supabase
    .from("luot_dat")
    .select(
      "id, ma_dat, ma_nhom_dat, khach_hang_id, bat_dau, ket_thuc, tien_san, tien_coc_yeu_cau, tong_du_kien, het_han_giu_cho, trang_thai, trang_thai_thanh_toan, san:san_id(ma_san, ten_san, vi_tri), khach_hang:khach_hang_id(ho_ten, so_dien_thoai)",
    )
    .eq("ma_dat", maDat);

  if (laKhachToken && guestToken) {
    query = query.eq("access_token", guestToken);
  }

  const { data: luotDat, error } = await query.maybeSingle();

  if (error || !luotDat) {
    return { ok: false, lyDo: "KHONG_TIM_THAY" };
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
    return { ok: false, lyDo: "KHONG_CO_QUYEN" };
  }

  const maNhomDat = typeof luotDat.ma_nhom_dat === "string" ? luotDat.ma_nhom_dat : null;
  const [{ data: giaoDichRows }, { data: congLoiRow }, { data: nhomRows }] = await Promise.all([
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
    thanhToanCaNhom && maNhomDat
      ? supabase
          .from("luot_dat")
          .select("ma_dat, tien_san, tien_coc_yeu_cau, tong_du_kien, trang_thai")
          .eq("ma_nhom_dat", maNhomDat)
          .order("bat_dau", { ascending: true })
      : Promise.resolve({ data: null }),
  ]);

  const luotNhomChoCoc = (nhomRows ?? []).filter((r) => r.trang_thai === "cho_coc");
  const nhomThanhToan =
    thanhToanCaNhom && maNhomDat && (nhomRows?.length ?? 0) > 1
      ? {
          maNhomDat,
          tongSoLuot: nhomRows!.length,
          soLuotChoCoc: luotNhomChoCoc.length,
          tongCocChoThanhToan: luotNhomChoCoc.reduce((s, r) => s + Number(r.tien_coc_yeu_cau), 0),
          tongDuKienChoThanhToan: luotNhomChoCoc.reduce((s, r) => s + Number(r.tong_du_kien), 0),
        }
      : null;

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
      tenKhachHang: khachInfo?.ho_ten ?? nguoiDung?.hoTen ?? "Khách vãng lai",
      giaoDichGanDay,
      congDangLoi: congLoiRow?.gia_tri === "true",
      laNhanVienQuay,
      nhomThanhToan,
      guestInfo:
        laKhachToken && guestToken
          ? {
              token: guestToken,
              hoTen: khachInfo?.ho_ten ?? "",
              soDienThoai: khachInfo?.so_dien_thoai ?? "",
            }
          : null,
    },
  };
}

async function ThanhToanGiaLapNoiDung({
  searchParams,
}: {
  searchParams: Promise<{ maDat?: string; nhom?: string; token?: string }>;
}) {
  const params = await searchParams;
  const maDat = typeof params.maDat === "string" ? params.maDat.trim() : "";
  const thanhToanCaNhom = params.nhom === "1";
  const rawToken = typeof params.token === "string" ? params.token.trim() : "";
  const guestToken = UUID_RE.test(rawToken) ? rawToken : null;

  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung && !guestToken) {
    const target = maDat
      ? `/thanh-toan/gia-lap?maDat=${encodeURIComponent(maDat)}`
      : "/thanh-toan/gia-lap";
    redirect(`/dang-nhap?redirectTo=${encodeURIComponent(target)}`);
  }

  if (!maDat) {
    return (
      <Panel className="space-y-3 p-6">
        <StatusBadge tone="amber" shape="tag">
          Thanh toán thử nghiệm
        </StatusBadge>
        <h1 className="text-xl font-bold text-[var(--ink-primary)]">Chưa có mã lượt đặt sân</h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Vui lòng chọn khung giờ và tạo lượt đặt trước khi mở cổng thanh toán thử nghiệm.
        </p>
        <div className="pt-2">
          <Link href="/lich-trong" className={buttonClasses({ variant: "forest" })}>
            Mở lưới lịch trống
          </Link>
        </div>
      </Panel>
    );
  }

  const ketQua = await taiDuLieuThanhToan(maDat, nguoiDung, thanhToanCaNhom, guestToken);
  if (!ketQua.ok) {
    if (ketQua.lyDo === "KHONG_CO_QUYEN") {
      redirect("/khong-co-quyen");
    }

    return (
      <Panel className="space-y-3 border-[var(--status-crimson-line)] p-6">
        <StatusBadge tone="amber" shape="tag">
          Thanh toán thử nghiệm
        </StatusBadge>
        <h1 className="text-xl font-bold text-[var(--ink-primary)]">
          Không tìm thấy lượt đặt <span className="font-ledger">{maDat}</span>
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Lượt đặt không tồn tại hoặc bạn không có quyền xem lượt đặt này.
        </p>
        <div className="pt-2">
          <Link href="/lich-trong" className={buttonClasses({ variant: "forest" })}>
            Quay lại lịch trống
          </Link>
        </div>
      </Panel>
    );
  }

  return <MockPaymentPanel thongTin={ketQua.thongTin} />;
}

export default function ThanhToanGiaLapPage({
  searchParams,
}: {
  searchParams: Promise<{ maDat?: string; nhom?: string; token?: string }>;
}) {
  return (
    <main
      id="main-content"
      className="min-h-screen bg-[var(--bg-canvas)] px-4 py-8 text-[var(--ink-primary)] sm:px-6"
    >
      <div className="mx-auto max-w-4xl">
        <Suspense
          fallback={
            <div className="rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
              Đang tải cổng thanh toán thử nghiệm…
            </div>
          }
        >
          <ThanhToanGiaLapNoiDung searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

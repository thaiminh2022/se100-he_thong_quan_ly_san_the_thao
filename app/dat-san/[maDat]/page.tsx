import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { layChiTietLuotDat } from "@/lib/dat-san/queries";
import {
  NHAN_KENH_DAT,
  NHAN_MON,
  NHAN_TRANG_THAI_LUOT_DAT,
  NHAN_TRANG_THAI_THANH_TOAN,
  type SanItem,
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  dinhDangNgayGioVN,
  dinhDangPhut,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import { createPublicClient } from "@/lib/supabase/public";
import { BookingActionsPanel } from "./booking-actions-panel";
import { HoldCountdown } from "./hold-countdown";

export const metadata: Metadata = {
  title: "Chi tiết lượt đặt sân | Quản lý Sân Thể thao",
  description: "Thông tin xác nhận lượt đặt sân, thời hạn giữ chỗ 10 phút và thanh toán cọc.",
};

const MAU_TRANG_THAI_DAT: Record<TrangThaiLuotDat, string> = {
  cho_coc: "border-amber-200 bg-amber-100 text-amber-900",
  da_xac_nhan: "border-emerald-200 bg-emerald-100 text-emerald-800",
  dang_su_dung: "border-sky-200 bg-sky-100 text-sky-800",
  hoan_thanh: "border-slate-200 bg-slate-100 text-slate-800",
  da_huy: "border-rose-200 bg-rose-100 text-rose-800",
  het_han: "border-slate-300 bg-slate-200 text-slate-700",
  vang_mat: "border-rose-300 bg-rose-100 text-rose-900",
};

const MAU_TRANG_THAI_THANH_TOAN: Record<TrangThaiThanhToan, string> = {
  chua_thu: "border-slate-200 bg-slate-100 text-slate-800",
  thu_mot_phan: "border-amber-200 bg-amber-100 text-amber-900",
  da_thu_du: "border-emerald-200 bg-emerald-100 text-emerald-800",
  cho_hoan: "border-orange-200 bg-orange-100 text-orange-900",
  da_hoan: "border-sky-200 bg-sky-100 text-sky-800",
};

const NHAN_TRANG_THAI_GIAO_DICH: Record<string, string> = {
  thanh_cong: "Thành công",
  cho_xu_ly: "Đang xử lý",
  that_bai: "Thất bại",
};

function HeaderFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-16 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
    />
  );
}

function ChiTietFallback() {
  return (
    <div className="mx-auto max-w-4xl space-y-4" aria-busy="true">
      <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}

async function ChiTietDatSanNoiDung({
  params,
}: {
  readonly params: Promise<{ readonly maDat: string }>;
}) {
  const { maDat } = await params;
  let decodedMaDat: string;
  try {
    decodedMaDat = decodeURIComponent(maDat);
  } catch {
    notFound();
  }
  const nguoiDung = await layNguoiDungHienTai();

  if (!nguoiDung) {
    redirect(`/dang-nhap?redirectTo=${encodeURIComponent(`/dat-san/${decodedMaDat}`)}`);
  }

  const chiTiet = await layChiTietLuotDat(decodedMaDat);
  const initialNowIso = new Date().toISOString();
  const publicClient = createPublicClient();
  const { data: sanHoatDong } = await publicClient
    .from("san")
    .select(
      "id, ma_san, ten_san, loai_mon, suc_chua, vi_tri, trang_thai, dem_ve_sinh_phut, ghi_chu",
    )
    .neq("trang_thai", "bao_tri")
    .order("ma_san", { ascending: true });

  if (!chiTiet) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-white p-6 shadow-xs space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Không tìm thấy lượt đặt sân</h1>
        <p className="text-sm text-slate-600">
          Mã đặt <span className="font-mono font-semibold">{decodedMaDat}</span> không tồn tại hoặc
          tài khoản hiện tại không có quyền xem lượt đặt này.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/lich-trong"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Quay lại lưới lịch trống
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const gioHuyMienPhi = chiTiet.ban_chup_chinh_sach.gio_huy_mien_phi ?? 24;
  const tyLeCoc = chiTiet.ban_chup_chinh_sach.ty_le_coc_toi_thieu ?? 30;
  const laNhanVienQuay =
    nguoiDung.loai === "nhan_vien" &&
    (nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Đầu trang & 2 trạng thái tách biệt (mục 6.4) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              {NHAN_KENH_DAT[chiTiet.kenh_dat]}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Lượt đặt <span className="font-mono text-emerald-700">{chiTiet.ma_dat}</span>
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Tạo lúc: {dinhDangNgayGioVN(chiTiet.created_at)} (Asia/Ho_Chi_Minh)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-medium text-slate-500">Trạng thái lượt đặt</p>
              <span
                data-testid="trang-thai-luot-dat"
                className={`mt-0.5 inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                  MAU_TRANG_THAI_DAT[chiTiet.trang_thai]
                }`}
              >
                {NHAN_TRANG_THAI_LUOT_DAT[chiTiet.trang_thai]}
              </span>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-medium text-slate-500">Trạng thái thanh toán</p>
              <span
                data-testid="trang-thai-thanh-toan"
                className={`mt-0.5 inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                  MAU_TRANG_THAI_THANH_TOAN[chiTiet.trang_thai_thanh_toan]
                }`}
              >
                {NHAN_TRANG_THAI_THANH_TOAN[chiTiet.trang_thai_thanh_toan]}
              </span>
            </div>
          </div>
        </div>

        {chiTiet.het_han_giu_cho ? (
          <HoldCountdown
            hetHanIso={chiTiet.het_han_giu_cho}
            initialNowIso={initialNowIso}
            trangThai={chiTiet.trang_thai}
          />
        ) : null}

        {/* Nút chuyển sang trang Thanh toán thử nghiệm */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {chiTiet.trang_thai === "cho_coc" ||
          chiTiet.trang_thai_thanh_toan === "chua_thu" ||
          chiTiet.trang_thai_thanh_toan === "thu_mot_phan" ? (
            <Link
              href={`/thanh-toan/gia-lap?maDat=${encodeURIComponent(chiTiet.ma_dat)}`}
              className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
            >
              Thanh toán cọc (Thanh toán thử nghiệm) →
            </Link>
          ) : null}

          <Link
            href="/lich-trong"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Xem lưới lịch trống
          </Link>

          {laNhanVienQuay ? (
            <>
              <Link
                href={`/le-tan/hoa-don/${encodeURIComponent(chiTiet.ma_dat)}`}
                className="inline-flex items-center justify-center rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100"
              >
                Hóa đơn gộp &amp; Thu tiền
              </Link>
              <Link
                href="/le-tan/hom-nay"
                className="inline-flex items-center justify-center rounded-xl border border-sky-300 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-800 hover:bg-sky-100"
              >
                Lịch hôm nay
              </Link>
            </>
          ) : (
            <Link
              href="/lich-su-dat-san"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Lịch sử đặt sân của tôi
            </Link>
          )}
        </div>
      </section>

      {chiTiet.san ? (
        <BookingActionsPanel
          luotDatId={chiTiet.id}
          maDat={chiTiet.ma_dat}
          sanHienTaiId={chiTiet.san.id}
          batDauIso={chiTiet.bat_dau}
          ketThucIso={chiTiet.ket_thuc}
          trangThai={chiTiet.trang_thai}
          gioHuyMienPhi={gioHuyMienPhi}
          tienCocYeuCau={chiTiet.tien_coc_yeu_cau}
          danhSachSan={(sanHoatDong ?? []) as readonly SanItem[]}
        />
      ) : null}

      {/* Chi tiết sân, thời gian & tiền */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h2 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-900">
            Thông tin sân &amp; thời gian (GMT+7)
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Sân</dt>
              <dd className="font-semibold text-slate-900 text-right">
                {chiTiet.san ? `${chiTiet.san.ma_san} – ${chiTiet.san.ten_san}` : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Môn thể thao</dt>
              <dd className="font-medium text-slate-900">
                {chiTiet.san ? NHAN_MON[chiTiet.san.loai_mon] : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Vị trí</dt>
              <dd className="font-medium text-slate-900 text-right">
                {chiTiet.san?.vi_tri ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Bắt đầu</dt>
              <dd className="font-semibold text-slate-900">{dinhDangNgayGioVN(chiTiet.bat_dau)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Kết thúc</dt>
              <dd className="font-semibold text-slate-900">
                {dinhDangNgayGioVN(chiTiet.ket_thuc)}
              </dd>
            </div>
            {chiTiet.khach_hang ? (
              <div className="flex justify-between gap-2 border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Khách hàng</dt>
                <dd className="text-right font-medium text-slate-900">
                  {chiTiet.khach_hang.ho_ten} ({chiTiet.khach_hang.ma_khach})
                  {chiTiet.khach_hang.so_dien_thoai ? ` · ${chiTiet.khach_hang.so_dien_thoai}` : ""}
                </dd>
              </div>
            ) : null}
            {chiTiet.ghi_chu ? (
              <div className="border-t border-slate-100 pt-2">
                <dt className="text-xs text-slate-500">Ghi chú</dt>
                <dd className="mt-0.5 text-sm text-slate-800">{chiTiet.ghi_chu}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h2 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-900">
            Chi phí, cọc &amp; bản chụp chính sách
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Tiền sân (theo bản chụp lúc đặt)</dt>
              <dd className="font-bold text-slate-900">{dinhDangTienVnd(chiTiet.tien_san)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Cọc tối thiểu ({tyLeCoc}%)</dt>
              <dd className="font-bold text-emerald-700">
                {dinhDangTienVnd(chiTiet.tien_coc_yeu_cau)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Tổng dự kiến</dt>
              <dd className="font-bold text-slate-900">{dinhDangTienVnd(chiTiet.tong_du_kien)}</dd>
            </div>
          </dl>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-5 text-slate-700 space-y-1">
            <p className="font-semibold text-slate-900">
              Chính sách hủy lưu kèm đơn ({chiTiet.phien_ban_dieu_khoan}):
            </p>
            <p>
              • Hủy trước ≥ <strong>{gioHuyMienPhi} giờ</strong>: hoàn 100% tiền cọc đã thu (phí hủy
              0 đ).
            </p>
            <p>
              • Hủy muộn (&lt; {gioHuyMienPhi} giờ) hoặc vắng mặt: phí hủy{" "}
              <strong>{dinhDangTienVnd(chiTiet.tien_coc_yeu_cau)}</strong>.
            </p>
            <p className="text-slate-500">
              Đã xác nhận điều khoản lúc: {dinhDangNgayGioVN(chiTiet.thoi_diem_xac_nhan_dieu_khoan)}
            </p>
          </div>

          {chiTiet.ban_chup_bang_gia.cac_doan && chiTiet.ban_chup_bang_gia.cac_doan.length > 0 ? (
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Chi tiết đoạn giá đã chụp:</p>
              <ul className="mt-1 space-y-1">
                {chiTiet.ban_chup_bang_gia.cac_doan.map((d, idx) => (
                  <li key={`${d.ma_bang_gia}-${idx}`} className="flex justify-between">
                    <span className="font-mono">
                      {dinhDangPhut(d.tu_phut)}–{dinhDangPhut(d.den_phut)} ({d.ma_bang_gia})
                    </span>
                    <span className="font-medium">{dinhDangTienVnd(d.don_gia_gio)}/giờ</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>

      {/* Lịch sử giao dịch gắn với lượt đặt (nếu có) */}
      {chiTiet.giao_dich_thanh_toan.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            Giao dịch thanh toán đã ghi nhận ({chiTiet.giao_dich_thanh_toan.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Mã giao dịch</th>
                  <th className="px-3 py-2">Số tiền</th>
                  <th className="px-3 py-2">Trạng thái</th>
                  <th className="px-3 py-2">Thời gian (GMT+7)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {chiTiet.giao_dich_thanh_toan.map((gd) => (
                  <tr key={gd.id}>
                    <td className="px-3 py-2 font-mono text-xs font-semibold text-slate-900">
                      {gd.ma_giao_dich}
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-900">
                      {dinhDangTienVnd(gd.so_tien)}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-700">
                      {NHAN_TRANG_THAI_GIAO_DICH[gd.trang_thai] ?? gd.trang_thai}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-600">
                      {dinhDangNgayGioVN(gd.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default function ChiTietDatSanPage({ params }: PageProps<"/dat-san/[maDat]">) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Suspense fallback={<HeaderFallback />}>
        <SiteHeader />
      </Suspense>

      <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<ChiTietFallback />}>
          <ChiTietDatSanNoiDung params={params} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

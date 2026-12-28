import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { layChiTietLuotDat } from "@/lib/dat-san/queries";
import {
  NHAN_KENH_DAT,
  NHAN_MON,
  type SanItem,
  dinhDangNgayGioVN,
  dinhDangPhut,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import {
  nhanTrangThaiGiaoDich,
  nhanTrangThaiLuotDat,
  nhanTrangThaiThanhToan,
} from "@/lib/ui/status-labels";
import { BookingActionsPanel } from "./booking-actions-panel";
import { CustomerRentalDamagePanel, type PhieuThueKhachItem } from "./customer-rental-damage-panel";
import { HoldCountdown } from "./hold-countdown";

export const metadata: Metadata = {
  title: "Chi tiết lượt đặt sân | Fastfield",
  description: "Thông tin xác nhận lượt đặt sân, thời hạn giữ chỗ 10 phút và thanh toán cọc.",
};

function HeaderFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    />
  );
}

function ChiTietFallback() {
  return (
    <div className="mx-auto max-w-4xl space-y-4" aria-busy="true">
      <div className="h-32 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      <div className="h-64 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
    </div>
  );
}

async function ChiTietDatSanNoiDung({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly maDat: string }>;
  readonly searchParams: Promise<{ readonly token?: string }>;
}) {
  const [{ maDat }, sp] = await Promise.all([params, searchParams]);
  const guestToken = typeof sp.token === "string" ? sp.token.trim() : "";
  let decodedMaDat: string;
  try {
    decodedMaDat = decodeURIComponent(maDat);
  } catch {
    notFound();
  }
  const nguoiDung = await layNguoiDungHienTai();

  if (!nguoiDung && !guestToken) {
    redirect(`/dang-nhap?redirectTo=${encodeURIComponent(`/dat-san/${decodedMaDat}`)}`);
  }

  const chiTiet = await layChiTietLuotDat(decodedMaDat, nguoiDung ? undefined : guestToken);
  const laKhachToken = !nguoiDung && Boolean(guestToken);
  const tokenQuery = laKhachToken ? `&token=${encodeURIComponent(guestToken)}` : "";
  const tokenQueryFirst = laKhachToken ? `?token=${encodeURIComponent(guestToken)}` : "";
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
      <Panel className="mx-auto max-w-3xl space-y-4 border-[var(--status-crimson-line)] p-6">
        <h1 className="text-xl font-bold text-[var(--ink-primary)]">Không tìm thấy lượt đặt sân</h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Mã đặt <span className="font-ledger font-semibold">{decodedMaDat}</span> không tồn tại
          hoặc tài khoản hiện tại không có quyền xem lượt đặt này.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/lich-trong" className={buttonClasses({ variant: "forest" })}>
            Quay lại lưới lịch trống
          </Link>
          <Link href="/" className={buttonClasses({ variant: "secondary" })}>
            Về trang chủ
          </Link>
        </div>
      </Panel>
    );
  }

  const gioHuyMienPhi = chiTiet.ban_chup_chinh_sach.gio_huy_mien_phi ?? 24;
  const tyLeCoc = chiTiet.ban_chup_chinh_sach.ty_le_coc_toi_thieu ?? 30;
  const laNhanVienQuay =
    nguoiDung?.loai === "nhan_vien" &&
    (nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam");

  const trangThaiDat = nhanTrangThaiLuotDat(chiTiet.trang_thai);
  const trangThaiThanhToan = nhanTrangThaiThanhToan(chiTiet.trang_thai_thanh_toan);

  let phieuThueKhach: PhieuThueKhachItem[] = [];
  if (nguoiDung?.loai === "khach_hang") {
    const supabase = await createClient();
    const { data: ptRows } = await supabase
      .from("phieu_thue_dung_cu")
      .select(
        "id, ma_phieu_thue, so_luong, tien_coc_dung_cu, trang_thai, hang_hoa:hang_hoa_id(ten_hang)",
      )
      .eq("luot_dat_id", chiTiet.id)
      .order("created_at", { ascending: true });

    phieuThueKhach = (ptRows ?? []).map((p) => {
      const hh = Array.isArray(p.hang_hoa) ? p.hang_hoa[0] : p.hang_hoa;
      return {
        id: p.id,
        ma_phieu_thue: p.ma_phieu_thue,
        ten_hang: (hh as { ten_hang?: string } | null)?.ten_hang ?? "Dụng cụ",
        so_luong: p.so_luong,
        tien_coc_dung_cu: p.tien_coc_dung_cu,
        trang_thai: p.trang_thai,
      };
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Đầu trang & 2 trạng thái tách biệt (mục 6.4) */}
      <Panel className="space-y-4 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--emerald-ink)]">
              {NHAN_KENH_DAT[chiTiet.kenh_dat]}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
                Lượt đặt{" "}
                <span className="font-ledger text-[var(--emerald-ink)]">{chiTiet.ma_dat}</span>
              </h1>
              <CopyButton value={chiTiet.ma_dat} label="Sao chép mã" />
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Tạo lúc: <span className="font-ledger">{dinhDangNgayGioVN(chiTiet.created_at)}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Trạng thái lượt đặt</p>
              <span data-testid="trang-thai-luot-dat" className="mt-0.5 inline-flex">
                <StatusBadge tone={trangThaiDat.tone} dot>
                  {trangThaiDat.label}
                </StatusBadge>
              </span>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Trạng thái thanh toán</p>
              <span data-testid="trang-thai-thanh-toan" className="mt-0.5 inline-flex">
                <StatusBadge tone={trangThaiThanhToan.tone} dot>
                  {trangThaiThanhToan.label}
                </StatusBadge>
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
          {chiTiet.trang_thai === "cho_coc" ? (
            <Link
              href={`/thanh-toan/gia-lap?maDat=${encodeURIComponent(chiTiet.ma_dat)}${tokenQuery}`}
              className={buttonClasses({
                variant: "accent",
                className: "max-w-full whitespace-normal! text-center",
              })}
            >
              {laKhachToken
                ? "Thanh toán 100% (Thanh toán thử nghiệm) →"
                : "Thanh toán cọc (Thanh toán thử nghiệm) →"}
            </Link>
          ) : null}

          <Link href="/lich-trong" className={buttonClasses({ variant: "secondary" })}>
            Xem lưới lịch trống
          </Link>

          {laNhanVienQuay ? (
            <>
              <Link
                href={`/le-tan/hoa-don/${encodeURIComponent(chiTiet.ma_dat)}`}
                className={buttonClasses({ variant: "forest" })}
              >
                Hóa đơn gộp &amp; Thu tiền
              </Link>
              <Link href="/le-tan/hom-nay" className={buttonClasses({ variant: "secondary" })}>
                Lịch hôm nay
              </Link>
            </>
          ) : nguoiDung ? (
            <Link href="/lich-su-dat-san" className={buttonClasses({ variant: "secondary" })}>
              Lịch sử đặt sân của tôi
            </Link>
          ) : (
            <Link
              href={`/dang-ky?hoTen=${encodeURIComponent(chiTiet.khach_hang?.ho_ten ?? "")}&sdt=${encodeURIComponent(chiTiet.khach_hang?.so_dien_thoai ?? "")}&claimToken=${encodeURIComponent(guestToken)}&redirectTo=${encodeURIComponent("/lich-su-dat-san")}`}
              className={buttonClasses({ variant: "forest" })}
            >
              Tạo tài khoản &amp; lưu lịch sử đơn
            </Link>
          )}

          {nguoiDung?.loai === "nhan_vien" &&
          (nguoiDung.vaiTro === "chu_trung_tam" || nguoiDung.vaiTro === "ke_toan") ? (
            <Link
              href={`/quan-ly/nhat-ky?bang=luot_dat&banGhiId=${encodeURIComponent(chiTiet.id)}`}
              className={buttonClasses({ variant: "secondary" })}
            >
              Tra nhật ký thao tác
            </Link>
          ) : null}
        </div>
      </Panel>

      {chiTiet.ma_nhom_dat && chiTiet.luot_cung_nhom.length > 1 ? (
        <Panel className="overflow-hidden border-[var(--emerald-line)]">
          <PanelHeader
            tone="forest"
            title={`Nhóm đặt nhiều khung giờ (${chiTiet.luot_cung_nhom.length} lượt)`}
            description={`Mã nhóm: ${chiTiet.ma_nhom_dat} · Tổng tiền sân ${dinhDangTienVnd(
              chiTiet.luot_cung_nhom.reduce((s, l) => s + l.tien_san, 0),
            )} · Tổng cọc ${dinhDangTienVnd(
              chiTiet.luot_cung_nhom.reduce((s, l) => s + l.tien_coc_yeu_cau, 0),
            )}`}
            action={
              chiTiet.luot_cung_nhom.some((l) => l.trang_thai === "cho_coc") ? (
                <Link
                  href={`/thanh-toan/gia-lap?maDat=${encodeURIComponent(chiTiet.ma_dat)}&nhom=1${tokenQuery}`}
                  className={buttonClasses({ variant: "accent", size: "sm" })}
                >
                  Thanh toán cả nhóm →
                </Link>
              ) : null
            }
          />
          <ul className="divide-y divide-[var(--border-hairline)]">
            {chiTiet.luot_cung_nhom.map((item) => {
              const tt = nhanTrangThaiLuotDat(item.trang_thai);
              const laHienTai = item.ma_dat === chiTiet.ma_dat;
              return (
                <li
                  key={item.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm ${
                    laHienTai ? "bg-[var(--emerald-tint)]/45" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <Link
                      href={`/dat-san/${encodeURIComponent(item.ma_dat)}${tokenQueryFirst}`}
                      className="font-ledger font-bold text-[var(--forest-primary)] hover:underline"
                    >
                      {item.ma_dat}
                    </Link>
                    {laHienTai ? (
                      <span className="ml-2 text-xs font-semibold text-[var(--emerald-ink)]">
                        (Đang xem)
                      </span>
                    ) : null}
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      <span className="font-ledger font-semibold">{item.ma_san}</span> ·{" "}
                      {dinhDangNgayGioVN(item.bat_dau)} – {dinhDangNgayGioVN(item.ket_thuc)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right text-xs">
                      <p className="font-ledger font-bold text-[var(--ink-primary)]">
                        {dinhDangTienVnd(item.tien_san)}
                      </p>
                      <p className="font-ledger text-[var(--ink-muted)]">
                        Cọc: {dinhDangTienVnd(item.tien_coc_yeu_cau)}
                      </p>
                    </div>
                    <StatusBadge tone={tt.tone} dot>
                      {tt.label}
                    </StatusBadge>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      {chiTiet.san && nguoiDung ? (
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
        <Panel className="overflow-hidden">
          <PanelHeader title="Thông tin sân & thời gian" />
          <dl className="space-y-2 p-6 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Sân</dt>
              <dd className="text-right font-semibold text-[var(--ink-primary)]">
                {chiTiet.san ? `${chiTiet.san.ma_san} – ${chiTiet.san.ten_san}` : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Môn thể thao</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {chiTiet.san ? NHAN_MON[chiTiet.san.loai_mon] : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Vị trí</dt>
              <dd className="text-right font-medium text-[var(--ink-primary)]">
                {chiTiet.san?.vi_tri ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Bắt đầu</dt>
              <dd className="font-ledger font-semibold text-[var(--ink-primary)]">
                {dinhDangNgayGioVN(chiTiet.bat_dau)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--ink-muted)]">Kết thúc</dt>
              <dd className="font-ledger font-semibold text-[var(--ink-primary)]">
                {dinhDangNgayGioVN(chiTiet.ket_thuc)}
              </dd>
            </div>
            {chiTiet.khach_hang ? (
              <div className="flex justify-between gap-2 border-t border-[var(--border-hairline)] pt-2">
                <dt className="text-[var(--ink-muted)]">Khách hàng</dt>
                <dd className="text-right font-medium text-[var(--ink-primary)]">
                  {chiTiet.khach_hang.ho_ten} (
                  <span className="font-ledger">{chiTiet.khach_hang.ma_khach}</span>)
                  {chiTiet.khach_hang.so_dien_thoai ? (
                    <span className="font-ledger"> · {chiTiet.khach_hang.so_dien_thoai}</span>
                  ) : null}
                </dd>
              </div>
            ) : null}
            {chiTiet.ghi_chu ? (
              <div className="border-t border-[var(--border-hairline)] pt-2">
                <dt className="text-xs text-[var(--ink-muted)]">Ghi chú</dt>
                <dd className="mt-0.5 text-sm text-[var(--ink-secondary)]">{chiTiet.ghi_chu}</dd>
              </div>
            ) : null}
          </dl>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader title="Chi phí, cọc & bản chụp chính sách" />
          <div className="space-y-4 p-6">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Tiền sân (theo bản chụp lúc đặt)</dt>
                <dd className="font-ledger font-bold text-[var(--ink-primary)]">
                  {dinhDangTienVnd(chiTiet.tien_san)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Cọc tối thiểu ({tyLeCoc}%)</dt>
                <dd className="font-ledger font-bold text-[var(--emerald-ink)]">
                  {dinhDangTienVnd(chiTiet.tien_coc_yeu_cau)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Tổng dự kiến</dt>
                <dd className="font-ledger font-bold text-[var(--ink-primary)]">
                  {dinhDangTienVnd(chiTiet.tong_du_kien)}
                </dd>
              </div>
            </dl>

            <div className="space-y-1 border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 text-xs leading-5 text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--ink-primary)]">Chính sách hủy lưu kèm đơn:</p>
              <p>
                • Hủy trước ≥ <strong>{gioHuyMienPhi} giờ</strong>: hoàn 100% tiền cọc đã thu (phí
                hủy 0 đ).
              </p>
              <p>
                • Hủy muộn (&lt; {gioHuyMienPhi} giờ) hoặc vắng mặt: phí hủy{" "}
                <strong className="font-ledger">{dinhDangTienVnd(chiTiet.tien_coc_yeu_cau)}</strong>
                .
              </p>
              <p className="text-[var(--ink-muted)]">
                Đã xác nhận điều khoản lúc:{" "}
                <span className="font-ledger">
                  {dinhDangNgayGioVN(chiTiet.thoi_diem_xac_nhan_dieu_khoan)}
                </span>
              </p>
            </div>

            {chiTiet.ban_chup_bang_gia.cac_doan && chiTiet.ban_chup_bang_gia.cac_doan.length > 0 ? (
              <div className="text-xs text-[var(--ink-secondary)]">
                <p className="font-semibold text-[var(--ink-primary)]">
                  Chi tiết đoạn giá đã chụp:
                </p>
                <ul className="mt-1 space-y-1">
                  {chiTiet.ban_chup_bang_gia.cac_doan.map((d, idx) => (
                    <li key={`${d.ma_bang_gia}-${idx}`} className="flex justify-between">
                      <span className="font-ledger">
                        {dinhDangPhut(d.tu_phut)}–{dinhDangPhut(d.den_phut)} ({d.ma_bang_gia})
                      </span>
                      <span className="font-ledger font-medium">
                        {dinhDangTienVnd(d.don_gia_gio)}/giờ
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Panel>
      </div>

      {/* Dụng cụ thuê kèm lượt đặt (khách hàng có thể báo hư hỏng / mất) */}
      {nguoiDung?.loai === "khach_hang" && phieuThueKhach.length > 0 ? (
        <CustomerRentalDamagePanel maDat={chiTiet.ma_dat} phieuThue={phieuThueKhach} />
      ) : null}

      {/* Lịch sử giao dịch gắn với lượt đặt (nếu có) */}
      {chiTiet.giao_dich_thanh_toan.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader
            title={`Giao dịch thanh toán đã ghi nhận (${chiTiet.giao_dich_thanh_toan.length})`}
          />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-2.5">Mã giao dịch</th>
                  <th className="px-4 py-2.5">Số tiền</th>
                  <th className="px-4 py-2.5">Trạng thái</th>
                  <th className="px-4 py-2.5">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {chiTiet.giao_dich_thanh_toan.map((gd) => {
                  const gdBadge = nhanTrangThaiGiaoDich(gd.trang_thai);
                  return (
                    <tr key={gd.id}>
                      <td className="px-4 py-2.5 font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                        {gd.ma_giao_dich}
                      </td>
                      <td className="px-4 py-2.5 font-ledger font-semibold text-[var(--ink-primary)]">
                        {dinhDangTienVnd(gd.so_tien)}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        <StatusBadge tone={gdBadge.tone}>{gdBadge.label}</StatusBadge>
                      </td>
                      <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)]">
                        {dinhDangNgayGioVN(gd.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

export default function ChiTietDatSanPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly maDat: string }>;
  readonly searchParams: Promise<{ readonly token?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Suspense fallback={<HeaderFallback />}>
        <SiteHeader />
      </Suspense>

      <main id="main-content" className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<ChiTietFallback />}>
          <ChiTietDatSanNoiDung params={params} searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

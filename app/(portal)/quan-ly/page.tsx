import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { IconArrowRight } from "@/components/ui/icons";
import { MetricStrip, Panel, PanelHeader, type MetricItem } from "@/components/ui/panel";
import {
  NHAN_VAI_TRO,
  VAI_TRO_NHAN_VIEN,
  layMenuTheoVaiTro,
  yeuCauVaiTro,
} from "@/lib/auth/session";
import { dinhDangNgayVN, layNgayHienTaiVN } from "@/lib/dat-san/types";
import { layDuLieuDashboardTheoVaiTro } from "@/lib/quan-ly/dashboard-queries";

export const metadata: Metadata = {
  title: "Cổng nhân viên | Fastfield",
};

async function QuanLyNoiDung() {
  const nguoiDung = await yeuCauVaiTro(VAI_TRO_NHAN_VIEN);
  const [menu, dashboard] = await Promise.all([
    Promise.resolve(layMenuTheoVaiTro(nguoiDung.vaiTro).filter((m) => m.href !== "/quan-ly")),
    layDuLieuDashboardTheoVaiTro(nguoiDung.vaiTro),
  ]);

  const homNay = dinhDangNgayVN(layNgayHienTaiVN());
  const metricItems: readonly MetricItem[] = dashboard.metrics.map((m) => ({
    label: m.label,
    value: m.value,
    detail: m.detail,
    accent: m.accent,
    href: m.href,
  }));

  const coDatTaiQuay = nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam";
  const leTanChuaMoCa = nguoiDung.vaiTro === "le_tan" && dashboard.coCaDangMo === false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="emerald">{NHAN_VAI_TRO[nguoiDung.vaiTro]}</StatusBadge>
            <span className="font-ledger text-xs text-[var(--ink-muted)]">Ngày {homNay}</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[28px]">
            {dashboard.tieuDeChinh}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ink-secondary)]">
            {dashboard.moTaVaiTro}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {leTanChuaMoCa ? (
            <Link
              href="/le-tan/ca-lam"
              className={buttonClasses({ variant: "forest", size: "md" })}
            >
              Mở ca ngay
            </Link>
          ) : null}
          {coDatTaiQuay ? (
            <Link
              href="/le-tan/dat-ho"
              className={buttonClasses({ variant: "accent", size: "md" })}
            >
              Đặt sân tại quầy
            </Link>
          ) : null}
          <Link
            href={dashboard.linkTatCa}
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            {dashboard.nhanLinkTatCa}
          </Link>
        </div>
      </div>

      {leTanChuaMoCa ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-sm font-bold text-[var(--status-amber)]">
              Bạn chưa mở ca làm hiện tại
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Vui lòng mở ca làm trước khi thực hiện đặt sân tại quầy, check-in/check-out, thu tiền
              hoặc tạo lịch lặp lại.
            </p>
          </div>
          <Link
            href="/le-tan/ca-lam"
            className={buttonClasses({ variant: "forest", size: "sm", className: "shrink-0" })}
          >
            Đi tới Mở ca →
          </Link>
        </div>
      ) : null}

      {dashboard.loiTaiDuLieu ? (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-4 py-3 text-xs text-[var(--status-amber)]"
        >
          Chưa tải đủ dữ liệu trực tiếp: {dashboard.loiTaiDuLieu}
        </div>
      ) : null}

      <MetricStrip items={metricItems} tone="surface" columns={4} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Panel className="overflow-hidden lg:col-span-7">
          <PanelHeader
            title={dashboard.tieuDeDanhSach}
            action={
              <Link
                href={dashboard.linkTatCa}
                className="text-xs font-semibold text-[var(--forest-primary)] hover:underline"
              >
                {dashboard.nhanLinkTatCa}
              </Link>
            }
          />
          {dashboard.nhiemVuUuTien.length === 0 ? (
            <p className="px-5 py-8 text-sm text-[var(--ink-muted)]">
              Chưa có mục cần xử lý ưu tiên trong ngày.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {dashboard.nhiemVuUuTien.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--bg-canvas)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                        {item.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge tone={item.tone}>{item.badge}</StatusBadge>
                      <IconArrowRight size={14} className="text-[var(--ink-muted)]" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="overflow-hidden lg:col-span-5">
          <PanelHeader
            title="Lối tắt phân hệ được cấp"
            description={`${menu.length} phân hệ thuộc quyền ${NHAN_VAI_TRO[nguoiDung.vaiTro]}`}
          />
          <div className="grid grid-cols-1 gap-px bg-[var(--border-hairline)] sm:grid-cols-2 lg:grid-cols-1">
            {menu.map((muc) => (
              <Link
                key={muc.href}
                href={muc.href}
                className="flex items-center justify-between gap-2 bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-canvas)] hover:text-[var(--forest-primary)]"
              >
                <span className="truncate">{muc.nhan}</span>
                <IconArrowRight size={14} className="shrink-0 text-[var(--ink-muted)]" />
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default function QuanLyPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-busy="true">
          <div className="h-16 animate-pulse rounded-[var(--radius-panel)] bg-[var(--bg-surface)]" />
          <div className="h-24 animate-pulse rounded-[var(--radius-panel)] bg-[var(--bg-surface)]" />
          <div className="h-64 animate-pulse rounded-[var(--radius-panel)] bg-[var(--bg-surface)]" />
        </div>
      }
    >
      <QuanLyNoiDung />
    </Suspense>
  );
}

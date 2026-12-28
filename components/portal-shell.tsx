import Link from "next/link";
import type { ReactNode } from "react";
import { PortalLogoutButton } from "@/components/portal-logout-button";
import {
  PortalBreadcrumb,
  PortalDesktopNav,
  PortalMobileMenu,
} from "@/components/portal-nav-client";
import { ThongBaoNoiBoBell } from "@/components/thong-bao-noi-bo-bell";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { BrandMark } from "@/components/ui/brand-mark";
import { IconArrowLeft } from "@/components/ui/icons";
import { NHAN_VAI_TRO, layMenuTheoVaiTro, type VaiTroNhanVien } from "@/lib/auth/session";
import { kiemTraCoCaDangMo } from "@/lib/ca-lam/guards";

interface PortalShellProps {
  readonly nguoiDung: {
    readonly hoTen: string;
    readonly email: string;
    readonly vaiTro: VaiTroNhanVien;
  };
  readonly tieuDe?: string;
  readonly duongDanHienTai?: string;
  readonly children: ReactNode;
}

const TONE_VAI_TRO: Record<VaiTroNhanVien, BadgeTone> = {
  chu_trung_tam: "emerald",
  le_tan: "cobalt",
  ke_toan: "amber",
  quan_ly_vat_tu: "plum",
  nhan_vien_ve_sinh: "teal",
};

export async function PortalShell({
  nguoiDung,
  tieuDe = "Cổng nhân viên",
  duongDanHienTai,
  children,
}: PortalShellProps) {
  const menu = layMenuTheoVaiTro(nguoiDung.vaiTro);
  const nhanVaiTro = NHAN_VAI_TRO[nguoiDung.vaiTro];
  const toneVaiTro = TONE_VAI_TRO[nguoiDung.vaiTro];
  const coCaDangMo = await kiemTraCoCaDangMo(nguoiDung.vaiTro);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-control)] focus:bg-[var(--forest-primary)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--bg-surface)]"
      >
        Bỏ qua điều hướng, đi tới nội dung chính
      </a>
      {/* Architectural Deep Forest Navigation Rail (Desktop) */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col border-r border-[var(--forest-deep)] bg-[var(--forest-primary)] text-[var(--forest-text)]">
        <div className="flex h-16 items-center border-b border-white/12 px-5">
          <Link href="/quan-ly" className="focus-visible:outline-2 rounded-[var(--radius-control)]">
            <BrandMark tone="dark" subtitle="Cổng vận hành" compact />
          </Link>
        </div>

        <PortalDesktopNav menu={menu} duongDanHienTai={duongDanHienTai} />

        <div className="border-t border-white/12 p-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-xs font-medium text-[var(--forest-muted)] transition-colors hover:bg-white/8 hover:text-[var(--bg-surface)]"
          >
            <IconArrowLeft size={14} />
            <span>Về trang công khai</span>
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/quan-ly" className="md:hidden shrink-0">
              <BrandMark tone="light" compact labelClassName="max-[390px]:sr-only" />
            </Link>
            <PortalBreadcrumb
              menu={menu}
              fallbackTieuDe={tieuDe}
              duongDanHienTai={duongDanHienTai}
            />
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <ThongBaoNoiBoBell vaiTro={nguoiDung.vaiTro} />

            <div className="hidden md:flex items-center gap-2.5 border-l border-[var(--border-hairline)] pl-3">
              <div className="text-right leading-tight">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">{nguoiDung.hoTen}</p>
                {nguoiDung.email ? (
                  <p className="font-ledger text-xs text-[var(--ink-muted)]">{nguoiDung.email}</p>
                ) : null}
              </div>
              <StatusBadge tone={toneVaiTro}>{nhanVaiTro}</StatusBadge>
            </div>

            <PortalLogoutButton coCaDangMo={coCaDangMo} className="hidden md:block" />

            <PortalMobileMenu
              menu={menu}
              duongDanHienTai={duongDanHienTai}
              hoTen={nguoiDung.hoTen}
              email={nguoiDung.email}
              nhanVaiTro={nhanVaiTro}
              toneVaiTro={toneVaiTro}
              coCaDangMo={coCaDangMo}
            />
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

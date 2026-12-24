"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import {
  IconAlert,
  IconArrowLeft,
  IconCalendarGrid,
  IconClock,
  IconClose,
  IconCourt,
  IconDesk,
  IconInventory,
  IconLedger,
  IconMenu,
  IconShieldUsers,
  IconSparkClean,
  IconTag,
  IconTrophy,
  IconWrench,
} from "@/components/ui/icons";

export interface MucMenuPortal {
  readonly href: string;
  readonly nhan: string;
}

function layIconChoMenu(href: string) {
  if (href === "/quan-ly") return <IconDesk size={16} />;
  if (href.startsWith("/le-tan/dat-ho") || href.startsWith("/le-tan/lich-lap-lai"))
    return <IconCalendarGrid size={16} />;
  if (href.startsWith("/le-tan")) return <IconClock size={16} />;
  if (href.startsWith("/ke-toan") || href.includes("hoan-tien")) return <IconLedger size={16} />;
  if (href.startsWith("/vat-tu")) return <IconInventory size={16} />;
  if (href.startsWith("/ve-sinh")) return <IconSparkClean size={16} />;
  if (href.startsWith("/su-co")) return <IconAlert size={16} />;
  if (href.includes("/san")) return <IconCourt size={16} />;
  if (href.includes("/bang-gia") || href.includes("/khuyen-mai")) return <IconTag size={16} />;
  if (href.includes("/gio-mo-cua")) return <IconClock size={16} />;
  if (href.includes("/nhan-vien")) return <IconShieldUsers size={16} />;
  if (href.includes("/bao-tri")) return <IconWrench size={16} />;
  if (href.includes("/giai-dau")) return <IconTrophy size={16} />;
  return <IconDesk size={16} />;
}

function layNhomChoMuc(href: string): string {
  if (href === "/quan-ly") return "Tổng quan";
  if (href.startsWith("/le-tan")) return "Vận hành ngày";
  if (href.startsWith("/ke-toan") || href.includes("hoan-tien")) return "Tài chính & Báo cáo";
  if (
    href.startsWith("/vat-tu") ||
    href.startsWith("/ve-sinh") ||
    href.startsWith("/su-co") ||
    href.includes("/bao-tri")
  ) {
    return "Cơ sở vật chất & Kho";
  }
  return "Quản trị hệ thống";
}

const THU_TU_NHOM = [
  "Tổng quan",
  "Vận hành ngày",
  "Tài chính & Báo cáo",
  "Cơ sở vật chất & Kho",
  "Quản trị hệ thống",
] as const;

export function timMucDangChon(
  pathname: string,
  menu: readonly MucMenuPortal[],
  duongDanHienTai?: string,
): string | undefined {
  let ungVien = "";
  for (const muc of menu) {
    if (pathname === muc.href || pathname.startsWith(`${muc.href}/`)) {
      if (muc.href.length > ungVien.length) {
        ungVien = muc.href;
      }
    }
  }
  return ungVien || duongDanHienTai;
}

export function PortalDesktopNav({
  menu,
  duongDanHienTai,
}: {
  readonly menu: readonly MucMenuPortal[];
  readonly duongDanHienTai?: string;
}) {
  const pathname = usePathname();
  const [tuKhoaLoc, setTuKhoaLoc] = useState("");
  const activeHref = useMemo(
    () => timMucDangChon(pathname, menu, duongDanHienTai),
    [duongDanHienTai, menu, pathname],
  );

  const cacNhom = useMemo(() => {
    const tuKhoa = tuKhoaLoc.trim().toLowerCase();
    const daLoc = tuKhoa ? menu.filter((m) => m.nhan.toLowerCase().includes(tuKhoa)) : menu;

    const map = new Map<string, MucMenuPortal[]>();
    for (const muc of daLoc) {
      const nhom = layNhomChoMuc(muc.href);
      const list = map.get(nhom) ?? [];
      list.push(muc);
      map.set(nhom, list);
    }

    return THU_TU_NHOM.filter((n) => (map.get(n)?.length ?? 0) > 0).map((nhom) => ({
      nhom,
      items: map.get(nhom)!,
    }));
  }, [menu, tuKhoaLoc]);

  return (
    <nav aria-label="Điều hướng cổng nhân viên" className="flex-1 overflow-y-auto px-3 py-4">
      {menu.length > 6 ? (
        <div className="mb-3 px-1">
          <label htmlFor="loc-menu-portal" className="sr-only">
            Tìm nhanh phân hệ
          </label>
          <input
            id="loc-menu-portal"
            type="search"
            value={tuKhoaLoc}
            onChange={(e) => setTuKhoaLoc(e.target.value)}
            placeholder="Tìm nhanh phân hệ..."
            className="w-full rounded-[var(--radius-control)] border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs text-[var(--bg-surface)] placeholder:text-[var(--forest-muted)] focus:border-[var(--emerald-bright)] focus:outline-none"
          />
        </div>
      ) : null}

      {cacNhom.length === 0 ? (
        <p className="px-3 py-2 text-xs text-[var(--forest-muted)]">
          Không tìm thấy phân hệ phù hợp.
        </p>
      ) : (
        <div className="space-y-4">
          {cacNhom.map(({ nhom, items }) => (
            <div key={nhom}>
              <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--forest-muted)]">
                {nhom}
              </p>
              <ul className="flex flex-col gap-0.5">
                {items.map((muc) => {
                  const dangChon = activeHref === muc.href;
                  return (
                    <li key={muc.href}>
                      <Link
                        href={muc.href}
                        aria-current={dangChon ? "page" : undefined}
                        className={`flex items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                          dangChon
                            ? "bg-[var(--forest-elevated)] text-[var(--bg-surface)] font-semibold ring-1 ring-inset ring-[var(--emerald-bright)]/40"
                            : "text-[var(--forest-text)] hover:bg-white/8 hover:text-[var(--bg-surface)]"
                        }`}
                      >
                        <span
                          className={
                            dangChon
                              ? "text-[var(--emerald-highlight)] shrink-0"
                              : "text-[var(--forest-muted)] shrink-0"
                          }
                        >
                          {layIconChoMenu(muc.href)}
                        </span>
                        <span className="truncate">{muc.nhan}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </nav>
  );
}

export function PortalBreadcrumb({
  menu,
  fallbackTieuDe,
  duongDanHienTai,
}: {
  readonly menu: readonly MucMenuPortal[];
  readonly fallbackTieuDe: string;
  readonly duongDanHienTai?: string;
}) {
  const pathname = usePathname();
  const activeHref = useMemo(
    () => timMucDangChon(pathname, menu, duongDanHienTai),
    [duongDanHienTai, menu, pathname],
  );
  const mucHienTai = menu.find((m) => m.href === activeHref);
  const tieuDe = mucHienTai?.nhan ?? fallbackTieuDe;

  return (
    <nav aria-label="Vị trí trang" className="hidden md:flex items-center gap-2 min-w-0">
      <Link
        href="/quan-ly"
        className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] hover:text-[var(--forest-primary)] whitespace-nowrap"
      >
        Trung tâm SE100
      </Link>
      <span aria-hidden="true" className="text-[var(--border-control)]">
        /
      </span>
      <span className="truncate text-sm font-semibold text-[var(--ink-primary)]">{tieuDe}</span>
    </nav>
  );
}

export function PortalMobileMenu({
  menu,
  duongDanHienTai,
  hoTen,
  email,
  nhanVaiTro,
  toneVaiTro,
}: {
  readonly menu: readonly MucMenuPortal[];
  readonly duongDanHienTai?: string;
  readonly hoTen: string;
  readonly email: string;
  readonly nhanVaiTro: string;
  readonly toneVaiTro: BadgeTone;
}) {
  const pathname = usePathname();
  const [openedPathname, setOpenedPathname] = useState<string | null>(null);
  const moMenu = openedPathname === pathname;
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prevOpenRef = useRef(false);

  const activeHref = useMemo(
    () => timMucDangChon(pathname, menu, duongDanHienTai),
    [duongDanHienTai, menu, pathname],
  );

  // Đóng bằng phím Esc, click ngoài vùng menu, và trả focus về nút mở
  useEffect(() => {
    if (!moMenu) {
      if (prevOpenRef.current) {
        buttonRef.current?.focus();
      }
      prevOpenRef.current = false;
      return;
    }
    prevOpenRef.current = true;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenedPathname(null);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenedPathname(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [moMenu]);

  return (
    <div ref={containerRef} className="relative md:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpenedPathname((prev) => (prev === pathname ? null : pathname))}
        aria-expanded={moMenu}
        aria-controls="portal-mobile-nav-drawer"
        aria-label={moMenu ? "Đóng menu cổng nhân viên" : "Mở menu cổng nhân viên"}
        className="inline-flex min-h-10 items-center gap-1.5 cursor-pointer rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
      >
        {moMenu ? <IconClose size={16} /> : <IconMenu size={16} />}
        <span>Menu</span>
      </button>

      {moMenu ? (
        <div
          id="portal-mobile-nav-drawer"
          style={{ boxShadow: "var(--shadow-overlay)" }}
          className="absolute right-0 mt-2 w-72 rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 z-50"
        >
          <div className="mb-3 border-b border-[var(--border-hairline)] pb-3">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">{hoTen}</p>
            {email ? (
              <p className="font-ledger text-xs text-[var(--ink-muted)] truncate">{email}</p>
            ) : null}
            <div className="mt-2">
              <StatusBadge tone={toneVaiTro}>{nhanVaiTro}</StatusBadge>
            </div>
          </div>

          <nav
            aria-label="Điều hướng di động"
            className="flex flex-col gap-0.5 max-h-80 overflow-y-auto"
          >
            {menu.map((muc) => {
              const dangChon = activeHref === muc.href;
              return (
                <Link
                  key={muc.href}
                  href={muc.href}
                  onClick={() => setOpenedPathname(null)}
                  aria-current={dangChon ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium ${
                    dangChon
                      ? "bg-[var(--emerald-tint)] text-[var(--forest-primary)] font-semibold"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span className="shrink-0 opacity-80">{layIconChoMenu(muc.href)}</span>
                  <span>{muc.nhan}</span>
                </Link>
              );
            })}
            <Link
              href="/"
              onClick={() => setOpenedPathname(null)}
              className="mt-1 flex items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-sm text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
            >
              <IconArrowLeft size={14} />
              <span>Trang công khai</span>
            </Link>
          </nav>

          <form
            action="/dang-xuat"
            method="post"
            className="mt-3 border-t border-[var(--border-hairline)] pt-3"
          >
            <button
              type="submit"
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className: "w-full",
              })}
            >
              Đăng xuất
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

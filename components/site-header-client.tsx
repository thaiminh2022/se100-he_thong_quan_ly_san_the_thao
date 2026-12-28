"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconClose, IconMenu } from "@/components/ui/icons";

export interface ThongTinHeaderNguoiDung {
  readonly loai: "khach_hang" | "nhan_vien";
  readonly hoTen: string;
  readonly nhanVaiTro?: string;
}

interface NavItem {
  readonly href: string;
  readonly label: string;
}

const NAV_CHINH: readonly NavItem[] = [
  { href: "/lich-trong", label: "Lịch trống" },
  { href: "/san", label: "Sân thể thao" },
  { href: "/bang-gia", label: "Bảng giá" },
  { href: "/giai-dau", label: "Giải đấu" },
  { href: "/tra-cuu", label: "Tra cứu đơn" },
  { href: "/gioi-thieu", label: "Giới thiệu" },
];

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeaderClient({
  nguoiDung,
}: {
  readonly nguoiDung: ThongTinHeaderNguoiDung | null;
}) {
  const pathname = usePathname();
  const [openedPathname, setOpenedPathname] = useState<string | null>(null);
  const mobileOpen = openedPathname === pathname;
  const headerRef = useRef<HTMLElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const logoutFormRef = useRef<HTMLFormElement>(null);
  const [moXacNhanDangXuat, setMoXacNhanDangXuat] = useState(false);
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (!mobileOpen) {
      if (prevOpenRef.current) {
        toggleBtnRef.current?.focus();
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
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenedPathname(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [mobileOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 text-[var(--ink-primary)] backdrop-blur-sm"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={() => setOpenedPathname(null)}
          aria-label="Fastfield – Trang chủ"
          className="shrink-0 rounded-[var(--radius-control)] focus-visible:outline-2"
        >
          <BrandMark tone="light" />
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
          {NAV_CHINH.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                  active
                    ? "bg-[var(--emerald-tint)] text-[var(--forest-primary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex shrink-0">
          {nguoiDung?.loai === "khach_hang" ? (
            <>
              <Link
                href="/lich-su-dat-san"
                aria-current={isActiveRoute(pathname, "/lich-su-dat-san") ? "page" : undefined}
                className={`rounded-[var(--radius-control)] px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                  isActiveRoute(pathname, "/lich-su-dat-san")
                    ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Lịch sử đặt
              </Link>
              <Link
                href="/su-co"
                aria-current={isActiveRoute(pathname, "/su-co") ? "page" : undefined}
                className={`hidden xl:inline-block rounded-[var(--radius-control)] px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                  isActiveRoute(pathname, "/su-co")
                    ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Báo sự cố
              </Link>
              <Link
                href="/tai-khoan"
                aria-current={isActiveRoute(pathname, "/tai-khoan") ? "page" : undefined}
                className={`rounded-[var(--radius-control)] px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                  isActiveRoute(pathname, "/tai-khoan")
                    ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {nguoiDung.hoTen}
              </Link>
              <button
                type="button"
                onClick={() => setMoXacNhanDangXuat(true)}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Đăng xuất
              </button>
            </>
          ) : nguoiDung?.loai === "nhan_vien" ? (
            <>
              <span className="text-xs font-medium text-[var(--ink-muted)] whitespace-nowrap">
                {nguoiDung.hoTen}
                {nguoiDung.nhanVaiTro ? ` · ${nguoiDung.nhanVaiTro}` : ""}
              </span>
              <Link
                href="/quan-ly"
                aria-current={isActiveRoute(pathname, "/quan-ly") ? "page" : undefined}
                className={buttonClasses({ variant: "forest", size: "sm" })}
              >
                Cổng nhân viên
              </Link>
              <button
                type="button"
                onClick={() => setMoXacNhanDangXuat(true)}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                href="/dang-nhap"
                aria-current={isActiveRoute(pathname, "/dang-nhap") ? "page" : undefined}
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Đăng nhập
              </Link>
              <Link
                href="/dang-ky"
                aria-current={isActiveRoute(pathname, "/dang-ky") ? "page" : undefined}
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>

        <button
          ref={toggleBtnRef}
          type="button"
          onClick={() => setOpenedPathname((prev) => (prev === pathname ? null : pathname))}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)] lg:hidden cursor-pointer"
        >
          {mobileOpen ? <IconClose size={20} /> : <IconMenu size={20} />}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-nav-menu"
          className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-3 pb-5 lg:hidden"
        >
          <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Khám phá &amp; Đặt sân
          </p>
          <nav aria-label="Điều hướng di động" className="flex flex-col gap-1">
            {NAV_CHINH.map((item) => {
              const active = isActiveRoute(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenedPathname(null)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--emerald-tint)] text-[var(--forest-primary)] font-semibold"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
            <p className="px-1 pb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {nguoiDung ? "Tài khoản đang đăng nhập" : "Tài khoản & Hỗ trợ"}
            </p>
            {nguoiDung?.loai === "khach_hang" ? (
              <div className="flex flex-col gap-2">
                <Link
                  href="/lich-su-dat-san"
                  onClick={() => setOpenedPathname(null)}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "md",
                    className: "w-full",
                  })}
                >
                  Lịch sử đặt sân
                </Link>
                <Link
                  href="/su-co"
                  onClick={() => setOpenedPathname(null)}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "md",
                    className: "w-full",
                  })}
                >
                  Báo sự cố
                </Link>
                <Link
                  href="/tai-khoan"
                  onClick={() => setOpenedPathname(null)}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "md",
                    className: "w-full",
                  })}
                >
                  Tài khoản ({nguoiDung.hoTen})
                </Link>
                <button
                  type="button"
                  onClick={() => setMoXacNhanDangXuat(true)}
                  className={buttonClasses({
                    variant: "ghost",
                    size: "md",
                    className: "w-full",
                  })}
                >
                  Đăng xuất
                </button>
              </div>
            ) : nguoiDung?.loai === "nhan_vien" ? (
              <div className="flex flex-col gap-2">
                <Link
                  href="/quan-ly"
                  onClick={() => setOpenedPathname(null)}
                  className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
                >
                  Mở Cổng nhân viên
                </Link>
                <button
                  type="button"
                  onClick={() => setMoXacNhanDangXuat(true)}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "md",
                    className: "w-full",
                  })}
                >
                  Đăng xuất ({nguoiDung.hoTen})
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Link
                  href="/dang-nhap"
                  onClick={() => setOpenedPathname(null)}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "md",
                    className: "w-full",
                  })}
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/dang-ky"
                  onClick={() => setOpenedPathname(null)}
                  className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
      <form ref={logoutFormRef} action="/dang-xuat" method="post" className="hidden" />

      <ConfirmDialog
        open={moXacNhanDangXuat}
        title="Xác nhận đăng xuất"
        description="Bạn chắc chắn muốn đăng xuất khỏi tài khoản hiện tại?"
        confirmLabel="Đăng xuất"
        cancelLabel="Hủy"
        tone="danger"
        onConfirm={() => {
          setMoXacNhanDangXuat(false);
          logoutFormRef.current?.requestSubmit();
        }}
        onCancel={() => setMoXacNhanDangXuat(false)}
      />
    </header>
  );
}

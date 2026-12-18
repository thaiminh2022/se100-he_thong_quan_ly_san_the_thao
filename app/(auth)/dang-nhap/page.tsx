import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Panel } from "@/components/ui/panel";
import { chuanHoaDuongDanAnToan } from "@/lib/dat-san/booking-url";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Đăng nhập | Quản lý Sân Thể thao",
};

async function DangNhapNoiDung({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = chuanHoaDuongDanAnToan(params.redirectTo);

  return <LoginForm redirectTo={redirectTo} />;
}

export default function DangNhapPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  return (
    <main
      id="main-content"
      className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center px-4 py-10"
    >
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <Link href="/" className="rounded-[var(--radius-control)] focus-visible:outline-2">
            <BrandMark tone="light" />
          </Link>
        </div>

        <Panel className="p-6 sm:p-8">
          <div className="mb-6 border-b border-[var(--border-hairline)] pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
              Trung tâm Thể thao SE100
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              Đăng nhập
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Đăng nhập bằng tài khoản khách hàng hoặc tài khoản nhân viên trung tâm.
            </p>
          </div>

          <Suspense
            fallback={<div className="text-sm text-[var(--ink-muted)]">Đang tải biểu mẫu...</div>}
          >
            <DangNhapNoiDung searchParams={searchParams} />
          </Suspense>
        </Panel>
      </div>
    </main>
  );
}

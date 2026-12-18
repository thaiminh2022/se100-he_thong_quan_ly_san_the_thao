import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Panel } from "@/components/ui/panel";
import { chuanHoaDuongDanAnToan } from "@/lib/dat-san/booking-url";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản | Quản lý Sân Thể thao",
};

async function DangKyNoiDung({ searchParams }: { searchParams: Promise<{ redirectTo?: string }> }) {
  const params = await searchParams;
  const redirectTo = chuanHoaDuongDanAnToan(params.redirectTo);
  return <SignupForm redirectTo={redirectTo} />;
}

export default function DangKyPage({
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
              Đăng ký khách hàng
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Tạo tài khoản để đặt sân trực tuyến và theo dõi trạng thái thanh toán.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="h-64 animate-pulse rounded-[var(--radius-control)] bg-[var(--bg-subtle)]" />
            }
          >
            <DangKyNoiDung searchParams={searchParams} />
          </Suspense>
        </Panel>
      </div>
    </main>
  );
}

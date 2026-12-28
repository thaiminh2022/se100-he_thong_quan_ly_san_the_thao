import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Panel } from "@/components/ui/panel";
import { chuanHoaDuongDanAnToan } from "@/lib/dat-san/booking-url";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Đăng nhập | Fastfield",
};

async function DangNhapNoiDung({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const redirectTo = chuanHoaDuongDanAnToan(params.redirectTo);
  const initialEmail = cookieStore.get("ff_remembered_email")?.value ?? "";

  return <LoginForm redirectTo={redirectTo} initialEmail={initialEmail} />;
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
      <div className="w-full max-w-md space-y-5 lg:max-w-4xl">
        <div className="flex justify-center">
          <Link href="/" className="rounded-[var(--radius-control)] focus-visible:outline-2">
            <BrandMark tone="light" size="lg" />
          </Link>
        </div>

        <Panel className="overflow-hidden lg:grid lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-6">
            <div className="mb-6 border-b border-[var(--border-hairline)] pb-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
                Fastfield
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                Đăng nhập
              </h1>
            </div>

            <Suspense
              fallback={<div className="text-sm text-[var(--ink-muted)]">Đang tải biểu mẫu…</div>}
            >
              <DangNhapNoiDung searchParams={searchParams} />
            </Suspense>
          </div>

          <div className="relative hidden lg:col-span-6 lg:block bg-[var(--forest-primary)]">
            <Image
              src="/images/auth-login.webp"
              alt="Người chơi sẵn sàng ra sân tại Fastfield"
              fill
              priority
              unoptimized
              className="object-cover object-[42%_center]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--forest-primary)]/90 via-[var(--forest-primary)]/20 to-transparent" />
            <div className="absolute inset-x-6 bottom-6 space-y-1 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-highlight)]">
                Nhanh chóng · Thân thiện · Tin cậy
              </p>
              <p className="text-base font-bold leading-snug">
                Đặt sân trực tuyến theo giờ thực tế, giữ chỗ tức thì không trùng lịch.
              </p>
            </div>
          </div>
        </Panel>
      </div>
    </main>
  );
}

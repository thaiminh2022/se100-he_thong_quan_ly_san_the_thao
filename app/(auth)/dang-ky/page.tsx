import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Panel } from "@/components/ui/panel";
import { chuanHoaDuongDanAnToan } from "@/lib/dat-san/booking-url";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản | Fastfield",
};

async function DangKyNoiDung({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; hoTen?: string; sdt?: string; claimToken?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = chuanHoaDuongDanAnToan(params.redirectTo);
  return (
    <SignupForm
      redirectTo={redirectTo}
      initialHoTen={typeof params.hoTen === "string" ? params.hoTen : undefined}
      initialSoDienThoai={typeof params.sdt === "string" ? params.sdt : undefined}
      claimToken={typeof params.claimToken === "string" ? params.claimToken : undefined}
    />
  );
}

export default function DangKyPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; hoTen?: string; sdt?: string; claimToken?: string }>;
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
          </div>

          <div className="relative hidden lg:col-span-6 lg:block bg-[var(--forest-primary)]">
            <Image
              src="/images/auth-cover.webp"
              alt="Người chơi sẵn sàng ra sân tại Fastfield"
              fill
              priority
              unoptimized
              className="object-cover object-[76%_center]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--forest-primary)]/90 via-[var(--forest-primary)]/20 to-transparent" />
            <div className="absolute inset-x-6 bottom-6 space-y-1 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-highlight)]">
                Hội viên Fastfield
              </p>
              <p className="text-base font-bold leading-snug">
                Tích điểm sau mỗi lượt chơi, quản lý lịch đặt và nhận ưu đãi theo hạng.
              </p>
            </div>
          </div>
        </Panel>
      </div>
    </main>
  );
}

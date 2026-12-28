"use client";

import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export default function AppError({
  error,
  retry,
}: {
  readonly error: unknown;
  readonly retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 text-[var(--ink-primary)]"
    >
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <Link href="/" aria-label="Fastfield – Trang chủ">
            <BrandMark tone="light" subtitle="Nhanh chóng - Thân thiện - Tin cậy" />
          </Link>
        </div>

        <Panel className="p-8 text-center">
          <p className="font-ledger text-xs font-semibold uppercase tracking-wider text-[var(--status-crimson)]">
            Sự cố tạm thời
          </p>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            Chưa thể hiển thị trang này
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-secondary)]">
            Đã xảy ra lỗi ngoài dự kiến khi tải dữ liệu. Vui lòng thử lại hoặc liên hệ lễ tân qua{" "}
            <a href="tel:02837252002" className="font-ledger font-semibold underline">
              028 3725 2002
            </a>
            .
          </p>
          {digest ? (
            <p className="mt-3 font-ledger text-xs text-[var(--ink-muted)]">Mã tra cứu: {digest}</p>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => retry()}
              className={buttonClasses({ variant: "forest", size: "md" })}
            >
              Thử tải lại
            </button>
            <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
              Về trang chủ
            </Link>
          </div>
        </Panel>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { datLaiMatKhauAction, type TrangThaiDatLaiMatKhau } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDatLaiMatKhau = {};

export default function DatLaiMatKhauPage() {
  const [state, formAction, isPending] = useActionState(datLaiMatKhauAction, TRANG_THAI_BAN_DAU);

  return (
    <main
      id="main-content"
      className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center px-4 py-12"
    >
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <Link href="/" className="rounded-[var(--radius-control)] focus-visible:outline-2">
            <BrandMark tone="light" size="lg" />
          </Link>
        </div>

        <Panel className="p-6 sm:p-8 space-y-5">
          <div className="border-b border-[var(--border-hairline)] pb-4">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              Đặt lại mật khẩu mới
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Nhập mật khẩu mới cho tài khoản của bạn.
            </p>
          </div>

          {state.error ? (
            <div
              role="alert"
              className="rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-3.5 py-2.5 text-sm text-[var(--status-crimson)]"
            >
              {state.error}
            </div>
          ) : null}

          {state.success ? (
            <div
              role="status"
              className="rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-3.5 py-2.5 text-sm text-[var(--emerald-ink)]"
            >
              {state.success}
            </div>
          ) : null}

          <form action={formAction} className="space-y-4">
            <div>
              <FieldLabel htmlFor="password">Mật khẩu mới</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className="mt-1"
              />
            </div>

            <div>
              <FieldLabel htmlFor="confirm_password">Xác nhận mật khẩu mới</FieldLabel>
              <Input
                id="confirm_password"
                name="confirm_password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className="mt-1"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "forest", size: "lg", className: "w-full" })}
            >
              {isPending ? "Đang cập nhật…" : "Lưu mật khẩu mới"}
            </button>
          </form>

          <div className="text-center text-sm">
            <Link
              href="/dang-nhap"
              className="font-semibold text-[var(--forest-primary)] hover:underline"
            >
              Đăng nhập ngay →
            </Link>
          </div>
        </Panel>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/field";
import { dangNhapAction, type TrangThaiDangNhap } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDangNhap = {};

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [state, formAction, isPending] = useActionState(dangNhapAction, TRANG_THAI_BAN_DAU);

  return (
    <form action={formAction} className="space-y-4">
      {redirectTo ? <input type="hidden" name="redirectTo" value={redirectTo} /> : null}

      {state.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-3.5 py-2.5 text-sm text-[var(--status-crimson)]"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="ten@example.com"
          className="mt-1"
        />
      </div>

      <div>
        <FieldLabel htmlFor="password">Mật khẩu</FieldLabel>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="mt-1"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className={buttonClasses({ variant: "forest", size: "lg", className: "w-full" })}
      >
        {isPending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-sm text-[var(--ink-secondary)]">
        <Link
          href={redirectTo ? `/dang-ky?redirectTo=${encodeURIComponent(redirectTo)}` : "/dang-ky"}
          className="font-semibold text-[var(--forest-primary)] hover:underline"
        >
          Chưa có tài khoản? Đăng ký
        </Link>
        <Link
          href="/quen-mat-khau"
          className="font-medium text-[var(--ink-secondary)] hover:underline"
        >
          Quên mật khẩu?
        </Link>
        <Link href="/" className="hover:underline">
          Về trang chủ
        </Link>
      </div>
    </form>
  );
}

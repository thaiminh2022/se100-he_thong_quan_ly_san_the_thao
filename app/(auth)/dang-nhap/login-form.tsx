"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { dangNhapAction, type TrangThaiDangNhap } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDangNhap = {};

const INPUT_CLASS =
  "mt-1 block min-h-11 sm:min-h-10 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-[var(--emerald-accent)] focus:outline-none";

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
        <label htmlFor="email" className="block text-sm font-medium text-[var(--ink-secondary)]">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="ten@example.com"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-[var(--ink-secondary)]">
          Mật khẩu
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className={INPUT_CLASS}
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className={buttonClasses({ variant: "forest", size: "lg", className: "w-full" })}
      >
        {isPending ? "Đang đăng nhập..." : "Đăng nhập"}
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

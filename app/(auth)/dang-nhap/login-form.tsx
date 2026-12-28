"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/field";
import { IconEye, IconEyeOff } from "@/components/ui/icons";
import { dangNhapAction, type TrangThaiDangNhap } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDangNhap = {};

export function LoginForm({
  redirectTo,
  initialEmail = "",
}: {
  redirectTo?: string;
  initialEmail?: string;
}) {
  const [state, formAction, isPending] = useActionState(dangNhapAction, TRANG_THAI_BAN_DAU);
  const [email, setEmail] = useState(initialEmail);
  const [ghiNho, setGhiNho] = useState(true);
  const [hienMatKhau, setHienMatKhau] = useState(false);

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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ten@example.com"
          className="mt-1"
        />
      </div>

      <div>
        <FieldLabel htmlFor="password">Mật khẩu</FieldLabel>
        <div className="relative mt-1">
          <Input
            id="password"
            name="password"
            type={hienMatKhau ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="pr-12"
          />
          <button
            type="button"
            onClick={() => setHienMatKhau((prev) => !prev)}
            aria-label={hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={hienMatKhau}
            className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-r-[var(--radius-control)] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--forest-primary)] sm:min-h-9 sm:min-w-10"
          >
            {hienMatKhau ? <IconEyeOff size={18} /> : <IconEye size={18} />}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)]">
          <input
            type="checkbox"
            name="rememberMe"
            checked={ghiNho}
            onChange={(e) => setGhiNho(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--border-control)] text-[var(--emerald-accent)] focus:ring-[var(--forest-primary)]"
          />
          <span>Ghi nhớ tôi</span>
        </label>
        <Link
          href="/quen-mat-khau"
          className="font-medium text-[var(--ink-secondary)] hover:text-[var(--forest-primary)] hover:underline"
        >
          Quên mật khẩu?
        </Link>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className={buttonClasses({ variant: "forest", size: "lg", className: "w-full" })}
      >
        {isPending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>

      <div className="space-y-3 pt-2 text-sm text-[var(--ink-secondary)]">
        <p className="text-center text-[var(--ink-muted)]">
          Chưa có tài khoản?{" "}
          <Link
            href={redirectTo ? `/dang-ky?redirectTo=${encodeURIComponent(redirectTo)}` : "/dang-ky"}
            className="font-semibold text-[var(--forest-primary)] hover:underline"
          >
            Đăng ký
          </Link>
        </p>
        <div className="border-t border-[var(--border-hairline)] pt-3 text-center">
          <Link href="/" className="text-xs font-medium text-[var(--ink-muted)] hover:underline">
            ← Về trang chủ
          </Link>
        </div>
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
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
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="ten@example.com"
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-slate-700">
          Mật khẩu
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        {isPending ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-sm text-slate-600">
        <Link href="/dang-ky" className="font-medium text-emerald-700 hover:underline">
          Chưa có tài khoản? Đăng ký
        </Link>
        <Link href="/quen-mat-khau" className="font-medium text-slate-700 hover:underline">
          Quên mật khẩu?
        </Link>
        <Link href="/" className="hover:underline">
          Về trang chủ
        </Link>
      </div>
    </form>
  );
}

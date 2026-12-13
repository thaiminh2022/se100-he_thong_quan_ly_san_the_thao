"use client";

import Link from "next/link";
import { useActionState } from "react";
import { quenMatKhauAction, type TrangThaiQuenMatKhau } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiQuenMatKhau = {};

export default function QuenMatKhauPage() {
  const [state, formAction, isPending] = useActionState(quenMatKhauAction, TRANG_THAI_BAN_DAU);

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quên mật khẩu</h1>
          <p className="mt-1 text-sm text-slate-600">
            Nhập email tài khoản của bạn để nhận liên kết đặt lại mật khẩu.
          </p>
        </div>

        {state.error ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            {state.error}
          </div>
        ) : null}

        {state.success ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
            {state.success}
          </div>
        ) : null}

        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="khach01@test.local"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "Đang gửi..." : "Gửi liên kết đặt lại mật khẩu"}
          </button>
        </form>

        <div className="text-center text-sm">
          <Link href="/dang-nhap" className="font-medium text-emerald-700 hover:underline">
            ← Quay lại Đăng nhập
          </Link>
        </div>
      </div>
    </main>
  );
}

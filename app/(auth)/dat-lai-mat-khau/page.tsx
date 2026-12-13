"use client";

import Link from "next/link";
import { useActionState } from "react";
import { datLaiMatKhauAction, type TrangThaiDatLaiMatKhau } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDatLaiMatKhau = {};

export default function DatLaiMatKhauPage() {
  const [state, formAction, isPending] = useActionState(datLaiMatKhauAction, TRANG_THAI_BAN_DAU);

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Đặt lại mật khẩu mới</h1>
          <p className="mt-1 text-sm text-slate-600">Nhập mật khẩu mới cho tài khoản của bạn.</p>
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
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Mật khẩu mới
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="confirm_password" className="block text-sm font-medium text-slate-700">
              Xác nhận mật khẩu mới
            </label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              required
              minLength={6}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
          </button>
        </form>

        <div className="text-center text-sm">
          <Link href="/dang-nhap" className="font-medium text-emerald-700 hover:underline">
            Đăng nhập ngay →
          </Link>
        </div>
      </div>
    </main>
  );
}

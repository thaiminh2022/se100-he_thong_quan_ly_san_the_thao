"use client";

import Link from "next/link";
import { useActionState } from "react";
import { dangKyAction, type TrangThaiDangKy } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDangKy = {};

export function SignupForm() {
  const [state, formAction, isPending] = useActionState(dangKyAction, TRANG_THAI_BAN_DAU);

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      ) : null}

      {state.success ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
        >
          {state.success}
        </div>
      ) : null}

      <div>
        <label htmlFor="ho_ten" className="block text-sm font-medium text-slate-700">
          Họ và tên
        </label>
        <input
          id="ho_ten"
          name="ho_ten"
          type="text"
          autoComplete="name"
          required
          placeholder="Nguyễn Văn An"
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <div>
        <label htmlFor="so_dien_thoai" className="block text-sm font-medium text-slate-700">
          Số điện thoại
        </label>
        <input
          id="so_dien_thoai"
          name="so_dien_thoai"
          type="tel"
          autoComplete="tel"
          required
          placeholder="0901234567"
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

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
          placeholder="khach@example.com"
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
          autoComplete="new-password"
          minLength={6}
          required
          placeholder="Tối thiểu 6 ký tự"
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <p className="font-medium text-slate-700">Thông báo thu thập dữ liệu tối thiểu</p>
        <p className="mt-1">
          Trung tâm chỉ thu thập họ tên, số điện thoại và email để xác nhận đặt sân và liên hệ khi
          lịch sân thay đổi. Mật khẩu được lưu dạng băm an toàn.
        </p>
      </div>

      <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
        <input
          id="dong_y_dieu_khoan"
          name="dong_y_dieu_khoan"
          type="checkbox"
          required
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
        />
        <span>
          Tôi đồng ý với{" "}
          <Link href="/dieu-khoan" className="font-medium text-emerald-700 hover:underline">
            Điều khoản sử dụng
          </Link>{" "}
          và{" "}
          <Link href="/chinh-sach-bao-mat" className="font-medium text-emerald-700 hover:underline">
            Chính sách bảo mật
          </Link>
          .
        </span>
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        {isPending ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-sm text-slate-600">
        <Link href="/dang-nhap" className="font-medium text-emerald-700 hover:underline">
          Đã có tài khoản? Đăng nhập
        </Link>
        <Link href="/" className="hover:underline">
          Về trang chủ
        </Link>
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { dangKyAction, type TrangThaiDangKy } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDangKy = {};

const INPUT_CLASS =
  "mt-1 block min-h-11 sm:min-h-10 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-[var(--emerald-accent)] focus:outline-none";

export function SignupForm({ redirectTo }: { redirectTo?: string }) {
  const [state, formAction, isPending] = useActionState(dangKyAction, TRANG_THAI_BAN_DAU);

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

      {state.success ? (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-3.5 py-2.5 text-sm text-[var(--emerald-ink)]"
        >
          {state.success}
        </div>
      ) : null}

      <div>
        <label htmlFor="ho_ten" className="block text-sm font-medium text-[var(--ink-secondary)]">
          Họ và tên
        </label>
        <input
          id="ho_ten"
          name="ho_ten"
          type="text"
          autoComplete="name"
          required
          placeholder="Nguyễn Văn An"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="so_dien_thoai"
          className="block text-sm font-medium text-[var(--ink-secondary)]"
        >
          Số điện thoại
        </label>
        <input
          id="so_dien_thoai"
          name="so_dien_thoai"
          type="tel"
          autoComplete="tel"
          required
          placeholder="0901234567"
          className={INPUT_CLASS}
        />
      </div>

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
          placeholder="khach@example.com"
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
          autoComplete="new-password"
          minLength={6}
          required
          placeholder="Tối thiểu 6 ký tự"
          className={INPUT_CLASS}
        />
      </div>

      <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--ink-secondary)]">
        <p className="font-semibold text-[var(--ink-primary)]">
          Thông báo thu thập dữ liệu tối thiểu
        </p>
        <p className="mt-1 leading-5">
          Trung tâm chỉ thu thập họ tên, số điện thoại và email để xác nhận đặt sân và liên hệ khi
          lịch sân thay đổi. Mật khẩu được lưu dạng băm an toàn.
        </p>
      </div>

      <label className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)] cursor-pointer">
        <input
          id="dong_y_dieu_khoan"
          name="dong_y_dieu_khoan"
          type="checkbox"
          required
          className="mt-0.5 h-4 w-4 rounded-[2px] border-[var(--border-control)] accent-[var(--forest-primary)]"
        />
        <span>
          Tôi đồng ý với{" "}
          <Link
            href="/dieu-khoan"
            className="font-semibold text-[var(--forest-primary)] hover:underline"
          >
            Điều khoản sử dụng
          </Link>{" "}
          và{" "}
          <Link
            href="/chinh-sach-bao-mat"
            className="font-semibold text-[var(--forest-primary)] hover:underline"
          >
            Chính sách bảo mật
          </Link>
          .
        </span>
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={buttonClasses({ variant: "forest", size: "lg", className: "w-full" })}
      >
        {isPending ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-sm text-[var(--ink-secondary)]">
        <Link
          href={
            redirectTo ? `/dang-nhap?redirectTo=${encodeURIComponent(redirectTo)}` : "/dang-nhap"
          }
          className="font-semibold text-[var(--forest-primary)] hover:underline"
        >
          Đã có tài khoản? Đăng nhập
        </Link>
        <Link href="/" className="hover:underline">
          Về trang chủ
        </Link>
      </div>
    </form>
  );
}

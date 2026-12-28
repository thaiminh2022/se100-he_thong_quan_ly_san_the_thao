"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/field";
import { dangKyAction, type TrangThaiDangKy } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiDangKy = {};

export function SignupForm({
  redirectTo,
  initialHoTen,
  initialSoDienThoai,
  claimToken,
}: {
  readonly redirectTo?: string;
  readonly initialHoTen?: string;
  readonly initialSoDienThoai?: string;
  readonly claimToken?: string;
}) {
  const [state, formAction, isPending] = useActionState(dangKyAction, TRANG_THAI_BAN_DAU);

  return (
    <form action={formAction} className="space-y-4">
      {redirectTo ? <input type="hidden" name="redirectTo" value={redirectTo} /> : null}
      {claimToken ? <input type="hidden" name="claim_token" value={claimToken} /> : null}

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
          className="border-l-2 border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-3.5 py-2.5 text-sm text-[var(--emerald-ink)]"
        >
          {state.success}
        </div>
      ) : null}

      <div>
        <FieldLabel htmlFor="ho_ten">Họ và tên</FieldLabel>
        <Input
          id="ho_ten"
          name="ho_ten"
          type="text"
          autoComplete="name"
          required
          defaultValue={initialHoTen}
          placeholder="Nguyễn Văn An"
          className="mt-1"
        />
      </div>

      <div>
        <FieldLabel htmlFor="so_dien_thoai">Số điện thoại</FieldLabel>
        <Input
          id="so_dien_thoai"
          name="so_dien_thoai"
          type="tel"
          autoComplete="tel"
          required
          defaultValue={initialSoDienThoai}
          placeholder="0901234567"
          className="mt-1"
        />
      </div>

      <div>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="khach@example.com"
          className="mt-1"
        />
      </div>

      <div>
        <FieldLabel htmlFor="password">Mật khẩu</FieldLabel>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          placeholder="Tối thiểu 6 ký tự"
          className="mt-1"
        />
      </div>

      <div className="border-l-2 border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--ink-secondary)]">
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
        {isPending ? "Đang tạo tài khoản…" : "Đăng ký tài khoản"}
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

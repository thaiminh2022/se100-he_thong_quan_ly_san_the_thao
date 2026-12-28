"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/field";
import { traCuuLuotDatAction, type TrangThaiTraCuu } from "./actions";

const TRANG_THAI_BAN_DAU: TrangThaiTraCuu = {};

export function TraCuuForm() {
  const [state, formAction, isPending] = useActionState(traCuuLuotDatAction, TRANG_THAI_BAN_DAU);
  const [maDat, setMaDat] = useState("");
  const [soDienThoai, setSoDienThoai] = useState("");

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-3.5 py-2.5 text-sm text-[var(--status-crimson)]"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <FieldLabel htmlFor="maDat">Mã đặt sân</FieldLabel>
        <Input
          id="maDat"
          name="maDat"
          type="text"
          mono
          required
          value={maDat}
          onChange={(e) => setMaDat(e.target.value.toUpperCase())}
          placeholder="Ví dụ: LD-20261229-A1B2C3"
          className="mt-1"
        />
      </div>

      <div>
        <FieldLabel htmlFor="soDienThoai">Số điện thoại đã dùng khi đặt sân</FieldLabel>
        <Input
          id="soDienThoai"
          name="soDienThoai"
          type="tel"
          mono
          required
          value={soDienThoai}
          onChange={(e) => setSoDienThoai(e.target.value)}
          placeholder="Ví dụ: 0901234567"
          className="mt-1"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className={buttonClasses({ variant: "forest", size: "lg", className: "w-full" })}
      >
        {isPending ? "Đang tra cứu…" : "Tra cứu lượt đặt"}
      </button>

      <div className="border-t border-[var(--border-hairline)] pt-4 text-center text-xs text-[var(--ink-muted)]">
        Đã có tài khoản hội viên?{" "}
        <Link
          href="/dang-nhap"
          className="font-semibold text-[var(--forest-primary)] hover:underline"
        >
          Đăng nhập
        </Link>{" "}
        để xem toàn bộ lịch sử đặt sân.
      </div>
    </form>
  );
}

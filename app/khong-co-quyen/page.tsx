import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export const metadata: Metadata = {
  title: "Không có quyền truy cập | Quản lý Sân Thể thao",
};

export default function KhongCoQuyenPage() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 text-[var(--ink-primary)]"
    >
      <Panel className="w-full max-w-lg p-8 text-center">
        <p className="font-ledger text-xs font-semibold uppercase tracking-wider text-[var(--status-crimson)]">
          HTTP 403 · Từ chối truy cập
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--ink-primary)]">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Tài khoản hiện tại không thuộc vai trò được phép mở khu vực này. Vui lòng quay lại trang
          phù hợp hoặc đăng nhập bằng tài khoản khác.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className={buttonClasses({ variant: "forest" })}>
            Về trang chủ
          </Link>
          <Link href="/quan-ly" className={buttonClasses({ variant: "secondary" })}>
            Về cổng nhân viên
          </Link>
          <Link href="/dang-nhap" className={buttonClasses({ variant: "secondary" })}>
            Đăng nhập tài khoản khác
          </Link>
        </div>
      </Panel>
    </main>
  );
}

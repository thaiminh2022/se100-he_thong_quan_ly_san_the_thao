import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Không có quyền truy cập | Quản lý Sân Thể thao",
};

export default function KhongCoQuyenPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
          HTTP 403 · Từ chối truy cập
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tài khoản hiện tại không thuộc vai trò được phép mở khu vực này. Vui lòng quay lại trang
          phù hợp hoặc đăng nhập bằng tài khoản khác.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Về trang chủ
          </Link>
          <Link
            href="/quan-ly"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Về cổng nhân viên
          </Link>
          <Link
            href="/dang-nhap"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Đăng nhập tài khoản khác
          </Link>
        </div>
      </div>
    </div>
  );
}

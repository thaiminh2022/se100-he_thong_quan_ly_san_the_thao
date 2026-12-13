import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Đăng nhập | Quản lý Sân Thể thao",
};

async function DangNhapNoiDung({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const params = await searchParams;
  const redirectTo =
    typeof params.redirectTo === "string" &&
    params.redirectTo.startsWith("/") &&
    !params.redirectTo.startsWith("//")
      ? params.redirectTo
      : undefined;

  return <LoginForm redirectTo={redirectTo} />;
}

export default function DangNhapPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Trung tâm Thể thao
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Đăng nhập</h1>
          <p className="mt-1 text-sm text-slate-600">
            Đăng nhập bằng tài khoản khách hàng hoặc tài khoản nhân viên trung tâm.
          </p>
        </div>

        <Suspense fallback={<div className="text-sm text-slate-500">Đang tải biểu mẫu...</div>}>
          <DangNhapNoiDung searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

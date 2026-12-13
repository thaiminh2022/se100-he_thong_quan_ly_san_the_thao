import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản | Quản lý Sân Thể thao",
};

export default function DangKyPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Trung tâm Thể thao
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Đăng ký khách hàng</h1>
          <p className="mt-1 text-sm text-slate-600">
            Tạo tài khoản để đặt sân trực tuyến và theo dõi trạng thái thanh toán.
          </p>
        </div>

        <SignupForm />
      </div>
    </div>
  );
}

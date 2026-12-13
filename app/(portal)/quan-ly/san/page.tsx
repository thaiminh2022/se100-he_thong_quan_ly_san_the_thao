import type { Metadata } from "next";
import { Suspense } from "react";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layDanhSachSan } from "@/lib/quan-ly/queries";
import { SanManager } from "./san-manager";

export const metadata: Metadata = {
  title: "Quản lý sân | Quản lý Sân Thể thao",
};

async function SanPageNoiDung() {
  await yeuCauVaiTro(["chu_trung_tam"]);
  const res = await layDanhSachSan();

  if (res.error !== null) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Không thể tải danh sách sân: {res.error}
      </div>
    );
  }

  return <SanManager danhSach={res.data} />;
}

export default function QuanLySanPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Danh mục sân (B1) · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Quản lý sân thể thao</h1>
        <p className="mt-1 text-sm text-slate-600">
          Thêm mới, cập nhật thông tin sân và chuyển đổi nhanh trạng thái Trống / Đang dùng / Bảo
          trì.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Đang tải danh sách sân...
          </div>
        }
      >
        <SanPageNoiDung />
      </Suspense>
    </div>
  );
}

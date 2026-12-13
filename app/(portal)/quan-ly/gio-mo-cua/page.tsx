import type { Metadata } from "next";
import { Suspense } from "react";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layDanhSachGioMoCua } from "@/lib/quan-ly/queries";
import { GioMoCuaManager } from "./gio-mo-cua-manager";

export const metadata: Metadata = {
  title: "Quản lý giờ mở cửa | Quản lý Sân Thể thao",
};

async function GioMoCuaPageNoiDung() {
  await yeuCauVaiTro(["chu_trung_tam"]);
  const res = await layDanhSachGioMoCua();

  if (res.error !== null) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Không thể tải cấu hình giờ mở cửa: {res.error}
      </div>
    );
  }

  return <GioMoCuaManager danhSach={res.data} />;
}

export default function QuanLyGioMoCuaPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Vận hành trung tâm (B3, T4) · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Quản lý giờ mở cửa</h1>
        <p className="mt-1 text-sm text-slate-600">
          Thiết lập khung giờ mở cửa và đóng cửa theo từng thứ trong tuần hoặc theo mùa áp dụng.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Đang tải lịch mở cửa...
          </div>
        }
      >
        <GioMoCuaPageNoiDung />
      </Suspense>
    </div>
  );
}

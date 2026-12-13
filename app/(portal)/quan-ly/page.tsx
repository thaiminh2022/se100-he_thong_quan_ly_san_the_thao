import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  NHAN_VAI_TRO,
  VAI_TRO_NHAN_VIEN,
  layMenuTheoVaiTro,
  yeuCauVaiTro,
} from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Cổng nhân viên | Quản lý Sân Thể thao",
};

async function QuanLyTongQuanNoiDung() {
  const nguoiDung = await yeuCauVaiTro(VAI_TRO_NHAN_VIEN);
  const menu = layMenuTheoVaiTro(nguoiDung.vaiTro);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Xin chào, {nguoiDung.hoTen}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Cổng làm việc – {NHAN_VAI_TRO[nguoiDung.vaiTro]}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Chỉ các phân hệ thuộc phạm vi quyền của vai trò{" "}
          <span className="font-medium text-slate-800">{NHAN_VAI_TRO[nguoiDung.vaiTro]}</span> được
          hiển thị dưới đây.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {menu
          .filter((muc) => muc.href !== "/quan-ly")
          .map((muc) => (
            <Link
              key={muc.href}
              href={muc.href}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-500 hover:shadow-sm"
            >
              <h2 className="text-base font-semibold text-slate-900 group-hover:text-emerald-700">
                {muc.nhan}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{muc.moTa}</p>
              <p className="mt-3 text-xs font-semibold text-emerald-700">Mở phân hệ →</p>
            </Link>
          ))}
      </div>
    </div>
  );
}

export default function QuanLyPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Đang tải danh sách phân hệ...
        </div>
      }
    >
      <QuanLyTongQuanNoiDung />
    </Suspense>
  );
}

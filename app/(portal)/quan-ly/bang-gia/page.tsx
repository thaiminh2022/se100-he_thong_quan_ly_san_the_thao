import type { Metadata } from "next";
import { Suspense } from "react";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layDanhSachBangGia } from "@/lib/quan-ly/queries";
import { BangGiaManager } from "./bang-gia-manager";

export const metadata: Metadata = {
  title: "Quản lý bảng giá | Quản lý Sân Thể thao",
};

async function BangGiaPageNoiDung() {
  await yeuCauVaiTro(["chu_trung_tam"]);
  const res = await layDanhSachBangGia();

  if (res.error !== null) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Không thể tải bảng giá: {res.error}
      </div>
    );
  }

  return <BangGiaManager danhSach={res.data} />;
}

export default function QuanLyBangGiaPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Biểu phí & chính sách giá (B2, T14) · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Quản lý bảng giá</h1>
        <p className="mt-1 text-sm text-slate-600">
          Thiết lập đơn giá theo môn thể thao, loại ngày (Ngày thường, Cuối tuần, Ngày lễ), khung
          giờ và ngày hiệu lực.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Đang tải bảng giá...
          </div>
        }
      >
        <BangGiaPageNoiDung />
      </Suspense>
    </div>
  );
}

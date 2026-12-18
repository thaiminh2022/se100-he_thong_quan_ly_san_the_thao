import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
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
      <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 text-sm text-[var(--status-crimson)]">
        Không thể tải bảng giá: {res.error}
      </div>
    );
  }

  return <BangGiaManager danhSach={res.data} />;
}

export default function QuanLyBangGiaPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Biểu phí & chính sách giá (B2, T14) · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Quản lý bảng giá
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Thiết lập đơn giá theo môn thể thao, loại ngày (Ngày thường, Cuối tuần, Ngày lễ), khung
          giờ và ngày hiệu lực.
        </p>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">Đang tải bảng giá...</Panel>
        }
      >
        <BangGiaPageNoiDung />
      </Suspense>
    </div>
  );
}

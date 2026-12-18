import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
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
      <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 text-sm text-[var(--status-crimson)]">
        Không thể tải danh sách sân: {res.error}
      </div>
    );
  }

  return <SanManager danhSach={res.data} />;
}

export default function QuanLySanPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Danh mục sân (B1) · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Quản lý sân thể thao
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Thêm mới, cập nhật thông tin sân và chuyển đổi nhanh trạng thái Trống / Đang dùng / Bảo
          trì.
        </p>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">Đang tải danh sách sân...</Panel>
        }
      >
        <SanPageNoiDung />
      </Suspense>
    </div>
  );
}

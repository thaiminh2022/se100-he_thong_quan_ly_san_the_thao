import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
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
      <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 text-sm text-[var(--status-crimson)]">
        Không thể tải cấu hình giờ mở cửa: {res.error}
      </div>
    );
  }

  return <GioMoCuaManager danhSach={res.data} />;
}

export default function QuanLyGioMoCuaPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Vận hành trung tâm (B3, T4) · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Quản lý giờ mở cửa
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Thiết lập khung giờ mở cửa và đóng cửa theo từng thứ trong tuần hoặc theo mùa áp dụng.
        </p>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">Đang tải lịch mở cửa...</Panel>
        }
      >
        <GioMoCuaPageNoiDung />
      </Suspense>
    </div>
  );
}

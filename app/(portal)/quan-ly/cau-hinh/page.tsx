import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { CauHinhPanel, type MucThamSoHienThi } from "./cau-hinh-panel";

export const metadata: Metadata = {
  title: "Cấu hình tham số hệ thống | Quản lý Sân Thể thao",
};

const FORMATTER_VN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

async function CauHinhPageNoiDung() {
  await yeuCauVaiTro(["chu_trung_tam"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tham_so_he_thong")
    .select("khoa, gia_tri, updated_at")
    .order("khoa", { ascending: true });

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 text-sm text-[var(--status-crimson)]"
      >
        {chuanHoaLoiCSDL(error, "Không thể tải cấu hình tham số hệ thống.")}
      </div>
    );
  }

  const danhSach: MucThamSoHienThi[] = (data ?? []).map((row) => ({
    khoa: row.khoa,
    giaTri: row.gia_tri,
    capNhatLuc: row.updated_at ? FORMATTER_VN.format(new Date(row.updated_at)) : null,
  }));

  return <CauHinhPanel danhSach={danhSach} />;
}

export default function QuanLyCauHinhPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Vận hành trung tâm · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Cấu hình tham số hệ thống
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Điều chỉnh quy tắc đặt sân, hủy cọc, vắng mặt, hội viên và khấu hao dụng cụ mà không cần
          sửa mã nguồn. Các lượt đặt đã xác nhận vẫn giữ bản chụp chính sách tại thời điểm đặt.
        </p>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">Đang tải tham số hệ thống…</Panel>
        }
      >
        <CauHinhPageNoiDung />
      </Suspense>
    </div>
  );
}

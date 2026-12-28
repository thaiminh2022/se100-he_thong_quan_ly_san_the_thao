import type { Metadata } from "next";
import { Suspense } from "react";
import type { GiaiDauPublicItem } from "@/app/giai-dau/giai-dau-public-panel";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layNgayHienTaiVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import { GiaiDauManager } from "./giai-dau-manager";

export const metadata: Metadata = {
  title: "Quản lý giải đấu | Fastfield",
};

async function QuanLyGiaiDauNoiDung() {
  await yeuCauVaiTro(["chu_trung_tam"]);
  const supabase = await createClient();

  const [{ data: giaiRows }, { data: sanRows }, { data: lichRows }] = await Promise.all([
    supabase
      .from("giai_dau")
      .select(
        "id, ma_giai, ten_giai, loai_mon, ngay_bat_dau, ngay_ket_thuc, le_phi, so_luong_toi_da, trang_thai, mo_ta",
      )
      .order("ngay_bat_dau", { ascending: false })
      .limit(30),
    supabase
      .from("san")
      .select("id, ma_san, ten_san, loai_mon, trang_thai")
      .order("ma_san", { ascending: true }),
    supabase
      .from("giai_dau_lich")
      .select("id, giai_dau_id, san_id, bat_dau, ket_thuc, ten_tran_dau")
      .order("bat_dau", { ascending: false })
      .limit(30),
  ]);

  return (
    <GiaiDauManager
      danhSachGiai={(giaiRows ?? []) as unknown as readonly GiaiDauPublicItem[]}
      cacSan={sanRows ?? []}
      danhSachLich={lichRows ?? []}
      ngayMacDinh={layNgayHienTaiVN()}
    />
  );
}

export default function QuanLyGiaiDauPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Giải đấu & Sự kiện · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Quản lý Giải đấu &amp; Lịch sân
        </h1>
      </Panel>

      <Suspense
        fallback={<Panel className="p-6 text-sm text-[var(--ink-muted)]">Đang tải giải đấu…</Panel>}
      >
        <QuanLyGiaiDauNoiDung />
      </Suspense>
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { type HangQuay, type LuotDatQuay, QuayPanel } from "./quay-panel";

export const metadata: Metadata = {
  title: "Quầy F&B & thuê dụng cụ | Quản lý Sân Thể thao",
};

async function QuayNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "quan_ly_vat_tu"]);
  const supabase = await createClient();

  // Danh sách lượt qua RPC: RLS của luot_dat cấm Quản lý vật tư đọc thông tin khách (A2, N1).
  const [ldRes, hhRes] = await Promise.all([
    supabase.rpc("danh_sach_luot_dat_quay_vat_tu"),
    supabase
      .from("hang_hoa_dung_cu")
      .select("id, ten_hang, loai, don_vi, so_luong_kha_dung, gia_ban, gia_thue")
      .gt("so_luong_kha_dung", 0)
      .order("ma_hang", { ascending: true }),
  ]);

  const loi = ldRes.error?.message ?? hhRes.error?.message ?? null;

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Quầy F&B & thuê dụng cụ"
    >
      <div className="space-y-6">
        <Panel className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-plum)]">
            Quầy canteen · E1, E2
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Bán F&amp;B và cho thuê dụng cụ theo lượt đặt
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Chọn lượt đang phục vụ hôm nay, món bán và phí thuê được cộng vào hóa đơn gộp; lễ tân
            thu tiền khi khách check-out. Danh sách không hiện tên, số điện thoại hay số tiền của
            khách.
          </p>
        </Panel>

        {loi ? (
          <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4 text-sm text-[var(--status-crimson)]">
            Không thể tải dữ liệu quầy: {loi}
          </div>
        ) : (
          <QuayPanel
            luotDat={(ldRes.data ?? []) as readonly LuotDatQuay[]}
            hang={(hhRes.data ?? []) as readonly HangQuay[]}
          />
        )}
      </div>
    </PortalShell>
  );
}

export default function QuayVatTuPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang kiểm tra quyền truy cập quầy vật tư...
        </div>
      }
    >
      <QuayNoiDung />
    </Suspense>
  );
}

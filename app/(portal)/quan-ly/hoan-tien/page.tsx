import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { HoanTienPanel, type LuotDatHoanOption, type YeuCauHoanTienRow } from "./hoan-tien-panel";

export const metadata: Metadata = {
  title: "Quản lý hoàn tiền | Quản lý Sân Thể thao",
};

async function HoanTienNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan", "ke_toan"]);
  const supabase = await createClient();

  const [ycRes, ldRes] = await Promise.all([
    supabase
      .from("yeu_cau_hoan_tien")
      .select(
        `
        id, ma_yeu_cau, luot_dat_id, so_tien, ly_do, nguon_goc, trang_thai,
        ly_do_tu_choi, chung_tu_xac_nhan, created_at,
        luot_dat:luot_dat_id ( ma_dat ),
        nguoi_yeu_cau:nguoi_yeu_cau_id ( ho_ten ),
        nguoi_duyet:nguoi_duyet_id ( ho_ten )
      `,
      )
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("luot_dat")
      .select("id, ma_dat, trang_thai")
      .in("trang_thai_thanh_toan", ["thu_mot_phan", "da_thu_du", "cho_hoan"])
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const danhSach = ((ycRes.data ?? []) as unknown as YeuCauHoanTienRow[]).map((row) => ({
    ...row,
    luot_dat: Array.isArray(row.luot_dat) ? (row.luot_dat[0] ?? null) : row.luot_dat,
    nguoi_yeu_cau: Array.isArray(row.nguoi_yeu_cau)
      ? (row.nguoi_yeu_cau[0] ?? null)
      : row.nguoi_yeu_cau,
    nguoi_duyet: Array.isArray(row.nguoi_duyet) ? (row.nguoi_duyet[0] ?? null) : row.nguoi_duyet,
  }));

  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-crimson)]">
          Hoàn tiền có phê duyệt · D4, T6
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Phê duyệt &amp; Xác nhận hoàn tiền
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Chỉ Chủ trung tâm mới được phê duyệt và xác nhận chứng từ chi hoàn. Tổng hoàn không bao
          giờ vượt quá số tiền đã thu thành công.
        </p>
      </Panel>

      <HoanTienPanel
        vaiTro={nguoiDung.vaiTro}
        danhSach={danhSach}
        cacLuotDat={(ldRes.data ?? []) as readonly LuotDatHoanOption[]}
      />
    </div>
  );
}

export default function HoanTienPage() {
  return (
    <Suspense
      fallback={
        <Panel className="p-6 text-sm text-[var(--ink-muted)]">
          Đang tải danh sách hoàn tiền...
        </Panel>
      }
    >
      <HoanTienNoiDung />
    </Suspense>
  );
}

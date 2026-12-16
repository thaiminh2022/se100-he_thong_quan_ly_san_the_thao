import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import type { LoaiMon } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import {
  GiaiDauPublicPanel,
  type DangKyCuaToiItem,
  type GiaiDauPublicItem,
} from "./giai-dau-public-panel";

export const metadata: Metadata = {
  title: "Giải đấu thể thao | Quản lý Sân Thể thao",
};

async function GiaiDauNoiDung() {
  const [nguoiDung, supabase] = await Promise.all([layNguoiDungHienTai(), createClient()]);

  const [{ data: giaiRows }, { data: dkRows }] = await Promise.all([
    supabase
      .from("giai_dau")
      .select(
        "id, ma_giai, ten_giai, loai_mon, ngay_bat_dau, ngay_ket_thuc, le_phi, so_luong_toi_da, trang_thai, mo_ta",
      )
      .order("ngay_bat_dau", { ascending: false })
      .limit(30),
    nguoiDung?.loai === "khach_hang" && nguoiDung.khachHangId
      ? supabase
          .from("dang_ky_giai_dau")
          .select("id, giai_dau_id, ten_doi_hoac_vdv, trang_thai_thanh_toan, so_tien_da_thu")
          .eq("khach_hang_id", nguoiDung.khachHangId)
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <GiaiDauPublicPanel
      danhSachGiai={(giaiRows ?? []) as unknown as readonly GiaiDauPublicItem[]}
      dangKyCuaToi={(dkRows ?? []) as unknown as readonly DangKyCuaToiItem[]}
      laKhachHang={nguoiDung?.loai === "khach_hang"}
    />
  );
}

export default function GiaiDauPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Suspense
        fallback={
          <div className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
        }
      >
        <SiteHeader />
      </Suspense>

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6"
      >
        <header>
          <p className="text-sm font-semibold text-[var(--emerald-ink)]">
            Mở rộng P2 · Giải đấu (H2)
          </p>
          <h1 className="text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
            Giải đấu thể thao &amp; Đăng ký tham gia
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Đăng ký đội/VĐV và thanh toán lệ phí thử nghiệm. Lịch thi đấu giải dùng chung cơ chế
            khóa sân chống trùng với lịch đặt sân thường.
          </p>
        </header>

        <Suspense
          fallback={
            <div className="rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
              Đang tải danh sách giải đấu...
            </div>
          }
        >
          <GiaiDauNoiDung />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

export type { LoaiMon };

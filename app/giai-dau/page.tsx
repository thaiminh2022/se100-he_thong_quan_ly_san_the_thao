import type { Metadata } from "next";
import Image from "next/image";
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
  title: "Giải đấu thể thao | Fastfield",
};

async function GiaiDauNoiDung() {
  const [nguoiDung, supabase] = await Promise.all([layNguoiDungHienTai(), createClient()]);

  const [{ data: giaiRows }, { data: dkRows }, { data: khRow }] = await Promise.all([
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
    nguoiDung?.loai === "khach_hang" && nguoiDung.khachHangId
      ? supabase
          .from("khach_hang")
          .select("so_dien_thoai")
          .eq("id", nguoiDung.khachHangId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <GiaiDauPublicPanel
      danhSachGiai={(giaiRows ?? []) as unknown as readonly GiaiDauPublicItem[]}
      dangKyCuaToi={(dkRows ?? []) as unknown as readonly DangKyCuaToiItem[]}
      laKhachHang={nguoiDung?.loai === "khach_hang"}
      daDangNhap={Boolean(nguoiDung)}
      hoTenMacDinh={nguoiDung?.loai === "khach_hang" ? nguoiDung.hoTen : ""}
      soDienThoaiMacDinh={typeof khRow?.so_dien_thoai === "string" ? khRow.so_dien_thoai : ""}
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
        <header className="relative overflow-hidden rounded-[var(--radius-panel)] border border-[var(--forest-deep)] bg-[var(--forest-primary)]">
          <div className="relative min-h-[210px] sm:min-h-[250px] flex items-end p-6 sm:p-8">
            <Image
              src="/images/giai-dau-banner.webp"
              alt="Không khí thi đấu giải thể thao tại Fastfield"
              fill
              priority
              sizes="(min-width: 1152px) 1152px, 100vw"
              className="object-cover object-center opacity-55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--forest-primary)]/95 via-[var(--forest-primary)]/60 to-black/20"
            />
            <div className="relative max-w-2xl space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-highlight)]">
                Giải đấu &amp; Sự kiện
              </p>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                Giải đấu thể thao &amp; Đăng ký tham gia
              </h1>
              <p className="text-sm text-[var(--forest-text)]">
                Đăng ký tham gia giải đấu trực tuyến và thanh toán lệ phí thử nghiệm.
              </p>
            </div>
          </div>
        </header>

        <Suspense
          fallback={
            <div className="rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
              Đang tải danh sách giải đấu…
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

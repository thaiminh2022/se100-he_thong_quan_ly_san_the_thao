import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { LuoiLichTrong } from "@/components/luoi-lich-trong";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { docLuaChonLichTuSearchParams, taoDuongDanLichTrong } from "@/lib/dat-san/booking-url";
import { layDuLieuLichTrong } from "@/lib/dat-san/queries";
import { layNgayHienTaiVN } from "@/lib/dat-san/types";

export const metadata: Metadata = {
  title: "Lịch trống & Đặt sân | Quản lý Sân Thể thao",
  description:
    "Xem lịch trống trực tiếp theo sân, khung giờ 30 phút (Asia/Ho_Chi_Minh) và đặt sân trực tuyến.",
};

function HeaderFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    />
  );
}

function LichTrongFallback() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="h-24 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="h-96 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] xl:col-span-8" />
        <div className="h-96 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] xl:col-span-4" />
      </div>
    </div>
  );
}

async function LichTrongNoiDung({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [params, nguoiDung] = await Promise.all([searchParams, layNguoiDungHienTai()]);
  const luaChonUrl = docLuaChonLichTuSearchParams(params, layNgayHienTaiVN());
  const duLieu = await layDuLieuLichTrong(luaChonUrl.ngay);

  const initialNowIso = new Date().toISOString();

  if (duLieu.errorMessage && duLieu.cacSan.length === 0) {
    return (
      <div className="rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-5 text-sm text-[var(--status-amber)]">
        <p className="font-semibold">Tạm thời chưa tải được dữ liệu lịch trống</p>
        <p className="mt-1">{duLieu.errorMessage}</p>
        <a
          href={taoDuongDanLichTrong(luaChonUrl)}
          className="mt-3 inline-flex items-center rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
        >
          Thử tải lại
        </a>
      </div>
    );
  }

  return (
    <LuoiLichTrong
      cheDo="online"
      initialNgay={duLieu.ngay}
      homNay={duLieu.homNay}
      ngayToiDa={duLieu.ngayToiDa}
      initialNowIso={initialNowIso}
      initialMon={luaChonUrl.mon}
      initialSelection={
        luaChonUrl.sanId && luaChonUrl.tuPhut !== null && luaChonUrl.denPhut !== null
          ? {
              sanId: luaChonUrl.sanId,
              tuPhut: luaChonUrl.tuPhut,
              denPhut: luaChonUrl.denPhut,
            }
          : undefined
      }
      cacSan={duLieu.cacSan}
      bangGia={duLieu.bangGia}
      gioMoCua={duLieu.gioMoCua}
      ngayLe={duLieu.ngayLe}
      thamSo={duLieu.thamSo}
      initialLichGiuCho={duLieu.lichGiuCho}
      nguoiDung={
        nguoiDung
          ? {
              loai: nguoiDung.loai,
              hoTen: nguoiDung.hoTen,
              vaiTro: nguoiDung.vaiTro,
            }
          : null
      }
    />
  );
}

export default function LichTrongPage({ searchParams }: PageProps<"/lich-trong">) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-control)] focus:bg-[var(--forest-primary)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--bg-surface)]"
      >
        Bỏ qua điều hướng, đi tới nội dung chính
      </a>
      <Suspense fallback={<HeaderFallback />}>
        <SiteHeader />
      </Suspense>

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      >
        <header className="flex flex-col gap-2 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[28px]">
              Lưới lịch trống &amp; Đặt sân trực tuyến
            </h1>
            <p className="max-w-3xl text-sm leading-6 text-[var(--ink-secondary)]">
              Theo dõi tình trạng sân Cầu lông, Pickleball và Tennis theo từng khung 30 phút (giờ
              Việt Nam GMT+7). Hệ thống tự động giữ chỗ 10 phút sau khi xác nhận để bạn hoàn tất đặt
              cọc tối thiểu 30%.
            </p>
          </div>
        </header>

        <Suspense fallback={<LichTrongFallback />}>
          <LichTrongNoiDung searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

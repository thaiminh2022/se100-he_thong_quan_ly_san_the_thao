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
  title: "Lịch trống & Đặt sân | Fastfield",
  description: "Xem lịch trống trực tiếp theo sân, khung giờ 30 phút và đặt sân trực tuyến.",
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

  if (duLieu.errorMessage) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-5 text-sm text-[var(--status-amber)]"
      >
        <p className="font-semibold">Chưa thể tải lịch sân</p>
        <p className="mt-1">
          Vui lòng thử lại hoặc{" "}
          <a className="underline" href="tel:02837252002">
            gọi lễ tân 028 3725 2002
          </a>
          .
        </p>
        <a
          href={taoDuongDanLichTrong(luaChonUrl)}
          className="mt-3 inline-flex min-h-11 items-center rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
        >
          Thử tải lại
        </a>
      </div>
    );
  }

  const rawSanId = Array.isArray(params.sanId) ? params.sanId[0] : params.sanId;
  const focusedSanId =
    typeof rawSanId === "string" && rawSanId.trim().length > 0 && rawSanId.trim().length <= 64
      ? rawSanId.trim()
      : undefined;

  return (
    <LuoiLichTrong
      key={`${duLieu.ngay}-${luaChonUrl.mon}-${focusedSanId ?? ""}`}
      cheDo="online"
      initialNgay={duLieu.ngay}
      homNay={duLieu.homNay}
      ngayToiDa={duLieu.ngayToiDa}
      initialNowIso={initialNowIso}
      initialMon={luaChonUrl.mon}
      initialFocusedSanId={focusedSanId}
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
        className="mx-auto w-full max-w-7xl flex-1 space-y-3 sm:space-y-6 px-4 py-4 sm:py-8 sm:px-6 lg:px-8"
      >
        <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-[28px]">Đặt sân</h1>

        <Suspense fallback={<LichTrongFallback />}>
          <LichTrongNoiDung searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

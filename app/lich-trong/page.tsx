import type { Metadata } from "next";
import { Suspense } from "react";
import { LuoiLichTrong } from "@/components/luoi-lich-trong";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { layDuLieuLichTrong } from "@/lib/dat-san/queries";
import type { LoaiMon } from "@/lib/dat-san/types";

export const metadata: Metadata = {
  title: "Lịch trống & Đặt sân | Quản lý Sân Thể thao",
  description:
    "Xem lịch trống trực tiếp theo sân, khung giờ 30 phút (Asia/Ho_Chi_Minh) và đặt sân trực tuyến.",
};

function HeaderFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-16 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
    />
  );
}

function LichTrongFallback() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white xl:col-span-8" />
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white xl:col-span-4" />
      </div>
    </div>
  );
}

function docMonHopLe(raw: string | string[] | undefined): LoaiMon | "tat_ca" {
  if (raw === "cau_long" || raw === "pickleball" || raw === "tennis") {
    return raw;
  }
  return "tat_ca";
}

async function LichTrongNoiDung({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const ngayParam = typeof params.ngay === "string" ? params.ngay : undefined;
  const monParam = docMonHopLe(params.mon);

  const [nguoiDung, duLieu] = await Promise.all([
    layNguoiDungHienTai(),
    layDuLieuLichTrong(ngayParam),
  ]);

  const initialNowIso = new Date().toISOString();

  if (duLieu.errorMessage && duLieu.cacSan.length === 0) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900">
        <p className="font-semibold">Tạm thời chưa tải được dữ liệu lịch trống</p>
        <p className="mt-1">{duLieu.errorMessage}</p>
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
      initialMon={monParam}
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
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Suspense fallback={<HeaderFallback />}>
        <SiteHeader />
      </Suspense>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="space-y-2">
          <p className="text-sm font-semibold text-emerald-700">Lịch sân trực tiếp</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Lưới lịch trống &amp; Đặt sân trực tuyến
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-slate-600">
            Theo dõi tình trạng sân Cầu lông, Pickleball và Tennis theo từng khung 30 phút (giờ Việt
            Nam GMT+7). Hệ thống tự động giữ chỗ 10 phút sau khi xác nhận để bạn hoàn tất đặt cọc
            tối thiểu 30%.
          </p>
        </header>

        <Suspense fallback={<LichTrongFallback />}>
          <LichTrongNoiDung searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

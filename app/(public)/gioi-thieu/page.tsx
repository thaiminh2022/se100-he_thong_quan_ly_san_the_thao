import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Giới thiệu | Fastfield",
  description:
    "Thông tin tổng quan, địa chỉ, giờ mở cửa và liên hệ của Trung tâm Thể thao Đa sân SE100.",
};

interface GioMoCuaRow {
  readonly id: string;
  readonly thu_trong_tuan: number;
  readonly mua: string;
  readonly gio_mo_phut: number;
  readonly gio_dong_phut: number;
  readonly dang_mo_cua: boolean;
}

const TEN_THU: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  0: "Chủ nhật",
};

const THU_TU_NGAY = [1, 2, 3, 4, 5, 6, 0] as const;

const FALLBACK_GIO_MO_CUA: readonly GioMoCuaRow[] = THU_TU_NGAY.map((thu) => ({
  id: `fallback-${thu}`,
  thu_trong_tuan: thu,
  mua: "mac_dinh",
  gio_mo_phut: 360,
  gio_dong_phut: 1320,
  dang_mo_cua: true,
}));

function formatPhut(phut: number): string {
  const gio = Math.floor(phut / 60);
  const ph = phut % 60;
  return `${String(gio).padStart(2, "0")}:${String(ph).padStart(2, "0")}`;
}

async function fetchGioMoCua(): Promise<{
  rows: readonly GioMoCuaRow[];
  tuCoSoDuLieu: boolean;
}> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("gio_mo_cua")
      .select("id, thu_trong_tuan, mua, gio_mo_phut, gio_dong_phut, dang_mo_cua")
      .is("het_han_tu", null);

    if (error || !data || data.length === 0) {
      return { rows: FALLBACK_GIO_MO_CUA, tuCoSoDuLieu: false };
    }

    const typed = [...(data as readonly GioMoCuaRow[])].sort(
      (a, b) =>
        THU_TU_NGAY.indexOf(a.thu_trong_tuan as 0 | 1 | 2 | 3 | 4 | 5 | 6) -
        THU_TU_NGAY.indexOf(b.thu_trong_tuan as 0 | 1 | 2 | 3 | 4 | 5 | 6),
    );
    return { rows: typed, tuCoSoDuLieu: true };
  } catch {
    return { rows: FALLBACK_GIO_MO_CUA, tuCoSoDuLieu: false };
  }
}

async function OpeningHoursCard() {
  const { rows, tuCoSoDuLieu } = await fetchGioMoCua();

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Lịch mở cửa"
        description="Mọi lượt đặt sân chỉ được tiếp nhận khi nằm trọn trong khung giờ mở cửa dưới đây."
        action={
          <StatusBadge tone={tuCoSoDuLieu ? "emerald" : "neutral"} dot={tuCoSoDuLieu}>
            {tuCoSoDuLieu ? "Dữ liệu trực tiếp" : "Lịch chuẩn mặc định"}
          </StatusBadge>
        }
      />

      <div className="p-5">
        <div className="divide-y divide-[var(--border-hairline)]">
          {rows.map((row) => (
            <div key={row.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <span className="font-medium text-[var(--ink-primary)]">
                {TEN_THU[row.thu_trong_tuan] ?? `Thứ ${row.thu_trong_tuan}`}
              </span>
              {row.dang_mo_cua ? (
                <span className="font-ledger font-semibold text-[var(--emerald-ink)]">
                  {formatPhut(row.gio_mo_phut)} – {formatPhut(row.gio_dong_phut)}
                </span>
              ) : (
                <span className="font-medium text-[var(--status-crimson)]">Đóng cửa</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function OpeningHoursFallback() {
  return (
    <div
      aria-busy="true"
      className="h-80 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
    />
  );
}

export default function GioiThieuPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-2xl space-y-3">
        <p className="text-sm font-semibold text-[var(--emerald-ink)]">Về trung tâm</p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Trung tâm Thể thao Đa sân Fastfield
        </h1>
        <p className="text-base leading-7 text-[var(--ink-secondary)]">
          Trung tâm phục vụ tập luyện và thi đấu phong trào với hệ thống sân thể thao thuộc 3 bộ môn
          Cầu lông, Pickleball và Tennis. Hệ thống hỗ trợ đặt sân trực tuyến, đặt tại quầy, canteen
          đồ uống và cho thuê dụng cụ đồng bộ.
        </p>
      </header>

      <Panel className="overflow-hidden">
        <div className="relative aspect-[16/9] max-h-[420px] w-full bg-[var(--forest-primary)]">
          <Image
            src="/images/khong-gian-san.webp"
            alt="Toàn cảnh không gian cụm sân thể thao Fastfield"
            fill
            priority
            sizes="(min-width: 1280px) 1216px, 100vw"
            className="object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
          <p className="absolute bottom-4 left-5 right-5 text-sm font-semibold text-white">
            Khu liên hợp thể thao đa môn — Sân Cầu lông trong nhà, Pickleball có mái che &amp;
            Tennis ngoài trời
          </p>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Panel className="overflow-hidden">
          <div className="relative aspect-[3/2] max-h-56 w-full bg-[var(--bg-subtle)]">
            <Image
              src="/images/tien-ich-quay.webp"
              alt="Quầy lễ tân và dịch vụ hỗ trợ tại Fastfield"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <PanelHeader title="Thông tin địa chỉ & Liên hệ" />

          <div className="space-y-6 p-6">
            <dl className="space-y-4 text-sm">
              <div className="border-b border-[var(--border-hairline)] pb-3">
                <dt className="font-semibold text-[var(--ink-primary)]">Địa chỉ trung tâm</dt>
                <dd className="mt-1 text-[var(--ink-secondary)]">
                  Khu phố 6, phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh
                </dd>
              </div>
              <div className="border-b border-[var(--border-hairline)] pb-3">
                <dt className="font-semibold text-[var(--ink-primary)]">
                  Điện thoại lễ tân / Hỗ trợ đặt sân
                </dt>
                <dd className="mt-1 font-ledger text-[var(--ink-primary)]">028 3725 2002</dd>
              </div>
              <div className="border-b border-[var(--border-hairline)] pb-3">
                <dt className="font-semibold text-[var(--ink-primary)]">Email liên hệ</dt>
                <dd className="mt-1 text-[var(--ink-primary)]">lienhe@trungtamthethao.vn</dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--ink-primary)]">Quy mô &amp; Tiện ích</dt>
                <dd className="mt-1 leading-6 text-[var(--ink-secondary)]">
                  Sân Cầu lông trong nhà (Nhà A), sân Pickleball có mái che (Khu B), sân Tennis
                  ngoài trời (Khu C), quầy lễ tân check-in nhanh, quầy nước giải khát, dịch vụ cho
                  thuê vợt – giày – bóng và bãi giữ xe rộng rãi.
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/san" className={buttonClasses({ variant: "forest" })}>
                Xem danh sách sân
              </Link>
              <Link href="/lich-trong" className={buttonClasses({ variant: "secondary" })}>
                Kiểm tra lịch trống
              </Link>
            </div>
          </div>
        </Panel>

        <Suspense fallback={<OpeningHoursFallback />}>
          <OpeningHoursCard />
        </Suspense>
      </div>
    </div>
  );
}

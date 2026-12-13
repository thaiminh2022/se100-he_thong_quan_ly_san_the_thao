import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Giới thiệu | Quản lý Sân Thể thao",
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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Lịch mở cửa theo ngày (Asia/Ho_Chi_Minh)
        </h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {tuCoSoDuLieu ? "Dữ liệu trực tiếp" : "Lịch chuẩn mặc định"}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Mọi lượt đặt sân chỉ được tiếp nhận khi nằm trọn trong khung giờ mở cửa dưới đây.
      </p>

      <div className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {rows.map((row) => (
          <div key={row.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <span className="font-medium text-slate-900 dark:text-white">
              {TEN_THU[row.thu_trong_tuan] ?? `Thứ ${row.thu_trong_tuan}`}
            </span>
            {row.dang_mo_cua ? (
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                {formatPhut(row.gio_mo_phut)} – {formatPhut(row.gio_dong_phut)}
              </span>
            ) : (
              <span className="font-medium text-rose-600 dark:text-rose-400">Đóng cửa</span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function OpeningHoursFallback() {
  return (
    <div
      aria-busy="true"
      className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    />
  );
}

export default function GioiThieuPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-3xl space-y-3">
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Về trung tâm</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Trung tâm Thể thao Đa sân SE100
        </h1>
        <p className="text-base leading-7 text-slate-600 dark:text-slate-300">
          Trung tâm phục vụ tập luyện và thi đấu phong trào với 20 sân thể thao thuộc 3 bộ môn Cầu
          lông, Pickleball và Tennis. Hệ thống hỗ trợ đặt sân trực tuyến, đặt tại quầy, canteen đồ
          uống và cho thuê dụng cụ đồng bộ.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Thông tin địa chỉ &amp; Liên hệ
          </h2>

          <dl className="space-y-4 text-sm">
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <dt className="font-semibold text-slate-900 dark:text-white">Địa chỉ trung tâm</dt>
              <dd className="mt-1 text-slate-600 dark:text-slate-300">
                Khu phố 6, phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh
              </dd>
            </div>
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <dt className="font-semibold text-slate-900 dark:text-white">
                Điện thoại lễ tân / Hỗ trợ đặt sân
              </dt>
              <dd className="mt-1 font-mono text-slate-700 dark:text-slate-200">028 3725 2002</dd>
            </div>
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <dt className="font-semibold text-slate-900 dark:text-white">Email liên hệ</dt>
              <dd className="mt-1 text-slate-700 dark:text-slate-200">lienhe@trungtamthethao.vn</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900 dark:text-white">
                Quy mô &amp; Tiện ích
              </dt>
              <dd className="mt-1 leading-6 text-slate-600 dark:text-slate-300">
                10 sân Cầu lông trong nhà (Nhà A), 6 sân Pickleball có mái che (Khu B), 4 sân Tennis
                ngoài trời (Khu C), quầy lễ tân check-in nhanh, quầy nước giải khát, dịch vụ cho
                thuê vợt – giày – bóng và bãi giữ xe rộng rãi.
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/san"
              className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Xem danh sách 20 sân
            </Link>
            <Link
              href="/lich-trong"
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Kiểm tra lịch trống
            </Link>
          </div>
        </section>

        <Suspense fallback={<OpeningHoursFallback />}>
          <OpeningHoursCard />
        </Suspense>
      </div>
    </div>
  );
}

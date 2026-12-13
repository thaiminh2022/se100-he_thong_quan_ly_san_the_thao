import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Danh sách sân | Quản lý Sân Thể thao",
  description:
    "Danh sách 20 sân Cầu lông, Pickleball và Tennis kèm trạng thái hoạt động trực tiếp.",
};

type LoaiMon = "cau_long" | "pickleball" | "tennis";
type TrangThaiSan = "trong" | "dang_dung" | "bao_tri";

interface SanRow {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
  readonly loai_mon: LoaiMon;
  readonly suc_chua: number;
  readonly vi_tri: string;
  readonly trang_thai: TrangThaiSan;
  readonly dem_ve_sinh_phut: number;
  readonly ghi_chu: string | null;
}

const THONG_TIN_MON: readonly {
  readonly loai: LoaiMon;
  readonly ten: string;
  readonly moTa: string;
}[] = [
  {
    loai: "cau_long",
    ten: "Cầu lông",
    moTa: "Sân thảm tiêu chuẩn trong nhà (Nhà A · Tầng 1 & Tầng 2).",
  },
  {
    loai: "pickleball",
    ten: "Pickleball",
    moTa: "Sân ngoài trời có mái che thoáng mát (Khu B).",
  },
  {
    loai: "tennis",
    ten: "Tennis",
    moTa: "Sân cứng ngoài trời đạt chuẩn tập luyện & thi đấu (Khu C).",
  },
];

const NHAN_TRANG_THAI: Record<
  TrangThaiSan,
  { readonly label: string; readonly className: string }
> = {
  trong: {
    label: "Trống",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  dang_dung: {
    label: "Đang dùng",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  bao_tri: {
    label: "Bảo trì",
    className: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
  },
};

async function fetchCourts(): Promise<{
  courts: readonly SanRow[];
  errorMessage: string | null;
}> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("san")
      .select(
        "id, ma_san, ten_san, loai_mon, suc_chua, vi_tri, trang_thai, dem_ve_sinh_phut, ghi_chu",
      )
      .order("ma_san", { ascending: true });

    if (error) {
      return {
        courts: [],
        errorMessage: "Không thể tải danh sách sân từ cơ sở dữ liệu lúc này.",
      };
    }

    return {
      courts: (data ?? []) as readonly SanRow[],
      errorMessage: null,
    };
  } catch {
    return {
      courts: [],
      errorMessage: "Hệ thống chưa kết nối được cơ sở dữ liệu để hiển thị danh sách sân.",
    };
  }
}

async function CourtsDirectory() {
  const { courts, errorMessage } = await fetchCourts();

  if (errorMessage) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        <p className="font-semibold">Tạm thời chưa tải được dữ liệu sân trực tiếp</p>
        <p className="mt-1">{errorMessage}</p>
      </div>
    );
  }

  if (courts.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        Hiện chưa có sân nào trong danh mục.
      </div>
    );
  }

  const countTrong = courts.filter((c) => c.trang_thai === "trong").length;
  const countDangDung = courts.filter((c) => c.trang_thai === "dang_dung").length;
  const countBaoTri = courts.filter((c) => c.trang_thai === "bao_tri").length;

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tổng số sân</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{courts.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Trống</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {countTrong}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Đang dùng</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {countDangDung}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Bảo trì</p>
          <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">{countBaoTri}</p>
        </div>
      </div>

      {THONG_TIN_MON.map((nhom) => {
        const danhSach = courts.filter((c) => c.loai_mon === nhom.loai);
        if (danhSach.length === 0) return null;

        return (
          <section key={nhom.loai} className="space-y-4">
            <div className="flex flex-col gap-1 border-b border-slate-200 pb-3 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {nhom.ten} ({danhSach.length} sân)
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{nhom.moTa}</p>
              </div>
              <Link
                href="/bang-gia"
                className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Xem giá {nhom.ten} →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {danhSach.map((san) => {
                const badge = NHAN_TRANG_THAI[san.trang_thai];
                return (
                  <article
                    key={san.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {san.ma_san}
                          </span>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {san.ten_san}
                          </h3>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
                        <p>
                          Vị trí: <span className="font-medium">{san.vi_tri}</span>
                        </p>
                        <p>
                          Sức chứa tiêu chuẩn:{" "}
                          <span className="font-medium">{san.suc_chua} người</span>
                        </p>
                        {san.dem_ve_sinh_phut > 0 ? (
                          <p>
                            Đệm vệ sinh:{" "}
                            <span className="font-medium">{san.dem_ve_sinh_phut} phút</span>
                          </p>
                        ) : null}
                      </div>

                      {san.ghi_chu ? (
                        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                          Ghi chú: {san.ghi_chu}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {san.trang_thai === "bao_tri" ? (
                        <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          Sân đang bảo trì — tạm ngưng nhận đặt mới
                        </span>
                      ) : (
                        <Link
                          href="/lich-trong"
                          className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          Xem lịch trống &amp; đặt sân →
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function CourtsFallback() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        />
      ))}
    </div>
  );
}

export default function DanhSachSanPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            Cơ sở vật chất
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Danh sách sân thể thao
          </h1>
          <p className="text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">
            Theo dõi trạng thái hoạt động của 20 sân Cầu lông, Pickleball và Tennis. Sân ở trạng
            thái Bảo trì sẽ tạm khóa đặt mới cho đến khi khắc phục xong.
          </p>
        </div>

        <Link
          href="/lich-trong"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Mở lưới lịch trống
        </Link>
      </header>

      <Suspense fallback={<CourtsFallback />}>
        <CourtsDirectory />
      </Suspense>
    </div>
  );
}

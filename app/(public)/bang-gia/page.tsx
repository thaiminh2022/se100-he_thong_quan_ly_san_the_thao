import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Bảng giá | Quản lý Sân Thể thao",
  description:
    "Bảng giá thuê sân Cầu lông, Pickleball, Tennis theo khung giờ và loại ngày (Ngày thường, Cuối tuần, Ngày lễ).",
};

type LoaiMon = "cau_long" | "pickleball" | "tennis";
type LoaiNgay = "thuong" | "cuoi_tuan" | "le";

interface BangGiaRow {
  readonly id: string;
  readonly ma_bang_gia: string;
  readonly loai_mon: LoaiMon;
  readonly loai_ngay: LoaiNgay;
  readonly tu_phut: number;
  readonly den_phut: number;
  readonly don_gia_gio: number;
  readonly hieu_luc_tu: string;
  readonly het_han_tu: string | null;
}

const TEN_MON: Record<LoaiMon, string> = {
  cau_long: "Cầu lông",
  pickleball: "Pickleball",
  tennis: "Tennis",
};

const THU_TU_MON: readonly LoaiMon[] = ["cau_long", "pickleball", "tennis"];

const TEN_LOAI_NGAY: Record<LoaiNgay, string> = {
  thuong: "Ngày thường",
  cuoi_tuan: "Cuối tuần",
  le: "Ngày lễ",
};

const THU_TU_NGAY: readonly LoaiNgay[] = ["thuong", "cuoi_tuan", "le"];

const vndFormatter = new Intl.NumberFormat("vi-VN");

function formatVnd(amount: number): string {
  return `${vndFormatter.format(amount)} đ/giờ`;
}

function formatPhut(phut: number): string {
  const gio = Math.floor(phut / 60);
  const ph = phut % 60;
  return `${String(gio).padStart(2, "0")}:${String(ph).padStart(2, "0")}`;
}

function formatNgay(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

async function fetchBangGia(): Promise<{
  rows: readonly BangGiaRow[];
  errorMessage: string | null;
}> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("bang_gia")
      .select(
        "id, ma_bang_gia, loai_mon, loai_ngay, tu_phut, den_phut, don_gia_gio, hieu_luc_tu, het_han_tu",
      )
      .order("tu_phut", { ascending: true });

    if (error) {
      return {
        rows: [],
        errorMessage: "Không thể tải bảng giá từ cơ sở dữ liệu lúc này.",
      };
    }

    return {
      rows: (data ?? []) as readonly BangGiaRow[],
      errorMessage: null,
    };
  } catch {
    return {
      rows: [],
      errorMessage: "Hệ thống chưa kết nối được cơ sở dữ liệu để hiển thị bảng giá.",
    };
  }
}

async function LivePricingSection() {
  const { rows, errorMessage } = await fetchBangGia();

  if (errorMessage) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        <p className="font-semibold">Tạm thời chưa tải được bảng giá trực tiếp</p>
        <p className="mt-1">{errorMessage}</p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        Hiện chưa có dòng giá nào được cấu hình.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {THU_TU_MON.map((mon) => {
        const rowsBySport = rows.filter((r) => r.loai_mon === mon);
        if (rowsBySport.length === 0) return null;

        return (
          <section
            key={mon}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Bảng giá sân {TEN_MON[mon]}
              </h2>
              <Link
                href="/lich-trong"
                className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Đặt sân {TEN_MON[mon]} →
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {THU_TU_NGAY.map((loaiNgay) => {
                const dayRows = rowsBySport
                  .filter((r) => r.loai_ngay === loaiNgay)
                  .sort((a, b) => a.tu_phut - b.tu_phut);

                return (
                  <div
                    key={loaiNgay}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase dark:text-white">
                      {TEN_LOAI_NGAY[loaiNgay]}
                    </h3>

                    {dayRows.length === 0 ? (
                      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        Chưa có khung giờ áp dụng.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2.5">
                        {dayRows.map((row) => (
                          <li
                            key={row.id}
                            className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {formatPhut(row.tu_phut)} – {formatPhut(row.den_phut)}
                              </span>
                              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                                {formatVnd(row.don_gia_gio)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              Mã: <span className="font-mono">{row.ma_bang_gia}</span> · Hiệu lực từ{" "}
                              {formatNgay(row.hieu_luc_tu)}
                              {row.het_han_tu ? ` đến trước ${formatNgay(row.het_han_tu)}` : ""}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function PricingFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        />
      ))}
    </div>
  );
}

export default function BangGiaPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-3xl space-y-2">
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
          Biểu phí minh bạch
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Bảng giá thuê sân theo khung giờ
        </h1>
        <p className="text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">
          Giá hiển thị theo đơn vị VNĐ/giờ và được tính theo từng bước 30 phút. Ngày lễ được ưu tiên
          áp dụng trước Cuối tuần và Ngày thường.
        </p>
      </header>

      <Suspense fallback={<PricingFallback />}>
        <LivePricingSection />
      </Suspense>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Lưu ý về cách tính giá &amp; đặt cọc
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
          <li>
            Lượt đặt có khung giờ giao giữa giờ thấp điểm (06:00–17:00) và cao điểm (17:00–22:00) sẽ
            được tính tách chính xác theo từng đoạn 30 phút.
          </li>
          <li>
            Lượt đặt đã xác nhận sẽ lưu bản chụp bảng giá tại thời điểm đặt; việc điều chỉnh bảng
            giá sau đó không làm thay đổi giá các lượt đã xác nhận.
          </li>
          <li>
            Mức cọc tối thiểu mặc định là <strong>30% tiền sân</strong>; phần còn lại thanh toán khi
            check-out cùng các dịch vụ phát sinh (nếu có).
          </li>
        </ul>
      </section>
    </div>
  );
}

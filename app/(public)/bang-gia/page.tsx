import { connection } from "next/server";
import { layNgayHienTaiVN } from "@/lib/dat-san/types";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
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

async function fetchBangGia(ngay: string): Promise<{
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
      .or(`het_han_tu.is.null,het_han_tu.gt.${ngay}`)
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
  await connection();
  const ngay = layNgayHienTaiVN();
  const { rows, errorMessage } = await fetchBangGia(ngay);

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-5 text-sm text-[var(--status-amber)]"
      >
        <p className="font-semibold">Chưa thể tải bảng giá</p>
        <p className="mt-1">
          Vui lòng thử lại hoặc{" "}
          <a className="underline" href="tel:02837252002">
            gọi lễ tân 028 3725 2002
          </a>
          .
        </p>
        <a
          href="/bang-gia"
          className="mt-3 inline-flex min-h-11 items-center rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
        >
          Thử tải lại
        </a>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <Panel className="p-6 text-sm text-[var(--ink-secondary)]">
        Hiện chưa có dòng giá nào được cấu hình.
      </Panel>
    );
  }

  return (
    <div className="space-y-8">
      {THU_TU_MON.map((mon) => {
        const rowsBySport = rows.filter((r) => r.loai_mon === mon);
        if (rowsBySport.length === 0) return null;

        return (
          <Panel key={mon} className="overflow-hidden">
            <PanelHeader
              title={`Bảng giá sân ${TEN_MON[mon]}`}
              action={
                <Link
                  href={`/lich-trong?mon=${mon}`}
                  className="text-xs font-semibold text-[var(--forest-primary)] hover:underline"
                >
                  Đặt sân {TEN_MON[mon]} →
                </Link>
              }
            />

            <div className="grid grid-cols-1 gap-px bg-[var(--border-hairline)] lg:grid-cols-3">
              {THU_TU_NGAY.map((loaiNgay) => {
                const dayRows = rowsBySport
                  .filter((r) => r.loai_ngay === loaiNgay)
                  .sort((a, b) => a.tu_phut - b.tu_phut);

                return (
                  <div key={loaiNgay} className="bg-[var(--bg-surface)] p-5">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                      <h3 className="text-xs font-bold tracking-wider text-[var(--ink-primary)] uppercase">
                        {TEN_LOAI_NGAY[loaiNgay]}
                      </h3>
                      <StatusBadge tone={loaiNgay === "le" ? "amber" : "neutral"} shape="tag">
                        {dayRows.length} khung
                      </StatusBadge>
                    </div>

                    {dayRows.length === 0 ? (
                      <p className="mt-3 text-xs text-[var(--ink-muted)]">
                        Chưa có khung giờ áp dụng.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[var(--border-hairline)]">
                        {dayRows.map((row) => (
                          <li key={row.id} className="py-3">
                            {row.hieu_luc_tu > ngay && (
                              <StatusBadge tone="amber">
                                Sắp áp dụng từ {formatNgay(row.hieu_luc_tu)}
                              </StatusBadge>
                            )}
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-ledger text-sm font-semibold text-[var(--ink-primary)]">
                                {formatPhut(row.tu_phut)} – {formatPhut(row.den_phut)}
                              </span>
                              <span className="font-ledger text-sm font-bold text-[var(--emerald-ink)]">
                                {formatVnd(row.don_gia_gio)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[var(--ink-muted)]">
                              Mã: <span className="font-ledger">{row.ma_bang_gia}</span> · Hiệu lực
                              từ {formatNgay(row.hieu_luc_tu)}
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
          </Panel>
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
          className="h-56 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        />
      ))}
    </div>
  );
}

export default function BangGiaPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
            Biểu phí minh bạch
          </p>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-4xl">
            Bảng giá thuê sân theo khung giờ
          </h1>
          <p className="text-sm leading-6 text-[var(--ink-secondary)] sm:text-base">
            Giá hiển thị theo đơn vị VNĐ/giờ và được tính theo từng bước 30 phút. Ngày lễ được ưu
            tiên áp dụng trước Cuối tuần và Ngày thường.
          </p>
        </div>

        <Link
          href="/lich-trong"
          className={buttonClasses({ variant: "accent", size: "lg", className: "shrink-0" })}
        >
          Xem lịch trống &amp; đặt sân
        </Link>
      </header>

      <Suspense fallback={<PricingFallback />}>
        <LivePricingSection />
      </Suspense>

      <Panel className="overflow-hidden">
        <PanelHeader title="Lưu ý về cách tính giá & đặt cọc" />
        <ul className="list-disc space-y-2 px-8 py-5 text-sm leading-6 text-[var(--ink-secondary)]">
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
      </Panel>
    </div>
  );
}

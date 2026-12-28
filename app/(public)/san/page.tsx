import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { MetricStrip, Panel, PanelHeader, type MetricItem } from "@/components/ui/panel";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Danh sách sân | Fastfield",
  description: "Danh sách sân Cầu lông, Pickleball và Tennis kèm trạng thái hoạt động trực tiếp.",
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
  readonly anh: string;
}[] = [
  {
    loai: "cau_long",
    ten: "Cầu lông",
    moTa: "Sân thảm tiêu chuẩn trong nhà (Nhà A · Tầng 1 & Tầng 2).",
    anh: "/images/san-cau-long.webp",
  },
  {
    loai: "pickleball",
    ten: "Pickleball",
    moTa: "Sân ngoài trời có mái che thoáng mát (Khu B).",
    anh: "/images/san-pickleball.webp",
  },
  {
    loai: "tennis",
    ten: "Tennis",
    moTa: "Sân cứng ngoài trời đạt chuẩn tập luyện & thi đấu (Khu C).",
    anh: "/images/san-tennis.webp",
  },
];

const NHAN_TRANG_THAI: Record<TrangThaiSan, { readonly label: string; readonly tone: BadgeTone }> =
  {
    trong: { label: "Sẵn sàng", tone: "emerald" },
    dang_dung: { label: "Đang sử dụng", tone: "amber" },
    bao_tri: { label: "Bảo trì", tone: "crimson" },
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
      <div
        role="alert"
        className="rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-5 text-sm text-[var(--status-amber)]"
      >
        <p className="font-semibold">Tạm thời chưa tải được dữ liệu sân trực tiếp</p>
        <p className="mt-1">{errorMessage}</p>
      </div>
    );
  }

  if (courts.length === 0) {
    return (
      <Panel className="p-6 text-sm text-[var(--ink-secondary)]">
        Hiện chưa có sân nào trong danh mục. Vui lòng kiểm tra lại sau hoặc liên hệ quầy lễ tân.
      </Panel>
    );
  }

  const countTrong = courts.filter((c) => c.trang_thai === "trong").length;
  const countDangDung = courts.filter((c) => c.trang_thai === "dang_dung").length;
  const countBaoTri = courts.filter((c) => c.trang_thai === "bao_tri").length;

  const summaryMetrics: readonly MetricItem[] = [
    {
      label: "Tổng số sân",
      value: String(courts.length),
      detail: "3 khu vực thi đấu",
      accent: "default",
    },
    {
      label: "Sẵn sàng",
      value: String(countTrong),
      detail: "Có thể chọn đặt lịch",
      accent: "emerald",
    },
    {
      label: "Đang sử dụng",
      value: String(countDangDung),
      detail: "Đang có khách trên sân",
      accent: "amber",
    },
    {
      label: "Bảo trì",
      value: String(countBaoTri),
      detail: "Tạm khóa đặt mới",
      accent: countBaoTri > 0 ? "crimson" : "default",
    },
  ];

  return (
    <div className="space-y-8">
      <MetricStrip items={summaryMetrics} tone="surface" columns={4} />

      {THONG_TIN_MON.map((nhom) => {
        const danhSach = courts.filter((c) => c.loai_mon === nhom.loai);
        if (danhSach.length === 0) return null;

        return (
          <Panel key={nhom.loai} className="overflow-hidden">
            <PanelHeader
              title={`${nhom.ten} (${danhSach.length} sân)`}
              description={nhom.moTa}
              action={
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <Link
                    href={`/lich-trong?mon=${nhom.loai}`}
                    className="text-[var(--forest-primary)] hover:underline"
                  >
                    Lịch trống {nhom.ten} →
                  </Link>
                  <Link href="/bang-gia" className="text-[var(--ink-muted)] hover:underline">
                    Bảng giá
                  </Link>
                </div>
              }
            />

            <div className="grid grid-cols-1 gap-px bg-[var(--border-hairline)] md:grid-cols-2 lg:grid-cols-3">
              {danhSach.map((san) => {
                const badge = NHAN_TRANG_THAI[san.trang_thai];
                const dangBaoTri = san.trang_thai === "bao_tri";
                return (
                  <article
                    key={san.id}
                    className={`group flex flex-col justify-between bg-[var(--bg-surface)] ${
                      dangBaoTri ? "" : "transition-colors hover:bg-[var(--bg-canvas)]/60"
                    }`}
                  >
                    <div>
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--forest-primary)]">
                        {dangBaoTri ? (
                          <Image
                            src={nhom.anh}
                            alt={san.ten_san}
                            fill
                            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                            className="object-cover grayscale opacity-75"
                          />
                        ) : (
                          <Link href={`/lich-trong?mon=${san.loai_mon}`} className="block h-full">
                            <Image
                              src={nhom.anh}
                              alt={san.ten_san}
                              fill
                              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </Link>
                        )}
                        <span className="font-ledger absolute top-2.5 left-2.5 rounded-[var(--radius-control)] bg-black/60 px-2 py-0.5 text-xs font-bold text-white backdrop-blur-[2px]">
                          {san.ma_san}
                        </span>
                        <div className="absolute top-2.5 right-2.5">
                          <StatusBadge tone={badge.tone} dot>
                            {badge.label}
                          </StatusBadge>
                        </div>
                      </div>

                      <div className="space-y-2.5 p-5">
                        <h3 className="text-base font-bold text-[var(--ink-primary)]">
                          {dangBaoTri ? (
                            san.ten_san
                          ) : (
                            <Link
                              href={`/lich-trong?mon=${san.loai_mon}`}
                              className="hover:text-[var(--forest-primary)] hover:underline"
                            >
                              {san.ten_san}
                            </Link>
                          )}
                        </h3>

                        <div className="space-y-1 text-sm text-[var(--ink-secondary)]">
                          <p>
                            Vị trí:{" "}
                            <span className="font-medium text-[var(--ink-primary)]">
                              {san.vi_tri}
                            </span>
                          </p>
                          <p>
                            Sức chứa tiêu chuẩn:{" "}
                            <span className="font-ledger font-medium text-[var(--ink-primary)]">
                              {san.suc_chua} người
                            </span>
                          </p>
                          {san.dem_ve_sinh_phut > 0 ? (
                            <p>
                              Đệm vệ sinh:{" "}
                              <span className="font-ledger font-medium text-[var(--ink-primary)]">
                                {san.dem_ve_sinh_phut} phút
                              </span>
                            </p>
                          ) : null}
                        </div>

                        {san.ghi_chu ? (
                          <p className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
                            Ghi chú: {san.ghi_chu}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {dangBaoTri ? (
                      <div className="border-t border-[var(--border-hairline)] px-5 py-3">
                        <span className="text-xs font-medium text-[var(--status-crimson)]">
                          Sân đang bảo trì — tạm ngưng nhận đặt mới
                        </span>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </Panel>
        );
      })}
    </div>
  );
}

function CourtsFallback() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="h-44 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        />
      ))}
    </div>
  );
}

export default function DanhSachSanPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
            Cơ sở vật chất
          </p>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-4xl">
            Danh sách sân thể thao
          </h1>
          <p className="text-sm leading-6 text-[var(--ink-secondary)] sm:text-base">
            Theo dõi trạng thái hoạt động của các sân Cầu lông, Pickleball và Tennis. Sân ở trạng
            thái Bảo trì sẽ tạm khóa đặt mới cho đến khi khắc phục xong.
          </p>
        </div>

        <Link
          href="/lich-trong"
          className={buttonClasses({ variant: "accent", size: "lg", className: "shrink-0" })}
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

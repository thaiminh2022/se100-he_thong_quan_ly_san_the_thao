import { connection } from "next/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/ui/button";
import { CourtZoneSchematic, type CourtSchematicItem } from "@/components/ui/court-zone-schematic";
import { IconArrowRight } from "@/components/ui/icons";
import { MetricStrip, type MetricItem } from "@/components/ui/panel";
import {
  dinhDangPhut,
  dinhDangTienVnd,
  layNgayHienTaiVN,
  layThuTrongTuanVN,
} from "@/lib/dat-san/types";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Fastfield",
  description:
    "Đặt sân Cầu lông, Pickleball, Tennis trực tuyến theo giờ thực tế – Trung tâm Thể thao SE100.",
};

interface GioMoCuaSummaryRow {
  readonly gio_mo_phut: number;
  readonly gio_dong_phut: number;
  readonly dang_mo_cua: boolean;
}

interface LiveStats {
  readonly tongSan: number | null;
  readonly sanTrong: number | null;
  readonly sanDangDung: number | null;
  readonly sanBaoTri: number | null;
  readonly sanRows: readonly CourtSchematicItem[];
  readonly gioMoCuaText: string;
  readonly chinhSachCoc: string;
  readonly tuCoSoDuLieu: boolean;
}

const FALLBACK_STATS: LiveStats = {
  tongSan: null,
  sanTrong: null,
  sanDangDung: null,
  sanBaoTri: null,
  sanRows: [],
  gioMoCuaText: "06:00 – 22:00",
  chinhSachCoc: "Xem khi đặt sân",
  tuCoSoDuLieu: false,
};

async function fetchLiveStats(): Promise<LiveStats> {
  await connection();
  try {
    const homNay = layNgayHienTaiVN();
    const thuHomNay = layThuTrongTuanVN(homNay);
    const supabase = createPublicClient();
    const [
      { data: sanRows, error: sanError },
      { data: gioRows, error: gioError },
      { data: thamSo },
    ] = await Promise.all([
      supabase
        .from("san")
        .select("ma_san, loai_mon, trang_thai")
        .order("ma_san", { ascending: true }),
      supabase
        .from("gio_mo_cua")
        .select("gio_mo_phut, gio_dong_phut, dang_mo_cua")
        .eq("thu_trong_tuan", thuHomNay)
        .lte("hieu_luc_tu", homNay)
        .or(`het_han_tu.is.null,het_han_tu.gt.${homNay}`)
        .order("hieu_luc_tu", { ascending: false })
        .limit(1),
      supabase
        .from("tham_so_he_thong")
        .select("khoa, gia_tri")
        .in("khoa", ["thoi_gian_giu_cho_phut", "ty_le_coc_toi_thieu"]),
    ]);

    if (sanError || !sanRows || sanRows.length === 0) {
      return FALLBACK_STATS;
    }

    const cauHinh = new Map(thamSo?.map((row) => [row.khoa, row.gia_tri]));
    const phut = Number(cauHinh.get("thoi_gian_giu_cho_phut"));
    const tyLe = Number(cauHinh.get("ty_le_coc_toi_thieu"));
    const typedSanRows = sanRows as readonly CourtSchematicItem[];
    const sanTrong = typedSanRows.filter((s) => s.trang_thai === "trong").length;
    const sanDangDung = typedSanRows.filter((s) => s.trang_thai === "dang_dung").length;
    const sanBaoTri = typedSanRows.filter((s) => s.trang_thai === "bao_tri").length;

    let gioMoCuaText = FALLBACK_STATS.gioMoCuaText;
    if (!gioError && gioRows && gioRows.length > 0) {
      const todayHours = gioRows[0] as GioMoCuaSummaryRow;
      gioMoCuaText = todayHours.dang_mo_cua
        ? `${dinhDangPhut(todayHours.gio_mo_phut)} – ${dinhDangPhut(todayHours.gio_dong_phut)}`
        : "Đóng cửa hôm nay";
    }

    return {
      tongSan: typedSanRows.length,
      sanTrong,
      sanDangDung,
      sanBaoTri,
      sanRows: typedSanRows,
      gioMoCuaText,
      chinhSachCoc: phut > 0 && tyLe > 0 ? `${phut} phút · ${tyLe}%` : FALLBACK_STATS.chinhSachCoc,
      tuCoSoDuLieu: true,
    };
  } catch {
    return FALLBACK_STATS;
  }
}

async function HeroLiveDataBand() {
  const stats = await fetchLiveStats();

  const metrics: readonly MetricItem[] = [
    {
      label: "Tổng quy mô sân",
      value: stats.tongSan !== null ? `${stats.tongSan} sân` : "Đa bộ môn",
      detail: "3 bộ môn thi đấu chuẩn",
      accent: "default",
    },
    {
      label: "Sân sẵn sàng",
      value:
        stats.tuCoSoDuLieu && stats.sanTrong !== null && stats.tongSan !== null
          ? `${stats.sanTrong} / ${stats.tongSan}`
          : "Chưa đồng bộ",
      detail:
        stats.tuCoSoDuLieu && stats.sanDangDung !== null && stats.sanBaoTri !== null
          ? `${stats.sanDangDung} đang dùng · ${stats.sanBaoTri} bảo trì`
          : "Xem trạng thái trực tiếp tại Lịch trống",
      accent: "emerald",
    },
    {
      label: "Giờ mở cửa hôm nay",
      value: stats.gioMoCuaText,
      detail: "Mở cửa tất cả các ngày",
      accent: "default",
    },
    {
      label: "Giữ chỗ & Cọc tối thiểu",
      value: stats.chinhSachCoc,
      detail: "Sau khi xác nhận đặt sân",
      accent: "default",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 sm:space-y-6 lg:col-span-7">
          <h1 className="text-3xl font-bold tracking-[-0.025em] text-[var(--bg-surface)] sm:text-5xl sm:leading-[1.08]">
            Tìm sân trống. Đặt giờ chơi.
          </h1>
          <p className="max-w-xl text-base leading-7 text-[var(--forest-text)]">
            Cầu lông, Pickleball và Tennis tại Linh Trung, TP. Thủ Đức. Xem giá và tiền cọc trước
            khi đặt.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center pt-1">
            <Link
              href="/lich-trong"
              className={buttonClasses({ variant: "hero-accent", size: "lg" })}
            >
              <span>Xem lịch trống &amp; Đặt sân</span>
              <IconArrowRight size={16} />
            </Link>
            <Link href="/san" className={buttonClasses({ variant: "on-dark", size: "lg" })}>
              Khám phá hệ thống sân
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <CourtZoneSchematic
            sanTrong={stats.sanTrong ?? 0}
            sanDangDung={stats.sanDangDung ?? 0}
            sanBaoTri={stats.sanBaoTri ?? 0}
            sanRows={stats.sanRows}
            tuCoSoDuLieu={stats.tuCoSoDuLieu}
          />
        </div>
      </div>

      <MetricStrip items={metrics} tone="forest" columns={4} />
    </div>
  );
}

function HeroLiveFallback() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <div className="h-12 w-5/6 animate-pulse rounded-[var(--radius-control)] bg-white/10" />
          <div className="h-12 w-3/4 animate-pulse rounded-[var(--radius-control)] bg-white/10" />
          <div className="h-16 w-full max-w-xl animate-pulse rounded-[var(--radius-control)] bg-white/8" />
        </div>
        <div className="h-64 animate-pulse rounded-[var(--radius-panel)] bg-white/8 lg:col-span-5" />
      </div>
      <div className="h-24 animate-pulse rounded-[var(--radius-panel)] bg-white/8" />
    </div>
  );
}

const CAC_BO_MON = [
  {
    slug: "cau_long",
    ten: "Cầu lông",
    maKhu: "Nhà A",
    soSan: "Sân thảm trong nhà",
    viTri: "Nhà A · Tầng 1 & Tầng 2",
    anh: "/images/san-cau-long.webp",
    moTa: "Thảm PVC tiêu chuẩn thi đấu, hệ thống đèn chống chói và thông gió ổn định suốt khung giờ tối.",
  },
  {
    slug: "pickleball",
    ten: "Pickleball",
    maKhu: "Khu B",
    soSan: "Sân có mái che",
    viTri: "Khu B · Ngoài trời có mái che",
    anh: "/images/san-pickleball.webp",
    moTa: "Mặt sân acrylic độ nảy đồng đều, vạch khu vực kitchen sắc nét và mái che thoáng khí cả ngày lẫn tối.",
  },
  {
    slug: "tennis",
    ten: "Tennis",
    maKhu: "Khu C",
    soSan: "Sân cứng ngoài trời",
    viTri: "Khu C · Sân cứng ngoài trời",
    anh: "/images/san-tennis.webp",
    moTa: "Sân cứng tiêu chuẩn khoảng chạy biên rộng, hàng rào an toàn và đèn chiếu sáng công suất cao.",
  },
] as const;

async function fetchGiaTuTheoMon(): Promise<
  Partial<Record<"cau_long" | "pickleball" | "tennis", number>>
> {
  try {
    const supabase = createPublicClient();
    const ngay = layNgayHienTaiVN();
    const { data, error } = await supabase
      .from("bang_gia")
      .select("loai_mon, don_gia_gio")
      .lte("hieu_luc_tu", ngay)
      .or(`het_han_tu.is.null,het_han_tu.gt.${ngay}`);
    if (error || !data) return {};
    const ketQua: Partial<Record<"cau_long" | "pickleball" | "tennis", number>> = {};
    for (const row of data as {
      loai_mon: "cau_long" | "pickleball" | "tennis";
      don_gia_gio: number;
    }[]) {
      const hienTai = ketQua[row.loai_mon];
      if (hienTai === undefined || row.don_gia_gio < hienTai) {
        ketQua[row.loai_mon] = row.don_gia_gio;
      }
    }
    return ketQua;
  } catch {
    return {};
  }
}

async function DanhSachBoMonBand() {
  await connection();
  const giaTuTheoMon = await fetchGiaTuTheoMon();

  return (
    <div className="mt-6 grid grid-cols-1 divide-y divide-[var(--border-hairline)] overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:grid-cols-3 md:divide-x md:divide-y-0">
      {CAC_BO_MON.map((mon) => {
        const giaThapNhat = giaTuTheoMon[mon.slug];
        return (
          <article key={mon.ten} className="group flex flex-col justify-between">
            <div>
              <Link
                href={`/lich-trong?mon=${mon.slug}`}
                className="relative block aspect-[16/10] w-full overflow-hidden bg-[var(--forest-primary)]"
              >
                <Image
                  src={mon.anh}
                  alt={`Sân ${mon.ten} tại Fastfield`}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <span className="font-ledger absolute bottom-3 left-4 rounded-[var(--radius-control)] bg-black/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-[2px]">
                  {mon.maKhu} · {mon.soSan}
                </span>
              </Link>

              <div className="p-6 pb-0">
                <div className="flex items-baseline justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
                  <h3 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
                    {mon.ten}
                  </h3>
                  <span className="font-ledger text-sm font-bold text-[var(--emerald-ink)]">
                    {giaThapNhat !== undefined
                      ? `Từ ${dinhDangTienVnd(giaThapNhat)}/giờ`
                      : "Theo khung giờ"}
                  </span>
                </div>

                <p className="mt-3 text-xs font-medium text-[var(--ink-muted)]">{mon.viTri}</p>
                <p className="mt-2.5 text-sm leading-6 text-[var(--ink-secondary)]">{mon.moTa}</p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] px-6 py-4 text-sm font-semibold">
              <Link
                href={`/lich-trong?mon=${mon.slug}`}
                className="inline-flex items-center gap-1.5 text-[var(--forest-primary)] hover:text-[var(--emerald-accent)] hover:underline"
              >
                <span>Đặt lịch ngay</span>
                <IconArrowRight size={14} />
              </Link>
              <Link
                href="/bang-gia"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:underline"
              >
                Xem bảng giá
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

const CAC_BUOC_DAT_SAN = [
  {
    buoc: "Bước 1",
    tieuDe: "Chọn sân & khung giờ 30 phút",
    moTa: "Xem trạng thái Trống, Giữ chỗ, Đã đặt và Bảo trì đồng bộ tức thì.",
  },
  {
    buoc: "Bước 2",
    tieuDe: "Giữ chỗ và đặt cọc",
    moTa: "Xem chính sách hủy trước khi xác nhận và thanh toán trong thời hạn giữ chỗ.",
  },
  {
    buoc: "Bước 3",
    tieuDe: "Nhận sân và thanh toán tại quầy",
    moTa: "Bạn có thể mua đồ uống và thuê dụng cụ khi đến sân.",
  },
] as const;

export default function HomePage() {
  return (
    <div>
      {/* Committed Forest Green Architectural Opening */}
      <section className="relative overflow-hidden border-b border-[var(--forest-deep)] bg-[var(--forest-primary)] py-10 sm:py-14 lg:py-16">
        <Image
          src="/images/hero-trung-tam.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--forest-primary)]/95 via-[var(--forest-primary)]/85 to-[var(--forest-primary)]/72"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<HeroLiveFallback />}>
            <HeroLiveDataBand />
          </Suspense>
        </div>
      </section>

      {/* Unified 3-Discipline Architectural Ledger */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[28px]">
              Chọn môn thể thao
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[var(--ink-secondary)]">
              Xem khu vực, giá thuê và lịch trống theo môn.
            </p>
          </div>
          <Link
            href="/san"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--forest-primary)] hover:text-[var(--emerald-accent)] hover:underline whitespace-nowrap"
          >
            <span>Xem chi tiết tất cả sân</span>
            <IconArrowRight size={15} />
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="mt-6 h-56 animate-pulse rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
          }
        >
          <DanhSachBoMonBand />
        </Suspense>
      </section>

      {/* Warm Stone Editorial Booking Protocol Band */}
      <section className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-5">
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[28px]">
                Quy trình đặt sân đơn giản, không trùng lịch
              </h2>
              <p className="text-sm leading-6 text-[var(--ink-secondary)]">
                Khách vãng lai có thể xem lịch trống, bảng giá và quy định bất cứ lúc nào. Tạo tài
                khoản để tự giữ chỗ trực tuyến hoặc nhờ lễ tân đặt hộ trực tiếp tại quầy trên cùng
                cơ chế chống xung đột.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/dang-ky" className={buttonClasses({ variant: "forest", size: "md" })}>
                  Đăng ký tài khoản
                </Link>
                <Link
                  href="/quy-dinh"
                  className={buttonClasses({ variant: "secondary", size: "md" })}
                >
                  Đọc quy định đặt sân
                </Link>
              </div>
            </div>

            <ol className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-7">
              {CAC_BUOC_DAT_SAN.map((item) => (
                <li
                  key={item.buoc}
                  className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                >
                  <span className="font-ledger text-xs font-bold uppercase tracking-wider text-[var(--emerald-ink)] sm:col-span-2">
                    {item.buoc}
                  </span>
                  <div className="sm:col-span-10">
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">{item.tieuDe}</p>
                    <p className="mt-1 text-sm leading-6 text-[var(--ink-secondary)]">
                      {item.moTa}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { StatusBadge } from "@/components/ui/badge";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { laNgayHopLeYYYYMMDD, layNgayHienTaiVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import {
  BaoCaoNangCaoPanel,
  type BaoCaoNangCaoData,
  type CongNoKhachCoDinhData,
  type KhachHangKhuyenMaiData,
} from "./bao-cao-nang-cao-panel";
import { BaoCaoPanel, type BaoCaoTongHopData } from "./bao-cao-panel";
import { SoCaiPanel } from "./so-cai-panel";

export const metadata: Metadata = {
  title: "Kế toán & Doanh thu | Quản lý Sân Thể thao",
};

export type TabKeToan = "doanh-thu" | "cong-no-ca" | "chi-phi-kho" | "so-cai";

const CAC_TAB_KE_TOAN: readonly { readonly id: TabKeToan; readonly label: string }[] = [
  { id: "doanh-thu", label: "Doanh thu" },
  { id: "cong-no-ca", label: "Công nợ & Ca" },
  { id: "chi-phi-kho", label: "Chi phí & Kho" },
  { id: "so-cai", label: "Sổ cái" },
];

function docTabKeToan(raw?: string): TabKeToan {
  if (raw === "cong-no-ca" || raw === "chi-phi-kho" || raw === "so-cai") {
    return raw;
  }
  return "doanh-thu";
}

function taoUrlKeToan(params: {
  tab: TabKeToan;
  tuNgay: string;
  denNgay: string;
  loaiKy: string;
}): string {
  const sp = new URLSearchParams({
    tab: params.tab,
    tuNgay: params.tuNgay,
    denNgay: params.denNgay,
    loaiKy: params.loaiKy,
  });
  return `/ke-toan?${sp.toString()}`;
}

async function KeToanNoiDung({
  searchParams,
}: {
  readonly searchParams: Promise<{
    readonly tuNgay?: string;
    readonly denNgay?: string;
    readonly loaiKy?: string;
    readonly tab?: string;
  }>;
}) {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "ke_toan"]);
  const sp = await searchParams;
  const tuNgay = laNgayHopLeYYYYMMDD(sp.tuNgay) ? sp.tuNgay : "2026-11-16";
  const denNgay = laNgayHopLeYYYYMMDD(sp.denNgay) ? sp.denNgay : "2026-11-22";
  const loaiKy =
    sp.loaiKy === "tuan" || sp.loaiKy === "thang" || sp.loaiKy === "ngay" ? sp.loaiKy : "ngay";
  const tab = docTabKeToan(sp.tab);

  const supabase = await createClient();

  const [
    { data: baoCaoRaw, error: baoCaoError },
    { data: giaoDich, error: gdError },
    { data: congNoRaw },
    { data: nangCaoRaw },
    { data: khKmRaw },
  ] = await Promise.all([
    supabase.rpc("bao_cao_tong_hop", {
      p_tu_ngay: tuNgay,
      p_den_ngay: denNgay,
      p_loai_ky: loaiKy,
    }),
    supabase
      .from("thanh_toan")
      .select("id, ma_giao_dich, loai, so_tien, phuong_thuc, trang_thai, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.rpc("bao_cao_cong_no_khach_co_dinh"),
    supabase.rpc("bao_cao_nang_cao", {
      p_tu_ngay: tuNgay,
      p_den_ngay: denNgay,
    }),
    supabase.rpc("bao_cao_khach_hang_khuyen_mai", {
      p_tu_ngay: tuNgay,
      p_den_ngay: denNgay,
    }),
  ]);

  const baoCao =
    baoCaoRaw && typeof baoCaoRaw === "object" && !Array.isArray(baoCaoRaw)
      ? (baoCaoRaw as unknown as BaoCaoTongHopData)
      : null;

  const congNo =
    congNoRaw && typeof congNoRaw === "object" && !Array.isArray(congNoRaw)
      ? (congNoRaw as unknown as CongNoKhachCoDinhData)
      : null;

  const nangCao =
    nangCaoRaw && typeof nangCaoRaw === "object" && !Array.isArray(nangCaoRaw)
      ? (nangCaoRaw as unknown as BaoCaoNangCaoData)
      : null;

  const khachHangKm =
    khKmRaw && typeof khKmRaw === "object" && !Array.isArray(khKmRaw)
      ? (khKmRaw as unknown as KhachHangKhuyenMaiData)
      : null;

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Kế toán & doanh thu"
      duongDanHienTai="/ke-toan"
    >
      <div className="space-y-6">
        <header className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[28px]">
              Kế toán &amp; Báo cáo doanh thu, lấp đầy
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-[var(--ink-secondary)]">
              Tổng hợp trực tiếp từ dữ liệu thực tế theo giờ Việt Nam (GMT+7), tách bạch doanh thu
              tiền sân đã hoàn thành và dòng tiền thu/hoàn bất biến.
            </p>
          </div>
          <div className="shrink-0">
            <StatusBadge tone="neutral" shape="tag">
              Chủ trung tâm &amp; Kế toán
            </StatusBadge>
          </div>
        </header>

        <nav
          aria-label="Phân mục báo cáo kế toán"
          className="flex flex-nowrap gap-1 overflow-x-auto border-b border-[var(--border-hairline)]"
        >
          {CAC_TAB_KE_TOAN.map((item) => {
            const active = item.id === tab;
            return (
              <a
                key={item.id}
                href={taoUrlKeToan({ tab: item.id, tuNgay, denNgay, loaiKy })}
                aria-current={active ? "page" : undefined}
                className={`min-h-11 sm:min-h-10 inline-flex shrink-0 items-center border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "border-[var(--forest-primary)] text-[var(--forest-primary)]"
                    : "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {baoCaoError ? (
          <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4 text-sm text-[var(--status-crimson)]">
            Không thể tải báo cáo tổng hợp: {baoCaoError.message}
          </div>
        ) : baoCao ? (
          <BaoCaoPanel baoCao={baoCao} tab={tab} />
        ) : null}

        <BaoCaoNangCaoPanel
          tab={tab}
          congNo={congNo}
          nangCao={nangCao}
          khachHangKm={khachHangKm}
          ngayMacDinh={layNgayHienTaiVN()}
        />

        {tab === "so-cai" ? (
          gdError ? (
            <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4 text-sm text-[var(--status-crimson)]">
              Không thể tải dữ liệu giao dịch: {gdError.message}
            </div>
          ) : (
            <SoCaiPanel giaoDich={giaoDich ?? []} />
          )
        ) : null}
      </div>
    </PortalShell>
  );
}

export default function KeToanPage({
  searchParams,
}: {
  readonly searchParams: Promise<{
    readonly tuNgay?: string;
    readonly denNgay?: string;
    readonly loaiKy?: string;
    readonly tab?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang kiểm tra quyền truy cập kế toán...
        </div>
      }
    >
      <KeToanNoiDung searchParams={searchParams} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { laNgayHopLeYYYYMMDD, layNgayHienTaiVN, taoMocThoiGianVN } from "@/lib/dat-san/types";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { DailyBookingsPanel, type LuotDatTrongNgayItem } from "./daily-bookings-panel";

export const metadata: Metadata = {
  title: "Lịch hôm nay & Check-in | Quản lý Sân Thể thao",
};

async function LichHomNayNoiDung({
  searchParams,
}: {
  readonly searchParams: Promise<{ readonly ngay?: string }>;
}) {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan"]);
  const sp = await searchParams;
  const ngay = laNgayHopLeYYYYMMDD(sp.ngay) ? sp.ngay : layNgayHienTaiVN();

  const batDauIso = taoMocThoiGianVN(ngay, 0).toISOString();
  const ketThucIso = taoMocThoiGianVN(ngay, 24 * 60).toISOString();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("luot_dat")
    .select(
      `
      id,
      ma_dat,
      bat_dau,
      ket_thuc,
      trang_thai,
      trang_thai_thanh_toan,
      tong_du_kien,
      tien_coc_yeu_cau,
      san:san_id ( ma_san, ten_san ),
      khach_hang:khach_hang_id ( ma_khach, ho_ten, so_dien_thoai )
    `,
    )
    .gte("bat_dau", batDauIso)
    .lt("bat_dau", ketThucIso)
    .order("bat_dau", { ascending: true });

  const danhSach = ((data ?? []) as unknown as LuotDatTrongNgayItem[]).map((item) => ({
    ...item,
    san: Array.isArray(item.san) ? (item.san[0] ?? null) : item.san,
    khach_hang: Array.isArray(item.khach_hang) ? (item.khach_hang[0] ?? null) : item.khach_hang,
  }));

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Lịch hôm nay & Check-in"
    >
      <div className="space-y-6">
        <Panel className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
            Vận hành quầy lễ tân
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Danh sách lượt đặt trong ngày
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Theo dõi thứ tự thời gian, thực hiện Check-in khi khách đến và Check-out để mở hóa đơn
            gộp.
          </p>
        </Panel>

        {error ? (
          <div
            role="alert"
            className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4 text-sm text-[var(--status-crimson)]"
          >
            {chuanHoaLoiCSDL(error, "Không thể tải danh sách lượt đặt.")}
          </div>
        ) : (
          <DailyBookingsPanel ngay={ngay} danhSach={danhSach} />
        )}
      </div>
    </PortalShell>
  );
}

export default function LichHomNayPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ readonly ngay?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang tải danh sách lịch trong ngày…
        </div>
      }
    >
      <LichHomNayNoiDung searchParams={searchParams} />
    </Suspense>
  );
}

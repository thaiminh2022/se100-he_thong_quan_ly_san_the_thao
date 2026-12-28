import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Panel } from "@/components/ui/panel";
import { type KetQuaPhuPhiQuaGio, PhuPhiQuaGio } from "@/domain/phu-phi-qua-gio";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { conHieuLucGiuCho } from "@/lib/dat-san/tinh-toan-lich";
import {
  type LichGiuChoItem,
  laNgayHopLeYYYYMMDD,
  layNgayHienTaiVN,
  taoMocThoiGianVN,
} from "@/lib/dat-san/types";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { DailyBookingsPanel, type LuotDatTrongNgayItem } from "./daily-bookings-panel";

export const metadata: Metadata = {
  title: "Lịch hôm nay & Check-in | Fastfield",
};

interface LuotDatTruyVan extends LuotDatTrongNgayItem {
  readonly san_id: string;
  readonly tien_san: number;
}

async function LichHomNayNoiDung({
  searchParams,
}: {
  readonly searchParams: Promise<{ readonly ngay?: string }>;
}) {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan"]);
  const sp = await searchParams;
  const ngay = laNgayHopLeYYYYMMDD(sp.ngay) ? sp.ngay : layNgayHienTaiVN();

  const batDauIso = taoMocThoiGianVN(ngay, 0).toISOString();
  const ketThucIso = taoMocThoiGianVN(ngay, 24 * 60 + 120).toISOString();

  const supabase = await createClient();
  const [{ data, error }, { data: thamSoRows }, { data: lichRows }] = await Promise.all([
    supabase
      .from("luot_dat")
      .select(
        `
        id,
        ma_dat,
        san_id,
        tien_san,
        bat_dau,
        ket_thuc,
        created_at,
        trang_thai,
        trang_thai_thanh_toan,
        tong_du_kien,
        tien_coc_yeu_cau,
        san:san_id ( ma_san, ten_san ),
        khach_hang:khach_hang_id ( ma_khach, ho_ten, so_dien_thoai )
      `,
      )
      .gte("bat_dau", batDauIso)
      .lt("bat_dau", taoMocThoiGianVN(ngay, 24 * 60).toISOString())
      .order("bat_dau", { ascending: true }),
    supabase
      .from("tham_so_he_thong")
      .select("khoa, gia_tri")
      .in("khoa", ["choi_qua_gio_phu_phi_phut", "buoc_thoi_gian_phut"]),
    supabase
      .from("lich_giu_cho")
      .select(
        "id, san_id, bat_dau, ket_thuc, trang_thai, het_han_giu_cho, loai_nguon, dem_ve_sinh_phut",
      )
      .lt("bat_dau", ketThucIso)
      .gt("ket_thuc", batDauIso),
  ]);

  const rawList = (data ?? []) as unknown as LuotDatTruyVan[];
  const danhSach: LuotDatTrongNgayItem[] = rawList.map((item) => ({
    ...item,
    san: Array.isArray(item.san) ? (item.san[0] ?? null) : item.san,
    khach_hang: Array.isArray(item.khach_hang) ? (item.khach_hang[0] ?? null) : item.khach_hang,
  }));

  const thamSoMap = new Map((thamSoRows ?? []).map((r) => [r.khoa, r.gia_tri]));
  const nguongRaw = Number.parseInt(thamSoMap.get("choi_qua_gio_phu_phi_phut") ?? "15", 10);
  const buocRaw = Number.parseInt(thamSoMap.get("buoc_thoi_gian_phut") ?? "30", 10);
  const nguongPhut = Number.isInteger(nguongRaw) && nguongRaw >= 0 ? nguongRaw : 15;
  const buocPhut = Number.isInteger(buocRaw) && buocRaw > 0 ? buocRaw : 30;
  const boTinhQuaGio = new PhuPhiQuaGio({ nguongPhut, buocPhut });

  const now = new Date();
  const nowMs = now.getTime();
  const lichTheoSan = new Map<string, LichGiuChoItem[]>();
  for (const l of (lichRows ?? []) as LichGiuChoItem[]) {
    const arr = lichTheoSan.get(l.san_id) ?? [];
    arr.push(l);
    lichTheoSan.set(l.san_id, arr);
  }

  const canhBaoQuaGio: Record<string, KetQuaPhuPhiQuaGio> = {};
  for (const item of rawList) {
    if (item.trang_thai !== "dang_su_dung") continue;
    const batDau = new Date(item.bat_dau);
    const ketThuc = new Date(item.ket_thuc);
    const ketThucMs = ketThuc.getTime();
    const cuaSoKeMs = ketThucMs + buocPhut * 60_000;
    const lichCuaSan = lichTheoSan.get(item.san_id) ?? [];
    const coLichChanKe = lichCuaSan.some((l) => {
      if (!conHieuLucGiuCho(l, nowMs)) return false;
      const lBatDau = new Date(l.bat_dau).getTime();
      const lKetThuc = new Date(l.ket_thuc).getTime() + (l.dem_ve_sinh_phut ?? 0) * 60_000;
      return lBatDau >= ketThucMs && lBatDau < cuaSoKeMs && lKetThuc > ketThucMs;
    });
    const kq = boTinhQuaGio.tinhDeXuat({
      batDau,
      ketThuc,
      thoiDiemKiemTra: now,
      tienSan: item.tien_san,
      sanKeTiepTrong: !coLichChanKe,
    });
    if (kq.canCanhBao) {
      canhBaoQuaGio[item.id] = kq;
    }
  }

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
          <DailyBookingsPanel ngay={ngay} danhSach={danhSach} canhBaoQuaGio={canhBaoQuaGio} />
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

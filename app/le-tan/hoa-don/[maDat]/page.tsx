import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import type { TrangThaiLuotDat, TrangThaiThanhToan } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import {
  type ChiTietHoaDonRow,
  type GiaoDichRow,
  type HangHoaOption,
  HoaDonPanel,
  type PhieuThueRow,
} from "./hoa-don-panel";

export const metadata: Metadata = {
  title: "Hóa đơn gộp & Thu tiền | Fastfield",
};

async function HoaDonNoiDung({ params }: { readonly params: Promise<{ readonly maDat: string }> }) {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan", "ke_toan"]);
  const { maDat } = await params;
  let decodedMaDat: string;
  try {
    decodedMaDat = decodeURIComponent(maDat);
  } catch {
    notFound();
  }

  const supabase = await createClient();
  const { data: ld } = await supabase
    .from("luot_dat")
    .select(
      `
      id, ma_dat, bat_dau, ket_thuc, tien_san, tien_coc_yeu_cau, trang_thai, trang_thai_thanh_toan,
      san:san_id ( ma_san, ten_san ),
      khach_hang:khach_hang_id ( ho_ten, so_dien_thoai )
    `,
    )
    .eq("ma_dat", decodedMaDat)
    .maybeSingle();

  if (!ld) {
    return (
      <PortalShell
        nguoiDung={{
          hoTen: nguoiDung.hoTen,
          email: nguoiDung.email,
          vaiTro: nguoiDung.vaiTro,
        }}
        tieuDe="Hóa đơn gộp"
      >
        <Panel className="border-[var(--status-crimson-line)] p-6 space-y-3">
          <h1 className="text-lg font-bold text-[var(--ink-primary)]">Không tìm thấy lượt đặt</h1>
          <Link
            href="/le-tan/hom-nay"
            className="text-sm font-semibold text-[var(--emerald-ink)] hover:underline"
          >
            ← Quay lại lịch hôm nay
          </Link>
        </Panel>
      </PortalShell>
    );
  }

  const [ctRes, ptRes, gdRes, hhRes, caRes] = await Promise.all([
    supabase
      .from("chi_tiet_hoa_don")
      .select("id, loai, ten_muc, so_luong, don_gia, thanh_tien, ma_giam_gia, created_at")
      .eq("luot_dat_id", ld.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("phieu_thue_dung_cu")
      .select(
        "id, ma_phieu_thue, so_luong, don_gia_thue, tien_coc_dung_cu, trang_thai, da_hoan_coc_dung_cu, hang_hoa:hang_hoa_id ( ten_hang, gia_thue, tien_coc_mac_dinh, gia_tri_mua_moi )",
      )
      .eq("luot_dat_id", ld.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("thanh_toan")
      .select(
        "id, ma_giao_dich, loai, phuong_thuc, ma_tham_chieu, so_tien, trang_thai, tien_khach_dua, tien_tra_lai, created_at",
      )
      .eq("luot_dat_id", ld.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("hang_hoa_dung_cu")
      .select(
        "id, ma_hang, ten_hang, loai, don_vi, so_luong_kha_dung, gia_ban, gia_thue, tien_coc_mac_dinh",
      )
      .order("ma_hang", { ascending: true }),
    supabase
      .from("ca_lam")
      .select("id, ma_ca")
      .eq("nhan_vien_id", nguoiDung.nhanVienId)
      .eq("trang_thai", "dang_mo")
      .maybeSingle(),
  ]);

  const sanRaw = Array.isArray(ld.san) ? ld.san[0] : ld.san;
  const khRaw = Array.isArray(ld.khach_hang) ? ld.khach_hang[0] : ld.khach_hang;

  const phieuThue: PhieuThueRow[] = (ptRes.data ?? []).map((p) => {
    const hh = Array.isArray(p.hang_hoa) ? p.hang_hoa[0] : p.hang_hoa;
    const hhObj = hh as {
      ten_hang?: string;
      gia_thue?: number;
      tien_coc_mac_dinh?: number;
      gia_tri_mua_moi?: number;
    } | null;
    return {
      id: p.id,
      ma_phieu_thue: p.ma_phieu_thue,
      ten_hang: hhObj?.ten_hang ?? "Dụng cụ",
      so_luong: p.so_luong,
      don_gia_thue: p.don_gia_thue,
      tien_coc_dung_cu: p.tien_coc_dung_cu,
      gia_thue: hhObj?.gia_thue ?? p.don_gia_thue,
      tien_coc_mac_dinh: hhObj?.tien_coc_mac_dinh ?? p.tien_coc_dung_cu,
      gia_tri_mua_moi: hhObj?.gia_tri_mua_moi ?? 0,
      trang_thai: p.trang_thai,
      da_hoan_coc_dung_cu: p.da_hoan_coc_dung_cu,
    };
  });

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe={`Hóa đơn ${ld.ma_dat}`}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <Link
            href="/le-tan/hom-nay"
            className="text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            ← Quay lại lịch hôm nay
          </Link>
          <Link
            href={`/dat-san/${encodeURIComponent(ld.ma_dat)}`}
            className="text-sm font-medium text-[var(--emerald-ink)] hover:underline"
          >
            Xem chi tiết lượt đặt
          </Link>
        </div>

        <HoaDonPanel
          vaiTro={nguoiDung.vaiTro}
          caDangMo={caRes.data ? { id: caRes.data.id, ma_ca: caRes.data.ma_ca } : null}
          luotDat={{
            id: ld.id,
            ma_dat: ld.ma_dat,
            bat_dau: ld.bat_dau,
            ket_thuc: ld.ket_thuc,
            tien_san: ld.tien_san,
            tien_coc_yeu_cau: ld.tien_coc_yeu_cau,
            trang_thai: ld.trang_thai as TrangThaiLuotDat,
            trang_thai_thanh_toan: ld.trang_thai_thanh_toan as TrangThaiThanhToan,
            san_ten: sanRaw ? `${sanRaw.ma_san} – ${sanRaw.ten_san}` : "—",
            khach_hang_ten: khRaw?.ho_ten ?? "—",
            khach_hang_sdt: khRaw?.so_dien_thoai ?? null,
          }}
          chiTiet={(ctRes.data ?? []) as readonly ChiTietHoaDonRow[]}
          phieuThue={phieuThue}
          giaoDich={(gdRes.data ?? []) as readonly GiaoDichRow[]}
          danhMucHang={(hhRes.data ?? []) as readonly HangHoaOption[]}
        />
      </div>
    </PortalShell>
  );
}

export default function HoaDonPage({
  params,
}: {
  readonly params: Promise<{ readonly maDat: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang tải hóa đơn gộp…
        </div>
      }
    >
      <HoaDonNoiDung params={params} />
    </Suspense>
  );
}

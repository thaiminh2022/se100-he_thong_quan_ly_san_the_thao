import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Panel } from "@/components/ui/panel";
import { yeuCauDangNhap } from "@/lib/auth/session";
import type { SanItem } from "@/lib/dat-san/types";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { type LuotAnhHuongRow, SuCoPanel, type SuCoRow } from "./su-co-panel";

export const metadata: Metadata = {
  title: "Sự cố & Đóng sân | Quản lý Sân Thể thao",
};

async function SuCoNoiDung() {
  const nguoiDung = await yeuCauDangNhap();
  const supabase = await createClient();
  const publicClient = createPublicClient();

  const laNhanVien = nguoiDung.loai === "nhan_vien" && !!nguoiDung.vaiTro;
  const laQuanLyQuay =
    laNhanVien && (nguoiDung.vaiTro === "chu_trung_tam" || nguoiDung.vaiTro === "le_tan");

  const [sanRes, scRes] = await Promise.all([
    publicClient
      .from("san")
      .select(
        "id, ma_san, ten_san, loai_mon, suc_chua, vi_tri, trang_thai, dem_ve_sinh_phut, ghi_chu",
      )
      .order("ma_san", { ascending: true }),
    supabase
      .from("su_co")
      .select(
        `
        id, ma_ticket, san_id, vi_tri_chi_tiet, muc_do, chan_dat_san, mo_ta,
        trang_thai, nguoi_bao_ten, nguoi_bao_vai_tro, chi_phi, ket_qua_xu_ly, created_at,
        san:san_id ( ma_san, ten_san )
      `,
      )
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const danhSachSan = (sanRes.data ?? []) as readonly SanItem[];
  const sanBaoTriIds = danhSachSan.filter((s) => s.trang_thai === "bao_tri").map((s) => s.id);

  let luotAnhHuong: LuotAnhHuongRow[] = [];
  if (laQuanLyQuay && sanBaoTriIds.length > 0) {
    const { data: ldData } = await supabase
      .from("luot_dat")
      .select(
        `
        id, ma_dat, san_id, bat_dau, ket_thuc, trang_thai,
        san:san_id ( ma_san, ten_san ),
        khach_hang:khach_hang_id ( ho_ten, email )
      `,
      )
      .in("san_id", sanBaoTriIds)
      .in("trang_thai", ["cho_coc", "da_xac_nhan"])
      .gt("ket_thuc", new Date().toISOString())
      .order("bat_dau", { ascending: true });

    luotAnhHuong = (ldData ?? []).map((item) => {
      const s = Array.isArray(item.san) ? item.san[0] : item.san;
      const k = Array.isArray(item.khach_hang) ? item.khach_hang[0] : item.khach_hang;
      return {
        id: item.id,
        ma_dat: item.ma_dat,
        san_id: item.san_id,
        bat_dau: item.bat_dau,
        ket_thuc: item.ket_thuc,
        trang_thai: item.trang_thai,
        san_ten: s ? `${s.ma_san} – ${s.ten_san}` : "—",
        khach_ten: (k as { ho_ten?: string } | null)?.ho_ten ?? "—",
        khach_email: (k as { email?: string | null } | null)?.email ?? null,
      };
    });
  }

  const danhSachTicket = ((scRes.data ?? []) as unknown as SuCoRow[]).map((row) => ({
    ...row,
    san: Array.isArray(row.san) ? (row.san[0] ?? null) : row.san,
  }));

  const noiDungChinh = (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-crimson)]">
          Quản lý sự cố &amp; Đóng sân · G2, G3, T10
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Ticket sự cố sân &amp; Xử lý lượt đặt bị ảnh hưởng
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Ticket nhân viên có tùy chọn chặn đặt sân sẽ chuyển sân sang Bảo trì ngay; ticket do khách
          báo chặn sân sau khi Lễ tân hoặc Chủ trung tâm xác nhận. Sân mở lại khi toàn bộ ticket mở
          trên sân được khắc phục.
        </p>
      </Panel>

      <SuCoPanel
        laNhanVien={laNhanVien}
        laQuanLyQuay={laQuanLyQuay}
        danhSachSan={danhSachSan}
        danhSachTicket={danhSachTicket}
        luotAnhHuong={luotAnhHuong}
      />
    </div>
  );

  if (laNhanVien && nguoiDung.vaiTro) {
    return (
      <PortalShell
        nguoiDung={{
          hoTen: nguoiDung.hoTen,
          email: nguoiDung.email,
          vaiTro: nguoiDung.vaiTro,
        }}
        tieuDe="Sự cố & Đóng sân"
      >
        {noiDungChinh}
      </PortalShell>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {noiDungChinh}
      </main>
      <SiteFooter />
    </div>
  );
}

export default function SuCoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang tải danh sách sự cố...
        </div>
      }
    >
      <SuCoNoiDung />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import {
  type HangHoaKhoRow,
  type PhieuBaoHongRow,
  type PhieuKhoLichSuRow,
  type PhieuThueDangMoRow,
  VatTuManager,
  type YeuCauBoSungRow,
} from "./vat-tu-manager";

export const metadata: Metadata = {
  title: "Kho & Vật tư | Quản lý Sân Thể thao",
};

async function VatTuNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "quan_ly_vat_tu"]);
  const supabase = await createClient();

  const [hhRes, ptRes, pkRes, bsRes, bhRes] = await Promise.all([
    supabase
      .from("hang_hoa_dung_cu")
      .select(
        "id, ma_hang, ten_hang, loai, don_vi, ton_kho, so_luong_kha_dung, muc_canh_bao, gia_ban, gia_thue, tien_coc_mac_dinh, gia_tri_mua_moi, tinh_trang",
      )
      .order("ma_hang", { ascending: true }),
    supabase
      .from("phieu_thue_dung_cu")
      .select(
        `
        id, ma_phieu_thue, so_luong, tien_coc_dung_cu, thoi_diem_thue,
        luot_dat:luot_dat_id ( ma_dat ),
        hang_hoa:hang_hoa_id ( ten_hang, gia_thue, tien_coc_mac_dinh, gia_tri_mua_moi )
      `,
      )
      .eq("trang_thai", "dang_thue")
      .order("thoi_diem_thue", { ascending: false }),
    supabase
      .from("phieu_kho")
      .select(
        `
        id, ma_phieu, loai_phieu, ghi_chu, created_at,
        nhan_vien:nhan_vien_id ( ho_ten ),
        chi_tiet:chi_tiet_phieu_kho (
          so_luong, don_gia,
          hang_hoa:hang_hoa_id ( ten_hang )
        )
      `,
      )
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("yeu_cau_bo_sung_kho")
      .select(
        "id, ma_yeu_cau, so_luong_de_xuat, trang_thai, ghi_chu, created_at, hang_hoa:hang_hoa_id(ma_hang, ten_hang)",
      )
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("phieu_bao_hong_tai_san")
      .select(
        "id, ma_phieu, so_luong, tinh_trang, muc_do_hu_hong, muc_den_de_xuat, muc_den_xac_nhan, ly_do, created_at, hang_hoa:hang_hoa_id(ten_hang), luot_dat:luot_dat_id(ma_dat)",
      )
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const dangThue: PhieuThueDangMoRow[] = (ptRes.data ?? []).map((p) => {
    const ld = Array.isArray(p.luot_dat) ? p.luot_dat[0] : p.luot_dat;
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
      so_luong: p.so_luong,
      tien_coc_dung_cu: p.tien_coc_dung_cu,
      thoi_diem_thue: p.thoi_diem_thue,
      ma_dat: (ld as { ma_dat?: string } | null)?.ma_dat ?? "—",
      ten_hang: hhObj?.ten_hang ?? "Dụng cụ",
      gia_thue: hhObj?.gia_thue ?? 0,
      tien_coc_mac_dinh: hhObj?.tien_coc_mac_dinh ?? 0,
      gia_tri_mua_moi: hhObj?.gia_tri_mua_moi ?? 0,
    };
  });

  const yeuCauBoSung: YeuCauBoSungRow[] = (bsRes.data ?? []).map((yc) => {
    const hh = Array.isArray(yc.hang_hoa) ? yc.hang_hoa[0] : yc.hang_hoa;
    const hhObj = hh as { ma_hang?: string; ten_hang?: string } | null;
    return {
      id: yc.id,
      ma_yeu_cau: yc.ma_yeu_cau,
      so_luong_de_xuat: yc.so_luong_de_xuat,
      trang_thai: yc.trang_thai,
      ghi_chu: yc.ghi_chu,
      created_at: yc.created_at,
      ten_hang: hhObj ? `${hhObj.ma_hang ?? ""} - ${hhObj.ten_hang ?? ""}` : "Hàng hóa",
    };
  });

  const phieuBaoHong: PhieuBaoHongRow[] = (bhRes.data ?? []).map((bh) => {
    const hh = Array.isArray(bh.hang_hoa) ? bh.hang_hoa[0] : bh.hang_hoa;
    const ld = Array.isArray(bh.luot_dat) ? bh.luot_dat[0] : bh.luot_dat;
    return {
      id: bh.id,
      ma_phieu: bh.ma_phieu,
      so_luong: bh.so_luong,
      tinh_trang: bh.tinh_trang,
      muc_do_hu_hong: bh.muc_do_hu_hong,
      muc_den_de_xuat: bh.muc_den_de_xuat,
      muc_den_xac_nhan: bh.muc_den_xac_nhan,
      ly_do: bh.ly_do,
      created_at: bh.created_at,
      ten_hang: (hh as { ten_hang?: string } | null)?.ten_hang ?? "Dụng cụ",
      ma_dat: (ld as { ma_dat?: string } | null)?.ma_dat ?? "—",
    };
  });

  const lichSuPhieu: PhieuKhoLichSuRow[] = (pkRes.data ?? []).map((pk) => {
    const nv = Array.isArray(pk.nhan_vien) ? pk.nhan_vien[0] : pk.nhan_vien;
    const ctRaw = Array.isArray(pk.chi_tiet) ? pk.chi_tiet : [];
    return {
      id: pk.id,
      ma_phieu: pk.ma_phieu,
      loai_phieu: pk.loai_phieu,
      ghi_chu: pk.ghi_chu,
      created_at: pk.created_at,
      nhan_vien_ten: (nv as { ho_ten?: string } | null)?.ho_ten ?? "—",
      chi_tiet: ctRaw.map((c) => {
        const hh = Array.isArray(c.hang_hoa) ? c.hang_hoa[0] : c.hang_hoa;
        return {
          ten_hang: (hh as { ten_hang?: string } | null)?.ten_hang ?? "Hàng hóa",
          so_luong: c.so_luong,
          don_gia: c.don_gia,
        };
      }),
    };
  });

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Kho & vật tư"
    >
      <div className="space-y-6">
        <Panel className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-plum)]">
              Quản lý kho &amp; dụng cụ
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              Nhập, xuất kho &amp; Theo dõi dụng cụ cho thuê
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Mọi biến động tồn kho đều ghi qua phiếu truy vết và không cho phép tồn kho âm.
            </p>
          </div>
          <a
            href="/api/xuat-bao-cao/vat-tu"
            download
            className="inline-flex min-h-11 sm:min-h-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)]"
          >
            Xuất CSV tồn kho
          </a>
        </Panel>

        {hhRes.error ? (
          <div
            role="alert"
            className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4 text-sm text-[var(--status-crimson)]"
          >
            {chuanHoaLoiCSDL(hhRes.error, "Không thể tải danh mục vật tư.")}
          </div>
        ) : (
          <VatTuManager
            matHang={(hhRes.data ?? []) as readonly HangHoaKhoRow[]}
            dangThue={dangThue}
            lichSuPhieu={lichSuPhieu}
            yeuCauBoSung={yeuCauBoSung}
            phieuBaoHong={phieuBaoHong}
          />
        )}
      </div>
    </PortalShell>
  );
}

export default function VatTuPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang kiểm tra quyền truy cập kho vật tư…
        </div>
      }
    >
      <VatTuNoiDung />
    </Suspense>
  );
}

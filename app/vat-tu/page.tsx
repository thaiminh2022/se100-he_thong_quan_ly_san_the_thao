import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  type HangHoaKhoRow,
  type PhieuKhoLichSuRow,
  type PhieuThueDangMoRow,
  VatTuManager,
} from "./vat-tu-manager";

export const metadata: Metadata = {
  title: "Kho & Vật tư | Quản lý Sân Thể thao",
};

async function VatTuNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "quan_ly_vat_tu"]);
  const supabase = await createClient();

  const [hhRes, ptRes, pkRes] = await Promise.all([
    supabase
      .from("hang_hoa_dung_cu")
      .select(
        "id, ma_hang, ten_hang, loai, don_vi, ton_kho, so_luong_kha_dung, muc_canh_bao, gia_ban, gia_thue, tien_coc_mac_dinh, tinh_trang",
      )
      .order("ma_hang", { ascending: true }),
    supabase
      .from("phieu_thue_dung_cu")
      .select(
        `
        id, ma_phieu_thue, so_luong, tien_coc_dung_cu, thoi_diem_thue,
        luot_dat:luot_dat_id ( ma_dat ),
        hang_hoa:hang_hoa_id ( ten_hang )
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
  ]);

  const dangThue: PhieuThueDangMoRow[] = (ptRes.data ?? []).map((p) => {
    const ld = Array.isArray(p.luot_dat) ? p.luot_dat[0] : p.luot_dat;
    const hh = Array.isArray(p.hang_hoa) ? p.hang_hoa[0] : p.hang_hoa;
    return {
      id: p.id,
      ma_phieu_thue: p.ma_phieu_thue,
      so_luong: p.so_luong,
      tien_coc_dung_cu: p.tien_coc_dung_cu,
      thoi_diem_thue: p.thoi_diem_thue,
      ma_dat: (ld as { ma_dat?: string } | null)?.ma_dat ?? "—",
      ten_hang: (hh as { ten_hang?: string } | null)?.ten_hang ?? "Dụng cụ",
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
      duongDanHienTai="/vat-tu"
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            Quản lý kho &amp; dụng cụ · E2, E3
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Nhập, xuất kho &amp; Theo dõi dụng cụ cho thuê
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Mọi biến động tồn kho đều ghi qua phiếu truy vết và không cho phép tồn kho âm.
          </p>
        </div>

        {hhRes.error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Không thể tải danh mục vật tư: {hhRes.error.message}
          </div>
        ) : (
          <VatTuManager
            matHang={(hhRes.data ?? []) as readonly HangHoaKhoRow[]}
            dangThue={dangThue}
            lichSuPhieu={lichSuPhieu}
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
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-500">
          Đang kiểm tra quyền truy cập kho vật tư...
        </div>
      }
    >
      <VatTuNoiDung />
    </Suspense>
  );
}

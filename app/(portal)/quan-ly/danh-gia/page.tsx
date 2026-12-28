import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { DanhGiaPanel, type DanhGiaQuanLyItem, type YeuCauDuLieuItem } from "./danh-gia-panel";

export const metadata: Metadata = {
  title: "Đánh giá & Quyền riêng tư | Fastfield",
};

function layMot<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

async function DanhGiaNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan"]);
  const supabase = await createClient();

  const [{ data: dgRows }, { data: ycRows }] = await Promise.all([
    supabase
      .from("phan_hoi_danh_gia")
      .select(
        "id, so_sao, noi_dung, trang_thai, phan_hoi_quan_ly, anh_dinh_kem, created_at, luot_dat:luot_dat_id(ma_dat), khach_hang:khach_hang_id(ho_ten), san:san_id(ma_san, ten_san)",
      )
      .order("created_at", { ascending: false })
      .limit(50),
    nguoiDung.vaiTro === "chu_trung_tam"
      ? supabase
          .from("yeu_cau_du_lieu_ca_nhan")
          .select(
            "id, loai_yeu_cau, ly_do, trang_thai, ghi_chu_xu_ly, created_at, khach_hang:khach_hang_id(ma_khach, ho_ten)",
          )
          .order("created_at", { ascending: false })
          .limit(30)
      : Promise.resolve({ data: [] }),
  ]);

  const danhSachDanhGia: DanhGiaQuanLyItem[] = (dgRows ?? []).map((row) => {
    const ld = layMot(row.luot_dat as { ma_dat: string } | { ma_dat: string }[] | null);
    const kh = layMot(row.khach_hang as { ho_ten: string } | { ho_ten: string }[] | null);
    const san = layMot(
      row.san as { ma_san: string; ten_san: string } | { ma_san: string; ten_san: string }[] | null,
    );
    return {
      id: row.id,
      so_sao: row.so_sao,
      noi_dung: row.noi_dung,
      trang_thai: row.trang_thai,
      phan_hoi_quan_ly: row.phan_hoi_quan_ly,
      anh_dinh_kem: row.anh_dinh_kem ?? [],
      created_at: row.created_at,
      luot_dat_ma: ld?.ma_dat ?? "",
      khach_hang_ten: kh?.ho_ten ?? "Khách hàng",
      san_ten: san ? `${san.ma_san} - ${san.ten_san}` : "",
    };
  });

  const danhSachYeuCau: YeuCauDuLieuItem[] = (ycRows ?? []).map((row) => {
    const kh = layMot(
      row.khach_hang as
        { ma_khach: string; ho_ten: string } | { ma_khach: string; ho_ten: string }[] | null,
    );
    return {
      id: row.id,
      loai_yeu_cau: row.loai_yeu_cau,
      ly_do: row.ly_do,
      trang_thai: row.trang_thai,
      ghi_chu_xu_ly: row.ghi_chu_xu_ly,
      created_at: row.created_at,
      khach_hang_ten: kh?.ho_ten ?? "Khách hàng",
      khach_hang_ma: kh?.ma_khach ?? "",
    };
  });

  return (
    <DanhGiaPanel
      danhSachDanhGia={danhSachDanhGia}
      danhSachYeuCau={danhSachYeuCau}
      laChuTrungTam={nguoiDung.vaiTro === "chu_trung_tam"}
    />
  );
}

export default function QuanLyDanhGiaPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Chăm sóc khách hàng
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Đánh giá lượt chơi & Yêu cầu dữ liệu cá nhân
        </h1>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">
            Đang tải danh sách đánh giá…
          </Panel>
        }
      >
        <DanhGiaNoiDung />
      </Suspense>
    </div>
  );
}

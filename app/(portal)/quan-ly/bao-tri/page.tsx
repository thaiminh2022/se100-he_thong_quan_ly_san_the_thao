import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layNgayHienTaiVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import { BaoTriPanel } from "./bao-tri-panel";

export const metadata: Metadata = {
  title: "Lịch bảo trì định kỳ | Quản lý Sân Thể thao",
};

async function BaoTriNoiDung() {
  await yeuCauVaiTro(["chu_trung_tam", "le_tan"]);
  const supabase = await createClient();

  const [{ data: cacSan }, { data: cacNhanVien }, { data: danhSach }] = await Promise.all([
    supabase.from("san").select("id, ma_san, ten_san").order("ma_san", { ascending: true }),
    supabase
      .from("nhan_vien")
      .select("id, ho_ten, vai_tro")
      .eq("trang_thai", "hoat_dong")
      .order("ho_ten", { ascending: true }),
    supabase
      .from("lich_bao_tri")
      .select(
        "id, ma_bao_tri, san_id, bat_dau, ket_thuc, mo_ta, nhan_vien_phu_trach_id, dinh_ky_tuan, chi_phi, trang_thai",
      )
      .order("bat_dau", { ascending: false })
      .limit(50),
  ]);

  return (
    <BaoTriPanel
      cacSan={cacSan ?? []}
      cacNhanVien={cacNhanVien ?? []}
      danhSach={danhSach ?? []}
      ngayMacDinh={layNgayHienTaiVN()}
    />
  );
}

export default function QuanLyBaoTriPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Bảo trì định kỳ (G6) · Chủ trung tâm & Lễ tân
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Lịch bảo trì sân định kỳ
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Lên lịch thay lưới, sửa đèn, bảo dưỡng mặt sân và chặn đặt sân tự động trong khung giờ bảo
          trì.
        </p>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">Đang tải lịch bảo trì...</Panel>
        }
      >
        <BaoTriNoiDung />
      </Suspense>
    </div>
  );
}

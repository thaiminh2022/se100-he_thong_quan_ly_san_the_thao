import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layNgayHienTaiVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import { LichLapLaiPanel } from "./lich-lap-lai-panel";

export const metadata: Metadata = {
  title: "Lịch lặp lại khách cố định | Quản lý Sân Thể thao",
};

async function LichLapLaiNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan"]);
  const supabase = await createClient();

  const [{ data: cacSan }, { data: cacKhach }, { data: danhSachChuoi }] = await Promise.all([
    supabase
      .from("san")
      .select("id, ma_san, ten_san, dem_ve_sinh_phut")
      .neq("trang_thai", "bao_tri")
      .order("ma_san", { ascending: true }),
    supabase
      .from("khach_hang")
      .select("id, ma_khach, ho_ten, so_dien_thoai, la_khach_co_dinh")
      .eq("trang_thai", "hoat_dong")
      .order("ho_ten", { ascending: true })
      .limit(100),
    supabase
      .from("lich_lap_lai")
      .select(
        "id, ma_chuoi, san_id, khach_hang_id, ngay_bat_dau, tu_phut, den_phut, so_tuan, trang_thai, ghi_chu",
      )
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Lịch lặp lại khách cố định"
    >
      <div className="space-y-6">
        <Panel className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
            Khách cố định (C7) · Chủ trung tâm & Lễ tân
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Đặt lịch lặp lại theo tháng / quý
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Tạo chuỗi lượt đặt hằng tuần (ví dụ 8 tuần) cho khách cố định, giữ nguyên bản chụp giá
            và kiểm tra xung đột trên từng tuần.
          </p>
        </Panel>

        <LichLapLaiPanel
          cacSan={cacSan ?? []}
          cacKhach={cacKhach ?? []}
          danhSachChuoi={danhSachChuoi ?? []}
          ngayMacDinh={layNgayHienTaiVN()}
        />
      </div>
    </PortalShell>
  );
}

export default function LichLapLaiPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang tải quản lý lịch lặp lại...
        </div>
      }
    >
      <LichLapLaiNoiDung />
    </Suspense>
  );
}

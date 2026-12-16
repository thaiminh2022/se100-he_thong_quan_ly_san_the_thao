import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layNgayHienTaiVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import { KhuyenMaiPanel } from "./khuyen-mai-panel";

export const metadata: Metadata = {
  title: "Hội viên & Khuyến mãi | Quản lý Sân Thể thao",
};

async function KhuyenMaiNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan"]);
  const supabase = await createClient();

  const { data: danhSach } = await supabase
    .from("voucher")
    .select(
      "id, ma_voucher, ten_chuong_trinh, loai_giam, gia_tri, giam_toi_da, don_toi_thieu, hang_toi_thieu, so_luot_toi_da, da_dung, hieu_luc_tu, het_han_tu, trang_thai",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <KhuyenMaiPanel
      danhSach={danhSach ?? []}
      laChuTrungTam={nguoiDung.vaiTro === "chu_trung_tam"}
      ngayMacDinh={layNgayHienTaiVN()}
    />
  );
}

export default function QuanLyKhuyenMaiPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Khuyến mãi & Hội viên (F2) · Chủ trung tâm phê duyệt
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Quản lý Voucher & Khuyến mãi
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Tạo mã giảm giá theo hạng hội viên và ngày hiệu lực. Chỉ voucher đã được Chủ trung tâm phê
          duyệt mới áp dụng được vào hóa đơn.
        </p>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">
            Đang tải danh sách voucher...
          </Panel>
        }
      >
        <KhuyenMaiNoiDung />
      </Suspense>
    </div>
  );
}

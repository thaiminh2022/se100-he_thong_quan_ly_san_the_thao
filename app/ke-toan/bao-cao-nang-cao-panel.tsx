import { MetricStrip, type MetricItem } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
import { ChiPhiVanHanhPanel } from "./_components/chi-phi-van-hanh-panel";
import { CongNoKhachPanel } from "./_components/cong-no-khach-panel";
import { KhachHangKmPanel } from "./_components/khach-hang-km-panel";
import { KhoCanhBaoPanel, SuCoDanhGiaPanel } from "./_components/kho-su-co-panels";
import type {
  BaoCaoNangCaoData,
  BaoCaoTab,
  CongNoKhachCoDinhData,
  KhachHangKhuyenMaiData,
} from "./_components/types";

export type { BaoCaoNangCaoData, CongNoKhachCoDinhData, KhachHangKhuyenMaiData };

export function BaoCaoNangCaoPanel({
  tab = "chi-phi-kho",
  congNo,
  nangCao,
  khachHangKm,
  ngayMacDinh,
}: {
  readonly tab?: BaoCaoTab;
  readonly congNo: CongNoKhachCoDinhData | null;
  readonly nangCao: BaoCaoNangCaoData | null;
  readonly khachHangKm?: KhachHangKhuyenMaiData | null;
  readonly ngayMacDinh: string;
}) {
  const advancedMetrics: readonly MetricItem[] = nangCao
    ? [
        {
          label: "Tỷ lệ hủy sân",
          value: `${nangCao.i4_huy_vang_mat.ty_le_huy_pct}%`,
          detail: `${nangCao.i4_huy_vang_mat.so_luot_huy} / ${nangCao.i4_huy_vang_mat.tong_luot_mau_so} lượt`,
          accent: "crimson",
        },
        {
          label: "Tỷ lệ vắng mặt",
          value: `${nangCao.i4_huy_vang_mat.ty_le_vang_mat_pct}%`,
          detail: `${nangCao.i4_huy_vang_mat.so_luot_vang_mat} / ${nangCao.i4_huy_vang_mat.tong_luot_mau_so} lượt`,
          accent: "amber",
        },
        {
          label: "Lợi nhuận & Biên lợi nhuận",
          value: dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.loi_nhuan),
          detail: `Biên lợi nhuận: ${nangCao.i6_chi_phi_loi_nhuan.bien_loi_nhuan_pct}%`,
          accent: "emerald",
        },
        {
          label: "Sự cố & Đánh giá",
          value: `${nangCao.i7_su_co_danh_gia.tong_su_co} sự cố`,
          detail: `${nangCao.i7_su_co_danh_gia.tong_danh_gia} đánh giá · TB ${nangCao.i7_su_co_danh_gia.diem_trung_binh}/5`,
          accent: "default",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {tab === "cong-no-ca" ? <CongNoKhachPanel congNo={congNo} /> : null}

      {tab === "chi-phi-kho" && nangCao ? (
        <section className="space-y-6">
          <MetricStrip items={advancedMetrics} tone="surface" columns={4} />

          <div className="grid gap-6 lg:grid-cols-2">
            <ChiPhiVanHanhPanel chiPhi={nangCao.i6_chi_phi_loi_nhuan} ngayMacDinh={ngayMacDinh} />
            <KhoCanhBaoPanel kho={nangCao.i5_kho_dung_cu} />
          </div>

          <SuCoDanhGiaPanel suCoDanhGia={nangCao.i7_su_co_danh_gia} />
        </section>
      ) : null}

      {tab === "doanh-thu" && khachHangKm ? <KhachHangKmPanel khachHangKm={khachHangKm} /> : null}
    </div>
  );
}

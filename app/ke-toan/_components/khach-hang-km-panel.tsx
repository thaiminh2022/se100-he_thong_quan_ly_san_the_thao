import { MetricStrip, Panel, PanelHeader, type MetricItem } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
import type { KhachHangKhuyenMaiData } from "./types";

export function KhachHangKmPanel({
  khachHangKm,
}: {
  readonly khachHangKm: KhachHangKhuyenMaiData;
}) {
  const crmMetrics: readonly MetricItem[] = [
    {
      label: "Tổng khách trong kỳ",
      value: `${khachHangKm.tong_khach_trong_ky}`,
      detail: "Khách có lượt đặt hợp lệ",
      accent: "default",
    },
    {
      label: "Khách mới / Khách quen",
      value: `${khachHangKm.so_khach_moi} / ${khachHangKm.so_khach_quen}`,
      detail: "Phân loại theo lịch sử trước kỳ",
      accent: "emerald",
    },
    {
      label: "Tổng giảm giá voucher",
      value: dinhDangTienVnd(khachHangKm.tong_giam_voucher),
      detail: "Khuyến mãi đã áp dụng",
      accent: "crimson",
    },
    {
      label: "Chi tiêu qua voucher",
      value: dinhDangTienVnd(khachHangKm.tong_chi_tieu_hop_le),
      detail: "Doanh số gắn chiến dịch",
      accent: "default",
    },
  ];

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Phân tích khách quen / khách mới & Hiệu quả khuyến mãi"
        description="Khách quen là khách đã có lượt đặt hợp lệ trước ngày bắt đầu kỳ báo cáo."
      />
      <div className="space-y-5 p-5 [&>div:first-child]:rounded-none [&>div:first-child]:border-0">
        <MetricStrip items={crmMetrics} tone="surface" columns={4} />

        {khachHangKm.theo_chien_dich.length > 0 ? (
          <div
            tabIndex={0}
            className="overflow-x-auto border-t border-[var(--border-hairline)] pt-2"
          >
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-4 py-2.5">Mã voucher</th>
                  <th className="px-4 py-2.5">Chiến dịch</th>
                  <th className="px-4 py-2.5 text-right">Lượt dùng</th>
                  <th className="px-4 py-2.5 text-right">Tổng giảm</th>
                  <th className="px-4 py-2.5 text-right">Chi tiêu hợp lệ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                {khachHangKm.theo_chien_dich.map((cd) => (
                  <tr key={cd.voucher_id} className="hover:bg-[var(--bg-canvas)]/70">
                    <td className="px-4 py-2.5 font-ledger font-bold text-[var(--ink-primary)]">
                      {cd.ma_voucher}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                      {cd.ten_chuong_trinh}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-secondary)]">
                      {cd.so_luot_dung}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--status-crimson)]">
                      {dinhDangTienVnd(cd.tong_giam)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                      {dinhDangTienVnd(cd.tong_chi_tieu_hop_le)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}

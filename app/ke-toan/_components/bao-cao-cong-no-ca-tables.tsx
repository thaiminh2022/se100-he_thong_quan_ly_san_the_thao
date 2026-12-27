import { StatusBadge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanXuLyCa } from "@/lib/ui/status-labels";
import type { BaoCaoTongHopData } from "./types";

export function BaoCaoCongNoCaTables({ baoCao }: { readonly baoCao: BaoCaoTongHopData }) {
  return (
    <>
      <Panel className="overflow-hidden">
        <PanelHeader title="Thu chi theo nhân viên" />
        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
            <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th className="px-4 py-2.5 text-left">Nhân viên</th>
                <th className="px-4 py-2.5 text-right">Tổng thu</th>
                <th className="px-4 py-2.5 text-right">Tổng hoàn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {baoCao.theo_nhan_vien.map((nv) => (
                <tr key={nv.ma_nhan_vien} className="hover:bg-[var(--bg-canvas)]/70">
                  <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                    {nv.ten_nhan_vien}{" "}
                    <span className="font-ledger text-xs text-[var(--ink-muted)]">
                      ({nv.ma_nhan_vien})
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--emerald-ink)]">
                    {dinhDangTienVnd(nv.tong_thu)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-ledger text-[var(--status-crimson)]">
                    {dinhDangTienVnd(nv.tong_hoan)}
                  </td>
                </tr>
              ))}
              {baoCao.theo_nhan_vien.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
                    Chưa có số liệu thu chi theo nhân viên.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      {baoCao.doi_soat_ca.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader title="Đối soát ca làm trong kỳ" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Mã ca &amp; Nhân viên</th>
                  <th className="px-4 py-2.5 text-left">Mở ca</th>
                  <th className="px-4 py-2.5 text-right">Chênh lệch TM</th>
                  <th className="px-4 py-2.5 text-left">Trạng thái xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {baoCao.doi_soat_ca.map((ca) => (
                  <tr key={ca.id} className="hover:bg-[var(--bg-canvas)]/70">
                    <td className="px-4 py-2.5">
                      <span className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                        {ca.ma_ca}
                      </span>{" "}
                      · <span className="text-[var(--ink-secondary)]">{ca.nhan_vien_ten}</span>
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-muted)]">
                      {dinhDangNgayGioVN(ca.thoi_diem_mo)}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-ledger font-semibold ${
                        ca.chenh_lech_tien_mat === 0
                          ? "text-[var(--emerald-ink)]"
                          : "text-[var(--status-crimson)]"
                      }`}
                    >
                      {dinhDangTienVnd(ca.chenh_lech_tien_mat)}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <StatusBadge tone={nhanXuLyCa(ca.trang_thai_xu_ly).tone}>
                        {nhanXuLyCa(ca.trang_thai_xu_ly).label}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </>
  );
}

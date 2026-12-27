import { StatusBadge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanMucDoSuCo, nhanTinhTrangDungCu, nhanTrangThaiSuCo } from "@/lib/ui/status-labels";
import type { BaoCaoNangCaoData } from "./types";

export function KhoCanhBaoPanel({ kho }: { readonly kho: BaoCaoNangCaoData["i5_kho_dung_cu"] }) {
  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Hàng dưới ngưỡng & Dụng cụ hư/mất" />
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone="amber" shape="tag">
            Dưới ngưỡng: {kho.hang_duoi_nguong.length}
          </StatusBadge>
          <StatusBadge tone="neutral" shape="tag">
            Dụng cụ cho thuê: {kho.dung_cu_cho_thue.length}
          </StatusBadge>
          <StatusBadge tone="crimson" shape="tag">
            Phiếu báo hỏng trong kỳ: {kho.bao_hong_trong_ky.length}
          </StatusBadge>
        </div>

        {kho.hang_duoi_nguong.length > 0 ? (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] text-xs text-[var(--status-amber)]">
            {kho.hang_duoi_nguong.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-2 py-2">
                <span>
                  <strong className="font-ledger">{h.ma_hang}</strong> · {h.ten_hang}
                </span>
                <span className="font-ledger font-semibold whitespace-nowrap">
                  Còn {h.so_luong_kha_dung} / ngưỡng {h.muc_canh_bao}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[var(--ink-muted)]">
            Không có mặt hàng nào chạm ngưỡng cảnh báo tồn tối thiểu.
          </p>
        )}

        {kho.dung_cu_cho_thue.length > 0 ? (
          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Tình trạng dụng cụ cho thuê:
            </p>
            <div tabIndex={0} className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-xs">
                <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-2.5 py-1.5">Mã</th>
                    <th className="px-2.5 py-1.5">Dụng cụ</th>
                    <th className="px-2.5 py-1.5 text-right">Khả dụng / Tổng</th>
                    <th className="px-2.5 py-1.5">Tình trạng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {kho.dung_cu_cho_thue.map((dc) => (
                    <tr key={dc.id}>
                      <td className="px-2.5 py-1.5 font-ledger text-[var(--ink-primary)]">
                        {dc.ma_hang}
                      </td>
                      <td className="px-2.5 py-1.5 text-[var(--ink-primary)]">{dc.ten_hang}</td>
                      <td className="px-2.5 py-1.5 text-right font-ledger text-[var(--ink-secondary)]">
                        {dc.so_luong_kha_dung} / {dc.ton_kho}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <StatusBadge
                          tone={
                            dc.tinh_trang === "hu_hong_mat"
                              ? "crimson"
                              : dc.tinh_trang === "dang_thue"
                                ? "amber"
                                : "emerald"
                          }
                          shape="tag"
                        >
                          {nhanTinhTrangDungCu(dc.tinh_trang)}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {kho.bao_hong_trong_ky.length > 0 ? (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] pt-1 text-xs text-[var(--status-crimson)]">
            {kho.bao_hong_trong_ky.map((bh) => (
              <li
                key={bh.ma_phieu}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span>
                  <strong className="font-ledger">{bh.ma_phieu}</strong>: {bh.ten_hang} ×{" "}
                  {bh.so_luong} ({nhanTinhTrangDungCu(bh.tinh_trang)})
                </span>
                <span className="font-ledger font-semibold">
                  Đền: {dinhDangTienVnd(bh.muc_den_xac_nhan)} ({bh.ly_do})
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Panel>
  );
}

export function SuCoDanhGiaPanel({
  suCoDanhGia,
}: {
  readonly suCoDanhGia: BaoCaoNangCaoData["i7_su_co_danh_gia"];
}) {
  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Báo cáo sự cố & Khiếu nại / Đánh giá" />
      <div className="grid gap-4 p-5 text-xs md:grid-cols-3">
        <div className="space-y-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
          <p className="font-semibold text-[var(--ink-secondary)]">Sự cố theo mức độ</p>
          {suCoDanhGia.theo_muc_do.length === 0 ? (
            <p className="text-[var(--ink-muted)]">Chưa có sự cố trong kỳ.</p>
          ) : (
            <ul className="space-y-1">
              {suCoDanhGia.theo_muc_do.map((item) => {
                const md = nhanMucDoSuCo(item.muc_do);
                return (
                  <li key={item.muc_do} className="flex items-center justify-between">
                    <StatusBadge tone={md.tone} shape="tag">
                      {md.label}
                    </StatusBadge>
                    <strong className="font-ledger text-[var(--ink-primary)]">
                      {item.so_luong}
                    </strong>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
          <p className="font-semibold text-[var(--ink-secondary)]">Sự cố theo trạng thái</p>
          {suCoDanhGia.theo_trang_thai.length === 0 ? (
            <p className="text-[var(--ink-muted)]">Chưa có sự cố trong kỳ.</p>
          ) : (
            <ul className="space-y-1">
              {suCoDanhGia.theo_trang_thai.map((item) => {
                const tt = nhanTrangThaiSuCo(item.trang_thai);
                return (
                  <li key={item.trang_thai} className="flex items-center justify-between">
                    <StatusBadge tone={tt.tone} shape="tag">
                      {tt.label}
                    </StatusBadge>
                    <strong className="font-ledger text-[var(--ink-primary)]">
                      {item.so_luong}
                    </strong>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
          <p className="font-semibold text-[var(--ink-secondary)]">
            Xử lý khiếu nại &amp; Đánh giá
          </p>
          <ul className="space-y-1 text-[var(--ink-secondary)]">
            <li className="flex justify-between">
              <span>Tổng phản hồi / đánh giá</span>
              <strong className="font-ledger">{suCoDanhGia.tong_danh_gia}</strong>
            </li>
            <li className="flex justify-between">
              <span>Điểm trung bình</span>
              <strong className="font-ledger">{suCoDanhGia.diem_trung_binh}★</strong>
            </li>
            <li className="flex justify-between text-[var(--status-amber)]">
              <span>Chờ xử lý</span>
              <strong className="font-ledger">{suCoDanhGia.cho_xu_ly}</strong>
            </li>
            <li className="flex justify-between text-[var(--emerald-ink)]">
              <span>Đã phản hồi</span>
              <strong className="font-ledger">{suCoDanhGia.da_phan_hoi}</strong>
            </li>
          </ul>
        </div>
      </div>
    </Panel>
  );
}

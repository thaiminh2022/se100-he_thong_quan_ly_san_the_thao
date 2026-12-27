import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { NHAN_TRANG_THAI_XL, type CaLamRow } from "./types";

interface LichSuCaTableProps {
  readonly lichSuCa: readonly CaLamRow[];
  readonly coTheXuLyChenhLech: boolean;
  readonly isPending: boolean;
  readonly onDanhDauDaXuLy: (caId: string) => void;
}

export function LichSuCaTable({
  lichSuCa,
  coTheXuLyChenhLech,
  isPending,
  onDanhDauDaXuLy,
}: LichSuCaTableProps) {
  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Lịch sử ca làm & Đối soát" />
      <div tabIndex={0} className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Mã ca &amp; Nhân viên
              </th>
              <th scope="col" className="px-4 py-2.5">
                Thời gian
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Dự kiến (TM/POS/QR)
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Thực tế
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Chênh lệch
              </th>
              <th scope="col" className="px-4 py-2.5">
                Trạng thái xử lý
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {lichSuCa.map((ca) => {
              const tongLech = ca.chenh_lech_tien_mat + ca.chenh_lech_pos + ca.chenh_lech_qr;
              const tongThucTe =
                (ca.thuc_te_tien_mat ?? 0) + (ca.thuc_te_pos ?? 0) + (ca.thuc_te_qr ?? 0);
              const tongDuKien = tongThucTe - tongLech;
              const xl = NHAN_TRANG_THAI_XL[ca.trang_thai_xu_ly];

              return (
                <tr key={ca.id} className="transition-colors hover:bg-[var(--bg-subtle)]/50">
                  <td className="px-4 py-2.5">
                    <p className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                      {ca.ma_ca}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {ca.nhan_vien?.ho_ten ?? ca.nhan_vien_id}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)]">
                    <p>Mở: {dinhDangNgayGioVN(ca.thoi_diem_mo)}</p>
                    {ca.thoi_diem_chot ? <p>Chốt: {dinhDangNgayGioVN(ca.thoi_diem_chot)}</p> : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)]">
                    {ca.trang_thai === "da_chot" ? dinhDangTienVnd(tongDuKien) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                    {ca.trang_thai === "da_chot" ? dinhDangTienVnd(tongThucTe) : "Đang mở"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-ledger text-xs">
                    {ca.trang_thai === "da_chot" ? (
                      <span
                        className={
                          tongLech === 0
                            ? "font-medium text-[var(--emerald-ink)]"
                            : "font-bold text-[var(--status-crimson)]"
                        }
                      >
                        {dinhDangTienVnd(tongLech)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <StatusBadge tone={xl.tone} shape="tag">
                      {xl.label}
                    </StatusBadge>
                    {ca.ly_do_chenh_lech ? (
                      <p className="mt-1 text-[var(--ink-muted)]">Lý do: {ca.ly_do_chenh_lech}</p>
                    ) : null}
                    {ca.nguoi_phu_trach ? (
                      <p className="text-[var(--ink-muted)]">PT: {ca.nguoi_phu_trach.ho_ten}</p>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    {coTheXuLyChenhLech && ca.trang_thai_xu_ly === "cho_xu_ly" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onDanhDauDaXuLy(ca.id)}
                        className={buttonClasses({ variant: "secondary", size: "sm" })}
                      >
                        Đánh dấu đã xử lý
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
            {lichSuCa.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                  Chưa có ca làm nào được ghi nhận.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

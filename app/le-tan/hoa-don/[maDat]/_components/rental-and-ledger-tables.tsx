import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import {
  nhanLoaiGiaoDich,
  nhanPhuongThucThanhToan,
  nhanTrangThaiGiaoDich,
  nhanTrangThaiPhieuThue,
} from "@/lib/ui/status-labels";
import type { GiaoDichRow, PhieuThueRow } from "./types";

export function RentalAndLedgerTables({
  phieuThue,
  giaoDich,
  maGiaoDichDaDongBo,
  isPending,
  onNhanTra,
  onOpenHuHong,
  onDongBoGiaoDich,
}: {
  readonly phieuThue: readonly PhieuThueRow[];
  readonly giaoDich: readonly GiaoDichRow[];
  readonly maGiaoDichDaDongBo: ReadonlySet<string>;
  readonly isPending: boolean;
  readonly onNhanTra: (phieuThueId: string) => void;
  readonly onOpenHuHong: (pt: PhieuThueRow) => void;
  readonly onDongBoGiaoDich: (maGiaoDich: string) => void;
}) {
  return (
    <div className="space-y-6 print:hidden">
      {phieuThue.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader title="Phiếu thuê dụng cụ" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2 text-left">
                    Mã phiếu &amp; Dụng cụ
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    SL
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Cọc riêng
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Nhận trả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {phieuThue.map((pt) => {
                  const ttPt = nhanTrangThaiPhieuThue(pt.trang_thai);
                  return (
                    <tr key={pt.id}>
                      <td className="px-4 py-2">
                        <span className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                          {pt.ma_phieu_thue}
                        </span>{" "}
                        · {pt.ten_hang}
                      </td>
                      <td className="px-4 py-2 text-right font-ledger">{pt.so_luong}</td>
                      <td className="px-4 py-2 text-right font-ledger">
                        {dinhDangTienVnd(pt.tien_coc_dung_cu)}
                      </td>
                      <td className="px-4 py-2 text-xs">
                        <StatusBadge tone={ttPt.tone} dot>
                          {ttPt.label}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-2 text-right space-x-1.5 whitespace-nowrap">
                        {pt.trang_thai === "dang_thue" ? (
                          <>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => onNhanTra(pt.id)}
                              className={buttonClasses({ variant: "accent", size: "sm" })}
                            >
                              Trả đủ
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => onOpenHuHong(pt)}
                              className={buttonClasses({ variant: "danger", size: "sm" })}
                            >
                              Hư hỏng / Mất
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-[var(--ink-muted)]">Đã xử lý</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {giaoDich.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader title="Giao dịch thanh toán bất biến" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2 text-left">
                    Mã GD
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Loại
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Phương thức
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Mã tham chiếu
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Số tiền
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Thời điểm
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Đồng bộ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {giaoDich.map((gd) => {
                  const loaiGd = nhanLoaiGiaoDich(gd.loai);
                  const ttGd = nhanTrangThaiGiaoDich(gd.trang_thai);
                  return (
                    <tr key={gd.id}>
                      <td className="px-4 py-2 font-ledger text-xs text-[var(--ink-primary)]">
                        {gd.ma_giao_dich}
                      </td>
                      <td className="px-4 py-2 text-xs">
                        <StatusBadge tone={loaiGd.tone} shape="tag">
                          {loaiGd.label}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-2 text-xs text-[var(--ink-secondary)]">
                        {nhanPhuongThucThanhToan(gd.phuong_thuc)}
                      </td>
                      <td className="px-4 py-2 text-xs">
                        <StatusBadge tone={ttGd.tone} dot>
                          {ttGd.label}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-2 font-ledger text-xs text-[var(--ink-secondary)]">
                        {gd.ma_tham_chieu ?? "—"}
                      </td>
                      <td className="px-4 py-2 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                        {dinhDangTienVnd(gd.so_tien)}
                      </td>
                      <td className="px-4 py-2 font-ledger text-xs text-[var(--ink-muted)]">
                        {dinhDangNgayGioVN(gd.created_at)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {gd.trang_thai === "cho_xu_ly" &&
                        !maGiaoDichDaDongBo.has(gd.ma_giao_dich) ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => onDongBoGiaoDich(gd.ma_giao_dich)}
                            className={buttonClasses({ variant: "secondary", size: "sm" })}
                          >
                            Đồng bộ giao dịch
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--ink-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

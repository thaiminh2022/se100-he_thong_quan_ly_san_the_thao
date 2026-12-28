"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ListSearchBar, khopTuKhoa } from "@/components/ui/list-search-bar";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { NHAN_MUC_DO, NHAN_TRANG_THAI, type SuCoRow } from "./types";

interface TicketListTableProps {
  readonly danhSachTicket: readonly SuCoRow[];
  readonly laNhanVien: boolean;
  readonly laQuanLyQuay: boolean;
  readonly isPending: boolean;
  readonly onCapNhatTicket: (suCoId: string, trangThai: "dang_xu_ly" | "da_khac_phuc") => void;
  readonly onXacNhanTicket: (suCoId: string) => void;
}

export function TicketListTable({
  danhSachTicket,
  laNhanVien,
  laQuanLyQuay,
  isPending,
  onCapNhatTicket,
  onXacNhanTicket,
}: TicketListTableProps) {
  const [tuKhoa, setTuKhoa] = useState("");
  const [locTrangThai, setLocTrangThai] = useState("tat_ca");

  const danhSachLoc = danhSachTicket.filter((sc) => {
    if (locTrangThai !== "tat_ca" && sc.trang_thai !== locTrangThai) return false;
    return khopTuKhoa(
      tuKhoa,
      sc.ma_ticket,
      sc.san?.ma_san,
      sc.san?.ten_san,
      sc.vi_tri_chi_tiet,
      sc.mo_ta,
      sc.nguoi_bao_ten,
    );
  });

  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Danh sách ticket sự cố" />
      <ListSearchBar
        tuKhoa={tuKhoa}
        onChangeTuKhoa={setTuKhoa}
        placeholder="Tìm theo mã ticket, sân, vị trí, mô tả, người báo…"
        ariaLabel="Tìm ticket sự cố"
        boLoc={locTrangThai}
        onChangeBoLoc={setLocTrangThai}
        cacTuyChonLoc={[
          { value: "tat_ca", label: "Tất cả trạng thái" },
          { value: "moi", label: "Mới tiếp nhận" },
          { value: "dang_xu_ly", label: "Đang xử lý" },
          { value: "da_khac_phuc", label: "Đã khắc phục" },
        ]}
        soKetQua={danhSachLoc.length}
        tongSo={danhSachTicket.length}
      />
      <div tabIndex={0} className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Mã &amp; Sân
              </th>
              <th scope="col" className="px-4 py-2.5">
                Vị trí &amp; Mô tả
              </th>
              <th scope="col" className="px-4 py-2.5">
                Mức độ
              </th>
              <th scope="col" className="px-4 py-2.5">
                Trạng thái
              </th>
              <th scope="col" className="px-4 py-2.5">
                Người báo
              </th>
              {laNhanVien ? (
                <th scope="col" className="px-4 py-2.5 text-right">
                  Xử lý
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {danhSachLoc.map((sc) => {
              const md = NHAN_MUC_DO[sc.muc_do];
              const tt = NHAN_TRANG_THAI[sc.trang_thai];
              const choXacNhan =
                sc.nguoi_bao_vai_tro === "khach_hang" &&
                !sc.chan_dat_san &&
                sc.trang_thai !== "da_khac_phuc";
              return (
                <tr key={sc.id} className="transition-colors hover:bg-[var(--bg-subtle)]/40">
                  <td className="px-4 py-2.5">
                    <p className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                      {sc.ma_ticket}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {sc.san ? `${sc.san.ma_san} – ${sc.san.ten_san}` : sc.san_id}
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <p className="font-semibold text-[var(--ink-primary)]">{sc.vi_tri_chi_tiet}</p>
                    <p className="text-[var(--ink-secondary)]">{sc.mo_ta}</p>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <StatusBadge tone={md.tone} shape="tag">
                      {md.label}
                    </StatusBadge>
                  </td>
                  <td className="space-y-1 px-4 py-2.5 text-xs">
                    <StatusBadge tone={tt.tone} dot>
                      {tt.label}
                    </StatusBadge>
                    {choXacNhan ? (
                      <p className="text-[var(--status-amber)]">Chờ xác nhận chặn sân</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                    <p>{sc.nguoi_bao_ten}</p>
                    <p className="font-ledger text-[var(--ink-muted)]">
                      {dinhDangNgayGioVN(sc.created_at)}
                    </p>
                  </td>
                  {laNhanVien ? (
                    <td className="space-x-1 whitespace-nowrap px-4 py-2.5 text-right">
                      {sc.trang_thai === "moi" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => onCapNhatTicket(sc.id, "dang_xu_ly")}
                          className={buttonClasses({ variant: "secondary", size: "sm" })}
                        >
                          Tiếp nhận
                        </button>
                      ) : null}
                      {laQuanLyQuay && choXacNhan ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => onXacNhanTicket(sc.id)}
                          className={buttonClasses({ variant: "danger", size: "sm" })}
                        >
                          Xác nhận &amp; chặn sân
                        </button>
                      ) : null}
                      {laQuanLyQuay && sc.trang_thai !== "da_khac_phuc" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => onCapNhatTicket(sc.id, "da_khac_phuc")}
                          className={buttonClasses({ variant: "accent", size: "sm" })}
                        >
                          Đã khắc phục
                        </button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              );
            })}
            {danhSachTicket.length === 0 ? (
              <tr>
                <td
                  colSpan={laNhanVien ? 6 : 5}
                  className="px-4 py-8 text-center text-[var(--ink-muted)]"
                >
                  Chưa có ticket sự cố nào.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

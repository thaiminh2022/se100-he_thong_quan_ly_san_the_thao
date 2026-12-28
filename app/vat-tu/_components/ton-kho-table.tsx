"use client";

import { useState } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { ListSearchBar, khopTuKhoa } from "@/components/ui/list-search-bar";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
import { NHAN_LOAI_HANG, NHAN_TINH_TRANG, type HangHoaKhoRow } from "./types";

interface TonKhoTableProps {
  readonly matHang: readonly HangHoaKhoRow[];
}

export function TonKhoTable({ matHang }: TonKhoTableProps) {
  const [tuKhoa, setTuKhoa] = useState("");
  const [locLoai, setLocLoai] = useState("tat_ca");

  const matHangLoc = matHang.filter((item) => {
    if (locLoai !== "tat_ca" && item.loai !== locLoai) return false;
    return khopTuKhoa(tuKhoa, item.ma_hang, item.ten_hang, item.don_vi);
  });

  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Tồn kho hàng hóa & dụng cụ" />
      <ListSearchBar
        tuKhoa={tuKhoa}
        onChangeTuKhoa={setTuKhoa}
        placeholder="Tìm theo mã hàng, tên hàng hóa / dụng cụ…"
        ariaLabel="Tìm hàng hóa tồn kho"
        boLoc={locLoai}
        onChangeBoLoc={setLocLoai}
        cacTuyChonLoc={[
          { value: "tat_ca", label: "Tất cả loại" },
          { value: "ban_dut", label: "Bán đứt (F&B/Phụ kiện)" },
          { value: "cho_thue", label: "Cho thuê dụng cụ" },
        ]}
        nhanBoLoc="Lọc loại hàng"
        soKetQua={matHangLoc.length}
        tongSo={matHang.length}
      />
      <div tabIndex={0} className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Mã hàng
              </th>
              <th scope="col" className="px-4 py-2.5">
                Tên hàng hóa / dụng cụ
              </th>
              <th scope="col" className="px-4 py-2.5">
                Loại
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Tồn kho
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Khả dụng
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Đơn giá
              </th>
              <th scope="col" className="px-4 py-2.5">
                Tình trạng
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {matHangLoc.map((item) => {
              const sapHet = item.so_luong_kha_dung <= item.muc_canh_bao;
              const gia = item.loai === "ban_dut" ? item.gia_ban : item.gia_thue;
              const tt = NHAN_TINH_TRANG[item.tinh_trang] ?? {
                label: item.tinh_trang,
                tone: "neutral" as BadgeTone,
              };

              return (
                <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                  <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-primary)]">
                    {item.ma_hang}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                    {item.ten_hang}{" "}
                    <span className="text-xs font-normal text-[var(--ink-muted)]">
                      ({item.don_vi})
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                    {NHAN_LOAI_HANG[item.loai] ?? item.loai}
                  </td>
                  <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                    {item.ton_kho}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <StatusBadge tone={sapHet ? "amber" : "emerald"} shape="tag">
                      <span className="font-ledger">{item.so_luong_kha_dung}</span>
                      {sapHet ? " (Thấp)" : ""}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                    {dinhDangTienVnd(gia)}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge tone={tt.tone} dot>
                      {tt.label}
                    </StatusBadge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { HangHoaKhoRow, YeuCauBoSungRow } from "./types";

const NHAN_TRANG_THAI_YEU_CAU: Record<string, string> = {
  cho_duyet: "Chờ duyệt",
  da_duyet: "Đã duyệt",
  da_nhap_kho: "Đã nhập kho",
  tu_choi: "Từ chối",
};

interface YeuCauBoSungPanelProps {
  readonly laChuTrungTam: boolean;
  readonly matHang: readonly HangHoaKhoRow[];
  readonly yeuCauBoSung: readonly YeuCauBoSungRow[];
  readonly isPending: boolean;
  readonly onCreate: (
    payload: {
      readonly hangHoaId: string;
      readonly soLuongDeXuat: number;
      readonly ghiChu: string;
    },
    onSuccess: () => void,
  ) => void;
  readonly onUpdateStatus: (
    yeuCauId: string,
    trangThai: "da_duyet" | "tu_choi" | "da_nhap_kho",
  ) => void;
}

export function YeuCauBoSungPanel({
  laChuTrungTam,
  matHang,
  yeuCauBoSung,
  isPending,
  onCreate,
  onUpdateStatus,
}: YeuCauBoSungPanelProps) {
  const matHangThap = matHang.filter((m) => m.so_luong_kha_dung <= m.muc_canh_bao);
  const [bsHangHoaId, setBsHangHoaId] = useState(matHangThap[0]?.id ?? matHang[0]?.id ?? "");
  const [bsSoLuong, setBsSoLuong] = useState(10);
  const [bsGhiChu, setBsGhiChu] = useState("");

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Cảnh báo tồn tối thiểu & Yêu cầu bổ sung kho"
        action={
          matHangThap.length > 0 ? (
            <StatusBadge tone="amber" dot>
              {matHangThap.length} mặt hàng chạm ngưỡng tối thiểu
            </StatusBadge>
          ) : null
        }
      />
      <div className="space-y-4 p-5">
        {matHangThap.length > 0 ? (
          <div className="rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-3 text-xs text-[var(--status-amber)]">
            <strong>Cảnh báo tồn thấp:</strong>{" "}
            {matHangThap
              .map(
                (m) =>
                  `${m.ma_hang} - ${m.ten_hang} (còn ${m.so_luong_kha_dung}/${m.muc_canh_bao})`,
              )
              .join("; ")}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-4">
          <Select
            aria-label="Mặt hàng cần bổ sung"
            value={bsHangHoaId}
            onChange={(e) => setBsHangHoaId(e.target.value)}
          >
            {matHang.map((m) => (
              <option key={m.id} value={m.id}>
                {m.ma_hang} - {m.ten_hang}
              </option>
            ))}
          </Select>
          <Input
            type="number"
            min={1}
            aria-label="Số lượng bổ sung"
            value={bsSoLuong}
            onChange={(e) => setBsSoLuong(Number(e.target.value))}
            placeholder="Số lượng đề xuất"
            mono
          />
          <Input
            type="text"
            aria-label="Ghi chú bổ sung"
            value={bsGhiChu}
            onChange={(e) => setBsGhiChu(e.target.value)}
            placeholder="Ghi chú đề xuất"
          />
          <button
            type="button"
            disabled={isPending || !bsHangHoaId}
            onClick={() =>
              onCreate(
                {
                  hangHoaId: bsHangHoaId,
                  soLuongDeXuat: bsSoLuong,
                  ghiChu: bsGhiChu,
                },
                () => setBsGhiChu(""),
              )
            }
            className={buttonClasses({ variant: "forest", size: "md" })}
          >
            Lập yêu cầu bổ sung
          </button>
        </div>

        {yeuCauBoSung.length > 0 ? (
          <ul className="divide-y divide-[var(--border-hairline)] text-xs">
            {yeuCauBoSung.map((yc) => (
              <li key={yc.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <span>
                  <strong className="font-ledger text-[var(--ink-primary)]">{yc.ma_yeu_cau}</strong>{" "}
                  · {yc.ten_hang} × <span className="font-ledger">{yc.so_luong_de_xuat}</span> (
                  {NHAN_TRANG_THAI_YEU_CAU[yc.trang_thai] ?? yc.trang_thai})
                </span>
                {yc.trang_thai === "cho_duyet" ? (
                  laChuTrungTam ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onUpdateStatus(yc.id, "da_duyet")}
                        className={buttonClasses({ variant: "accent", size: "sm" })}
                      >
                        Duyệt yêu cầu
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onUpdateStatus(yc.id, "tu_choi")}
                        className={buttonClasses({ variant: "danger", size: "sm" })}
                      >
                        Từ chối
                      </button>
                    </div>
                  ) : (
                    <span className="text-[var(--ink-muted)]">Chờ Chủ trung tâm duyệt</span>
                  )
                ) : yc.trang_thai === "da_duyet" ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => onUpdateStatus(yc.id, "da_nhap_kho")}
                    className={buttonClasses({ variant: "forest", size: "sm" })}
                  >
                    Xác nhận đã nhập kho
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Panel>
  );
}

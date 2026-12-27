"use client";

import { StatusBadge } from "@/components/ui/badge";
import { controlClasses } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import {
  type LoaiMon,
  type LoaiNgay,
  NHAN_LOAI_NGAY,
  NHAN_MON,
  type SanItem,
  THU_TU_MON,
  congNgayYYYYMMDD,
} from "@/lib/dat-san/types";
import { MAU_SLOT } from "./helpers";

export function FilterToolbar({
  ngay,
  homNay,
  ngayToiDa,
  thuDangXem,
  loaiNgayDangXem,
  trangThaiRealtime,
  dangTaiNgay,
  monLoc,
  cacSan,
  onDoiNgay,
  onDoiMon,
}: {
  readonly ngay: string;
  readonly homNay: string;
  readonly ngayToiDa: string;
  readonly thuDangXem: string;
  readonly loaiNgayDangXem: LoaiNgay;
  readonly trangThaiRealtime: "dang_ket_noi" | "da_ket_noi" | "mat_ket_noi";
  readonly dangTaiNgay: boolean;
  readonly monLoc: LoaiMon | "tat_ca";
  readonly cacSan: readonly SanItem[];
  readonly onDoiNgay: (ngayMoi: string) => void;
  readonly onDoiMon: (mon: LoaiMon | "tat_ca") => void;
}) {
  const ngayMai = congNgayYYYYMMDD(homNay, 1);

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 sm:px-5 sm:py-4">
        <div className="flex flex-wrap items-center gap-1.5 max-[350px]:gap-1 sm:gap-2.5">
          <label
            htmlFor="chon-ngay-lich"
            className="sr-only sm:not-sr-only sm:text-xs sm:font-semibold"
          >
            Ngày chơi (GMT+7)
          </label>
          <input
            id="chon-ngay-lich"
            type="date"
            min={homNay}
            max={ngayToiDa}
            value={ngay}
            onChange={(e) => onDoiNgay(e.target.value)}
            className={controlClasses({
              size: "sm",
              mono: true,
              className: "w-auto font-medium px-1 sm:px-3",
            })}
          />
          <button
            type="button"
            aria-pressed={ngay === homNay}
            onClick={() => onDoiNgay(homNay)}
            className={`min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border px-2 max-[350px]:px-1 sm:px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              ngay === homNay
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Hôm nay
          </button>
          <button
            type="button"
            aria-pressed={ngay === ngayMai}
            onClick={() => onDoiNgay(ngayMai)}
            className={`min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border px-2 max-[350px]:px-1 sm:px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              ngay === ngayMai
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Ngày mai
          </button>
        </div>

        <div role="status" className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="neutral" shape="tag">
            <span className="max-[390px]:sr-only">{thuDangXem} · </span>
            {NHAN_LOAI_NGAY[loaiNgayDangXem]}
          </StatusBadge>
          <StatusBadge
            tone={
              trangThaiRealtime === "da_ket_noi"
                ? "emerald"
                : trangThaiRealtime === "mat_ket_noi"
                  ? "crimson"
                  : "amber"
            }
            dot
          >
            {trangThaiRealtime === "da_ket_noi"
              ? "Cập nhật trực tiếp"
              : trangThaiRealtime === "mat_ket_noi"
                ? "Mất kết nối"
                : "Đang kết nối…"}
          </StatusBadge>
          {dangTaiNgay ? (
            <span className="text-xs font-medium text-[var(--ink-muted)]">Đang tải lịch…</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div
          className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
          role="group"
          aria-label="Lọc theo môn"
        >
          <button
            type="button"
            aria-pressed={monLoc === "tat_ca"}
            onClick={() => onDoiMon("tat_ca")}
            className={`min-h-11 sm:min-h-8 shrink-0 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              monLoc === "tat_ca"
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Tất cả ({cacSan.length})
          </button>
          {THU_TU_MON.map((mon) => {
            const soLuong = cacSan.filter((s) => s.loai_mon === mon).length;
            return (
              <button
                key={mon}
                type="button"
                aria-pressed={monLoc === mon}
                onClick={() => onDoiMon(mon)}
                className={`min-h-11 sm:min-h-8 shrink-0 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  monLoc === mon
                    ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                    : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {NHAN_MON[mon]} ({soLuong})
              </button>
            );
          })}
        </div>

        <div className="hidden flex-wrap items-center gap-3.5 text-xs font-medium text-[var(--ink-secondary)] sm:flex">
          {(["trong", "dang_giu_cho", "da_dat", "bao_tri"] as const).map((tt) => (
            <span key={tt} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`inline-block h-3.5 w-3.5 rounded-[var(--radius-slot)] border ${MAU_SLOT[tt].bg}`}
              />
              {MAU_SLOT[tt].nhan}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-[var(--radius-slot)] border border-[var(--forest-deep)] bg-[var(--forest-primary)]"
            />
            Đang chọn
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-[var(--radius-slot)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
            />
            Đã qua giờ
          </span>
        </div>
      </div>
    </Panel>
  );
}

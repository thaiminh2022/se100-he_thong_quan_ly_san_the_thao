"use client";

import { FieldLabel, Select } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import type { SanItem } from "@/lib/dat-san/types";

export function QuickPickPanel({
  moChonNhanh,
  onToggleMo,
  dangTaiNgay,
  sanLoc,
  sanIdChon,
  tuPhutChon,
  onChangeSan,
  onXoaLuaChon,
}: {
  readonly moChonNhanh: boolean;
  readonly onToggleMo: () => void;
  readonly dangTaiNgay: boolean;
  readonly sanLoc: readonly SanItem[];
  readonly sanIdChon: string;
  readonly tuPhutChon: number | null;
  readonly onChangeSan: (idMoi: string) => void;
  readonly onXoaLuaChon: () => void;
}) {
  return (
    <Panel className="min-w-0 xl:col-span-4 xl:col-start-9">
      <button
        type="button"
        aria-expanded={moChonNhanh}
        aria-controls="chon-nhanh"
        onClick={onToggleMo}
        className="flex min-h-11 w-full items-center justify-between px-4 text-sm font-semibold text-[var(--forest-primary)] xl:hidden"
      >
        Chọn sân nhanh{" "}
        <span aria-hidden="true" className="text-lg">
          {moChonNhanh ? "−" : "+"}
        </span>
      </button>
      <fieldset
        id="chon-nhanh"
        disabled={dangTaiNgay}
        className={`min-w-0 px-4 pb-4 xl:block xl:p-5 ${moChonNhanh ? "block" : "hidden"}`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="chon-san-nhanh" className="sm:text-xs">
              Sân
            </FieldLabel>
            {sanIdChon || tuPhutChon !== null ? (
              <button
                type="button"
                onClick={onXoaLuaChon}
                className="min-h-11 cursor-pointer text-xs font-semibold text-[var(--status-crimson)] hover:underline"
              >
                Bỏ chọn
              </button>
            ) : null}
          </div>
          <Select
            id="chon-san-nhanh"
            value={sanIdChon}
            onChange={(e) => onChangeSan(e.target.value)}
            className="mt-1"
          >
            <option value="">Chọn sân</option>
            {sanLoc
              .filter((s) => s.trang_thai !== "bao_tri")
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} – {s.ten_san}
                </option>
              ))}
          </Select>
        </div>
      </fieldset>
    </Panel>
  );
}

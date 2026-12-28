"use client";

import { Input, Select } from "@/components/ui/field";
import { IconClose } from "@/components/ui/icons";

export function chuanHoaTimKiem(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

export function khopTuKhoa(
  tuKhoa: string,
  ...cacTruong: readonly (string | number | null | undefined)[]
): boolean {
  const q = chuanHoaTimKiem(tuKhoa);
  if (!q) return true;
  return cacTruong.some((val) => {
    if (val === null || val === undefined) return false;
    return chuanHoaTimKiem(String(val)).includes(q);
  });
}

export interface TuyChonLoc {
  readonly value: string;
  readonly label: string;
}

export function ListSearchBar({
  tuKhoa,
  onChangeTuKhoa,
  placeholder = "Tìm kiếm…",
  ariaLabel = "Tìm kiếm trong danh sách",
  boLoc,
  onChangeBoLoc,
  cacTuyChonLoc,
  nhanBoLoc = "Lọc trạng thái",
  soKetQua,
  tongSo,
}: {
  readonly tuKhoa: string;
  readonly onChangeTuKhoa: (v: string) => void;
  readonly placeholder?: string;
  readonly ariaLabel?: string;
  readonly boLoc?: string;
  readonly onChangeBoLoc?: (v: string) => void;
  readonly cacTuyChonLoc?: readonly TuyChonLoc[];
  readonly nhanBoLoc?: string;
  readonly soKetQua: number;
  readonly tongSo: number;
}) {
  const dangLoc = tuKhoa.trim().length > 0 || (boLoc !== undefined && boLoc !== "tat_ca");

  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 sm:px-5">
      <div className="relative min-w-[200px] flex-1">
        <Input
          type="search"
          value={tuKhoa}
          onChange={(e) => onChangeTuKhoa(e.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="pr-8"
        />
        {tuKhoa ? (
          <button
            type="button"
            onClick={() => onChangeTuKhoa("")}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <IconClose size={14} />
          </button>
        ) : null}
      </div>

      {cacTuyChonLoc && onChangeBoLoc && boLoc !== undefined ? (
        <Select
          aria-label={nhanBoLoc}
          value={boLoc}
          onChange={(e) => onChangeBoLoc(e.target.value)}
          className="w-full sm:w-48"
        >
          {cacTuyChonLoc.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      ) : null}

      <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
        <span className="font-ledger whitespace-nowrap">
          {dangLoc ? `${soKetQua} / ${tongSo}` : `${tongSo} mục`}
        </span>
        {dangLoc ? (
          <button
            type="button"
            onClick={() => {
              onChangeTuKhoa("");
              if (onChangeBoLoc) onChangeBoLoc("tat_ca");
            }}
            className="cursor-pointer font-semibold text-[var(--forest-primary)] hover:underline whitespace-nowrap"
          >
            Đặt lại
          </button>
        ) : null}
      </div>
    </div>
  );
}

import type { KeyboardEvent } from "react";
import type { TrangThaiSlot } from "@/lib/dat-san/types";

export const MAU_SLOT: Record<
  TrangThaiSlot,
  { readonly bg: string; readonly nhan: string; readonly ngan: string }
> = {
  trong: {
    bg: "border-[var(--emerald-line)] bg-[var(--emerald-tint)]/80 hover:border-[var(--emerald-accent)] hover:bg-[var(--emerald-line)]/70",
    nhan: "Trống",
    ngan: "Trống",
  },
  dang_giu_cho: {
    bg: "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)]",
    nhan: "Đang giữ chỗ",
    ngan: "Giữ chỗ",
  },
  da_dat: {
    bg: "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)]",
    nhan: "Đã đặt",
    ngan: "Đã đặt",
  },
  bao_tri: {
    bg: "border-[var(--border-control)] bg-[var(--bg-subtle)] [background-image:repeating-linear-gradient(-45deg,transparent,transparent_4px,rgba(93,107,99,0.18)_4px,rgba(93,107,99,0.18)_8px)]",
    nhan: "Bảo trì",
    ngan: "Bảo trì",
  },
};

export function dinhDangThoiLuong(tongPhut: number): string {
  const gio = Math.floor(tongPhut / 60);
  const phut = tongPhut % 60;
  if (gio === 0) return `${phut} phút`;
  if (phut === 0) return `${gio} giờ`;
  return `${gio} giờ ${phut} phút`;
}

export interface NhomBuoi {
  readonly id: "sang" | "chieu" | "toi";
  readonly nhan: string;
  readonly cacMoc: readonly number[];
}

export function nhomMocTheoBuoi(cacMocPhut: readonly number[]): readonly NhomBuoi[] {
  const sang = cacMocPhut.filter((p) => p < 720);
  const chieu = cacMocPhut.filter((p) => p >= 720 && p < 1050);
  const toi = cacMocPhut.filter((p) => p >= 1050);

  return [
    { id: "sang" as const, nhan: "Sáng (trước 12:00)", cacMoc: sang },
    { id: "chieu" as const, nhan: "Chiều (12:00 – 17:30)", cacMoc: chieu },
    { id: "toi" as const, nhan: "Tối (từ 17:30)", cacMoc: toi },
  ].filter((n) => n.cacMoc.length > 0);
}

export function dieuHuongLich(event: KeyboardEvent<HTMLTableElement>) {
  const nut = event.target;
  if (!(nut instanceof HTMLButtonElement)) return;
  const o = nut.closest("td");
  const hang = o?.closest("tr");
  if (!o || !hang) return;

  if (event.key === "Home" || event.key === "End") {
    const buttons = hang.querySelectorAll<HTMLButtonElement>("td button");
    const target = event.key === "Home" ? buttons[0] : buttons[buttons.length - 1];
    if (target) {
      event.preventDefault();
      target.focus();
    }
    return;
  }

  const dx = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  const dy = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
  if (!dx && !dy) return;
  event.preventDefault();
  const rows = event.currentTarget.rows;
  let y = hang.rowIndex + dy;
  let x = o.cellIndex + dx;
  while (rows[y]?.cells[x]) {
    const dich = rows[y].cells[x].querySelector("button");
    if (dich) {
      dich.focus();
      return;
    }
    x += dx;
    y += dy;
  }
}

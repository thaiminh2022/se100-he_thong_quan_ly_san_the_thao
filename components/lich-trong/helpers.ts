import type { KeyboardEvent } from "react";
import type { TrangThaiSlot } from "@/lib/dat-san/types";

export const MAU_SLOT: Record<
  TrangThaiSlot,
  { readonly bg: string; readonly nhan: string; readonly ngan: string }
> = {
  trong: {
    bg: "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)] hover:bg-[var(--emerald-line)]",
    nhan: "Trống",
    ngan: "Trống",
  },
  dang_giu_cho: {
    bg: "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] text-[var(--status-amber)]",
    nhan: "Đang giữ chỗ",
    ngan: "Giữ chỗ",
  },
  da_dat: {
    bg: "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]",
    nhan: "Đã đặt",
    ngan: "Đã đặt",
  },
  bao_tri: {
    bg: "border-[var(--border-control)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]",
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

export function dieuHuongLich(event: KeyboardEvent<HTMLTableElement>) {
  const nut = event.target;
  if (!(nut instanceof HTMLButtonElement)) return;
  const o = nut.closest("td");
  const hang = o?.closest("tr");
  if (!o || !hang) return;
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

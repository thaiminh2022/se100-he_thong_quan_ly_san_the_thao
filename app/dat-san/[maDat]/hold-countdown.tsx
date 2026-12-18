"use client";

import { useEffect, useState } from "react";
import { dinhDangNgayGioVN, type TrangThaiLuotDat } from "@/lib/dat-san/types";

interface HoldCountdownProps {
  readonly hetHanIso: string;
  readonly initialNowIso: string;
  readonly trangThai: TrangThaiLuotDat;
}

export function HoldCountdown({ hetHanIso, initialNowIso, trangThai }: HoldCountdownProps) {
  const [nowMs, setNowMs] = useState<number>(() => new Date(initialNowIso).getTime());
  const hetHanMs = new Date(hetHanIso).getTime();

  useEffect(() => {
    if (trangThai !== "cho_coc" || !Number.isFinite(hetHanMs)) {
      return;
    }

    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [hetHanMs, trangThai]);

  if (trangThai !== "cho_coc") {
    return null;
  }

  const conLaiGiay = Number.isFinite(hetHanMs)
    ? Math.max(0, Math.floor((hetHanMs - nowMs) / 1000))
    : 0;
  const phut = Math.floor(conLaiGiay / 60);
  const giay = conLaiGiay % 60;
  const chuoiDemNguoc = `${String(phut).padStart(2, "0")}:${String(giay).padStart(2, "0")}`;
  const daHetHan = conLaiGiay === 0;

  return (
    <div
      data-testid="hold-countdown"
      className={`rounded-[var(--radius-panel)] border p-4 ${
        daHetHan
          ? "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
          : "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] text-[var(--status-amber)]"
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide">
            {daHetHan ? "Hết thời gian giữ chỗ" : "Thời gian giữ chỗ còn lại"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-primary)]">
            Hạn thanh toán cọc:{" "}
            <span className="font-ledger font-semibold">{dinhDangNgayGioVN(hetHanIso)}</span>{" "}
            (GMT+7)
          </p>
        </div>
        <div className="font-ledger text-2xl font-bold tabular-nums">
          {daHetHan ? "00:00 (Hết hạn)" : chuoiDemNguoc}
        </div>
      </div>
    </div>
  );
}

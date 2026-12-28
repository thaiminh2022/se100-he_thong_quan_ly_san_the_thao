"use client";

import { useEffect, useRef, useState } from "react";
import { IconClose } from "@/components/ui/icons";

export interface ToastMessage {
  readonly ok: boolean;
  readonly msg: string;
}

export function ToastNotice({
  thongBao,
  onClose,
  durationMs = 4500,
}: {
  readonly thongBao: ToastMessage | null;
  readonly onClose: () => void;
  readonly durationMs?: number;
}) {
  const [dangMo, setDangMo] = useState(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!thongBao) {
      return;
    }
    const showTimer = window.setTimeout(() => setDangMo(false), 0);
    const fadeTimer = window.setTimeout(() => setDangMo(true), Math.max(500, durationMs - 350));
    const hideTimer = window.setTimeout(() => onCloseRef.current(), durationMs);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [thongBao, durationMs]);

  if (!thongBao) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:inset-x-auto sm:right-5 sm:bottom-5">
      <div
        role={thongBao.ok ? "status" : "alert"}
        style={{ boxShadow: "var(--shadow-overlay)" }}
        className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-[var(--radius-panel)] border px-4 py-3 text-sm transition-all duration-300 ${
          dangMo ? "translate-y-1 opacity-0" : "translate-y-0 opacity-100"
        } ${
          thongBao.ok
            ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
            : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
        }`}
      >
        <p className="min-w-0 flex-1 font-medium leading-snug">{thongBao.msg}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo"
          className="shrink-0 rounded-[var(--radius-control)] p-0.5 opacity-75 transition-opacity hover:opacity-100 cursor-pointer"
        >
          <IconClose size={15} />
        </button>
      </div>
    </div>
  );
}

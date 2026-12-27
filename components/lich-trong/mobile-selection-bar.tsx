"use client";

import type { RefObject } from "react";
import { buttonClasses } from "@/components/ui/button";
import { type SanItem, dinhDangPhut, dinhDangTienVnd } from "@/lib/dat-san/types";
import type { DuToanHienThi } from "./booking-confirm-panel";

export function MobileSelectionBar({
  sanDangChon,
  tuPhutChon,
  denPhutChon,
  duToan,
  bangXacNhanRef,
}: {
  readonly sanDangChon: SanItem;
  readonly tuPhutChon: number;
  readonly denPhutChon: number;
  readonly duToan: DuToanHienThi;
  readonly bangXacNhanRef: RefObject<HTMLElement | null>;
}) {
  return (
    <div
      role="status"
      aria-label="Tóm tắt khung giờ đang chọn"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm xl:hidden"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="min-w-0 break-words">
          <p className="text-xs font-semibold text-[var(--ink-primary)]">
            <span className="font-ledger text-[var(--forest-primary)]">{sanDangChon.ma_san}</span> ·{" "}
            {dinhDangPhut(tuPhutChon)}–{dinhDangPhut(denPhutChon)}
          </p>
          <p className="mt-1 font-ledger text-xs text-[var(--ink-secondary)]">
            {duToan.ok ? (
              <>
                <strong className="block text-sm text-[var(--ink-primary)]">
                  {dinhDangTienVnd(duToan.tienSan)}
                </strong>
                Cọc {dinhDangTienVnd(duToan.tienCocYeuCau)}
              </>
            ) : (
              "Kiểm tra báo giá"
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            bangXacNhanRef.current?.focus({ preventScroll: true });
            bangXacNhanRef.current?.scrollIntoView({
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
              block: "start",
            });
          }}
          className={buttonClasses({ variant: "accent", size: "md", className: "shrink-0" })}
        >
          Tiếp tục
        </button>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconClose } from "@/components/ui/icons";

const NHAN_LINK_CA_LAM = "Ca làm & Chốt ca";

export function ThongBaoCoLink({ text }: { readonly text: string }) {
  if (!text.includes(NHAN_LINK_CA_LAM)) {
    return <>{text}</>;
  }
  const parts = text.split(NHAN_LINK_CA_LAM);
  return (
    <>
      {parts.map((part, idx) => (
        <span key={idx}>
          {part}
          {idx < parts.length - 1 ? (
            <Link
              href="/le-tan/ca-lam"
              className="font-bold underline decoration-current underline-offset-2 hover:opacity-80"
            >
              {NHAN_LINK_CA_LAM}
            </Link>
          ) : null}
        </span>
      ))}
    </>
  );
}

export interface ToastMessage {
  readonly ok: boolean;
  readonly msg: string;
}

interface QueuedToast extends ToastMessage {
  readonly id: number;
  readonly dangMo: boolean;
}

export function ToastNotice({
  thongBao,
  onClose,
  durationMs = 4500,
  maxVisible = 4,
}: {
  readonly thongBao: ToastMessage | null;
  readonly onClose: () => void;
  readonly durationMs?: number;
  readonly maxVisible?: number;
}) {
  const [items, setItems] = useState<QueuedToast[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef(new Map<number, { fade: number; remove: number }>());
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers.values()) {
        window.clearTimeout(t.fade);
        window.clearTimeout(t.remove);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!thongBao) return;

    const id = nextIdRef.current++;
    const addTimer = window.setTimeout(() => {
      setItems((prev) => {
        const next = [...prev, { id, ok: thongBao.ok, msg: thongBao.msg, dangMo: false }];
        if (next.length > maxVisible) {
          const evicted = next.slice(0, next.length - maxVisible);
          for (const old of evicted) {
            const t = timersRef.current.get(old.id);
            if (t) {
              window.clearTimeout(t.fade);
              window.clearTimeout(t.remove);
              timersRef.current.delete(old.id);
            }
          }
          return next.slice(next.length - maxVisible);
        }
        return next;
      });
    }, 0);

    const fade = window.setTimeout(
      () => {
        setItems((prev) => prev.map((it) => (it.id === id ? { ...it, dangMo: true } : it)));
      },
      Math.max(500, durationMs - 350),
    );

    const remove = window.setTimeout(() => {
      timersRef.current.delete(id);
      setItems((prev) => {
        const remaining = prev.filter((it) => it.id !== id);
        if (remaining.length === 0) {
          onCloseRef.current();
        }
        return remaining;
      });
    }, durationMs);

    timersRef.current.set(id, { fade, remove });

    return () => {
      window.clearTimeout(addTimer);
    };
  }, [thongBao, durationMs, maxVisible]);

  function dismissItem(id: number) {
    const t = timersRef.current.get(id);
    if (t) {
      window.clearTimeout(t.fade);
      window.clearTimeout(t.remove);
      timersRef.current.delete(id);
    }
    setItems((prev) => {
      const remaining = prev.filter((it) => it.id !== id);
      if (remaining.length === 0) {
        onCloseRef.current();
      }
      return remaining;
    });
  }

  if (items.length === 0) return null;

  const latestStatusId = [...items].reverse().find((it) => it.ok)?.id;
  const latestAlertId = [...items].reverse().find((it) => !it.ok)?.id;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:right-5"
    >
      {items.map((item) => {
        const role =
          item.ok && item.id === latestStatusId
            ? "status"
            : !item.ok && item.id === latestAlertId
              ? "alert"
              : undefined;

        return (
          <div
            key={item.id}
            role={role}
            style={{ boxShadow: "var(--shadow-overlay)" }}
            className={`pointer-events-auto flex items-start gap-3 rounded-[var(--radius-panel)] border px-4 py-3 text-sm transition-all duration-300 ${
              item.dangMo ? "-translate-y-1 opacity-0" : "translate-y-0 opacity-100"
            } ${
              item.ok
                ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
            }`}
          >
            <p className="min-w-0 flex-1 font-medium leading-snug">
              <ThongBaoCoLink text={item.msg} />
            </p>
            <button
              type="button"
              onClick={() => dismissItem(item.id)}
              aria-label="Đóng thông báo"
              className="shrink-0 rounded-[var(--radius-control)] p-0.5 opacity-75 transition-opacity hover:opacity-100 cursor-pointer"
            >
              <IconClose size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

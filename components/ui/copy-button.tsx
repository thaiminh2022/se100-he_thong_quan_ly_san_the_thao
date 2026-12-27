"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "./button";
import { IconCheck, IconCopy } from "./icons";

interface CopyButtonProps {
  readonly value: string;
  readonly label?: string;
  readonly ariaLabel?: string;
  readonly className?: string;
}

type CopyState = "idle" | "copied" | "error";

function copyFallback(text: string): boolean {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  value,
  label = "Sao chép",
  ariaLabel,
  className = "",
}: CopyButtonProps) {
  const [state, setState] = useState<CopyState>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    let ok = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        ok = true;
      } else {
        ok = copyFallback(value);
      }
    } catch {
      ok = copyFallback(value);
    }

    setState(ok ? "copied" : "error");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setState("idle"), 2000);
  }

  const displayLabel =
    state === "copied" ? "Đã sao chép" : state === "error" ? "Không sao chép được" : label;

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel ?? `${label}: ${value}`}
      className={buttonClasses({
        variant: "secondary",
        size: "sm",
        className: [
          "gap-1.5 font-medium",
          state === "copied"
            ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
            : state === "error"
              ? "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
              : "",
          className,
        ]
          .filter(Boolean)
          .join(" "),
      })}
    >
      {state === "copied" ? (
        <IconCheck size={14} className="shrink-0" />
      ) : (
        <IconCopy size={14} className="shrink-0" />
      )}
      <span aria-live="polite">{displayLabel}</span>
    </button>
  );
}

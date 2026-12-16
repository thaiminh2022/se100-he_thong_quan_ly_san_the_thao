import type { ReactNode } from "react";

export type BadgeTone =
  "emerald" | "amber" | "crimson" | "cobalt" | "plum" | "teal" | "neutral" | "forest";

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald: "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]",
  amber:
    "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] text-[var(--status-amber)]",
  crimson:
    "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]",
  cobalt:
    "border-[var(--status-cobalt-line)] bg-[var(--status-cobalt-tint)] text-[var(--status-cobalt)]",
  plum: "border-[var(--status-plum-line)] bg-[var(--status-plum-tint)] text-[var(--status-plum)]",
  teal: "border-[var(--status-teal-line)] bg-[var(--status-teal-tint)] text-[var(--status-teal)]",
  neutral: "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]",
  forest: "border-[var(--forest-elevated)] bg-[var(--forest-primary)] text-[var(--bg-surface)]",
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  emerald: "bg-[var(--emerald-accent)]",
  amber: "bg-[var(--status-amber)]",
  crimson: "bg-[var(--status-crimson)]",
  cobalt: "bg-[var(--status-cobalt)]",
  plum: "bg-[var(--status-plum)]",
  teal: "bg-[var(--status-teal)]",
  neutral: "bg-[var(--ink-muted)]",
  forest: "bg-[var(--emerald-bright)]",
};

interface StatusBadgeProps {
  readonly tone?: BadgeTone;
  readonly shape?: "pill" | "tag";
  readonly dot?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}

export function StatusBadge({
  tone = "neutral",
  shape = "pill",
  dot = false,
  className = "",
  children,
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2.5 py-0.5 text-xs font-semibold leading-tight whitespace-nowrap ${
        shape === "pill" ? "rounded-full" : "rounded-[var(--radius-slot)]"
      } ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[tone]}`}
        />
      ) : null}
      {children}
    </span>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";

interface PanelProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function Panel({ children, className = "" }: PanelProps) {
  return (
    <section
      className={`rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${className}`}
    >
      {children}
    </section>
  );
}

interface PanelHeaderProps {
  readonly title: string;
  readonly description?: string;
  readonly action?: ReactNode;
  readonly tone?: "surface" | "forest";
}

export function PanelHeader({ title, description, action, tone = "surface" }: PanelHeaderProps) {
  const isForest = tone === "forest";
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${
        isForest
          ? "border-[var(--forest-elevated)] bg-[var(--forest-primary)] text-[var(--bg-surface)] rounded-t-[calc(var(--radius-panel)-1px)]"
          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
      }`}
    >
      <div className="min-w-0">
        <h2
          className={`text-sm font-semibold tracking-tight sm:text-base ${
            isForest ? "text-[var(--bg-surface)]" : "text-[var(--ink-primary)]"
          }`}
        >
          {title}
        </h2>
        {description ? (
          <p
            className={`mt-0.5 text-xs ${isForest ? "text-[var(--forest-text)]" : "text-[var(--ink-muted)]"}`}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="max-w-full shrink-0">{action}</div> : null}
    </div>
  );
}

export interface MetricItem {
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
  readonly accent?: "default" | "emerald" | "cobalt" | "crimson" | "amber";
  readonly testId?: string;
  readonly href?: string;
}

const ACCENT_VALUE_CLASS: Record<NonNullable<MetricItem["accent"]>, string> = {
  default: "text-[var(--ink-primary)]",
  emerald: "text-[var(--emerald-ink)]",
  cobalt: "text-[var(--status-cobalt)]",
  crimson: "text-[var(--status-crimson)]",
  amber: "text-[var(--status-amber)]",
};

const DARK_ACCENT_VALUE_CLASS: Record<NonNullable<MetricItem["accent"]>, string> = {
  default: "text-[var(--bg-surface)]",
  emerald: "text-[var(--emerald-highlight)]",
  cobalt: "text-[var(--cobalt-on-forest)]",
  crimson: "text-[var(--crimson-on-forest)]",
  amber: "text-[var(--amber-on-forest)]",
};

export function MetricStrip({
  items,
  tone = "surface",
  columns = 4,
}: {
  readonly items: readonly MetricItem[];
  readonly tone?: "surface" | "forest";
  readonly columns?: 2 | 3 | 4;
}) {
  const isForest = tone === "forest";
  const gridCols =
    columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : columns === 3
        ? "grid-cols-1 sm:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div
      className={`grid ${gridCols} gap-px overflow-hidden rounded-[var(--radius-panel)] border ${
        isForest
          ? "border-white/15 bg-white/15"
          : "border-[var(--border-hairline)] bg-[var(--border-hairline)]"
      }`}
    >
      {items.map((item) => {
        const content = (
          <>
            <p
              className={`flex items-center justify-between gap-2 text-xs font-medium ${
                isForest ? "text-[var(--forest-muted)]" : "text-[var(--ink-muted)]"
              }`}
            >
              <span>{item.label}</span>
              {item.href ? (
                <span
                  aria-hidden="true"
                  className="opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100"
                >
                  →
                </span>
              ) : null}
            </p>
            <p
              data-testid={item.testId}
              className={`mt-1.5 font-ledger text-xl font-bold tracking-tight sm:text-2xl ${
                isForest
                  ? DARK_ACCENT_VALUE_CLASS[item.accent ?? "default"]
                  : ACCENT_VALUE_CLASS[item.accent ?? "default"]
              }`}
            >
              {item.value}
            </p>
            {item.detail ? (
              <p
                className={`mt-1 text-xs leading-snug ${
                  isForest ? "text-[var(--forest-muted)]" : "text-[var(--ink-muted)]"
                }`}
              >
                {item.detail}
              </p>
            ) : null}
          </>
        );

        const baseClass = `flex flex-col justify-between px-4 py-3.5 sm:px-5 sm:py-4 ${
          isForest ? "bg-[var(--forest-deep)]" : "bg-[var(--bg-surface)]"
        }`;

        if (item.href) {
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`group ${baseClass} transition-colors ${
                isForest ? "hover:bg-[var(--forest-primary)]" : "hover:bg-[var(--bg-canvas)]"
              }`}
            >
              {content}
            </Link>
          );
        }

        return (
          <div key={item.label} className={baseClass}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

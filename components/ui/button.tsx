import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  "forest" | "accent" | "hero-accent" | "secondary" | "ghost" | "danger" | "on-dark";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  forest:
    "border border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)] hover:bg-[var(--forest-hover)] hover:border-[var(--forest-hover)] active:bg-[var(--forest-deep)]",
  accent:
    "border border-[var(--emerald-action)] bg-[var(--emerald-action)] text-[var(--bg-surface)] hover:bg-[var(--forest-primary)] hover:border-[var(--forest-primary)] active:bg-[var(--forest-deep)]",
  "hero-accent":
    "border border-[var(--emerald-on-forest)] bg-[var(--emerald-on-forest)] text-[var(--forest-deep)] hover:bg-[var(--emerald-highlight)] hover:border-[var(--emerald-highlight)] active:bg-[var(--emerald-bright)]",
  secondary:
    "border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] active:bg-[var(--border-hairline)]",
  ghost:
    "border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]",
  danger:
    "border border-[var(--status-crimson)] bg-[var(--status-crimson)] text-[var(--bg-surface)] hover:bg-[var(--crimson-hover)]",
  "on-dark":
    "border border-white/30 bg-transparent text-[var(--bg-surface)] hover:bg-white/10 hover:border-white/50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-11 sm:min-h-8 px-3 py-1.5 text-xs",
  md: "min-h-11 sm:min-h-9 px-4 py-2 text-sm",
  lg: "min-h-11 px-5 py-2.5 text-sm",
};

export function buttonClasses({
  variant = "forest",
  size = "md",
  className = "",
}: {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly className?: string;
} = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly children: ReactNode;
}

export function Button({
  variant = "forest",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={buttonClasses({ variant, size, className })} {...props}>
      {children}
    </button>
  );
}

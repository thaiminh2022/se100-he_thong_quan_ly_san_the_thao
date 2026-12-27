import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export type ControlTone = "surface" | "on-dark";
export type ControlSize = "sm" | "md";

const TONE_CLASSES: Record<ControlTone, string> = {
  surface:
    "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--emerald-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--emerald-accent)] disabled:bg-[var(--bg-subtle)] disabled:text-[var(--ink-muted)]",
  "on-dark":
    "border-white/15 bg-white/8 text-[var(--bg-surface)] placeholder:text-[var(--forest-muted)] focus:border-[var(--emerald-bright)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--emerald-bright)] disabled:opacity-60",
};

const SIZE_CLASSES: Record<ControlSize, string> = {
  sm: "min-h-11 sm:min-h-8 px-2.5 py-1.5 text-xs",
  md: "min-h-11 sm:min-h-10 px-3 py-2 text-sm",
};

export function controlClasses({
  tone = "surface",
  size = "md",
  mono = false,
  invalid = false,
  className = "",
}: {
  readonly tone?: ControlTone;
  readonly size?: ControlSize;
  readonly mono?: boolean;
  readonly invalid?: boolean;
  readonly className?: string;
} = {}): string {
  const invalidClass = invalid
    ? "border-[var(--status-crimson)] focus:border-[var(--status-crimson)] focus-visible:outline-[var(--status-crimson)]"
    : "";

  return [
    "block w-full rounded-[var(--radius-control)] border transition-colors duration-150",
    TONE_CLASSES[tone],
    SIZE_CLASSES[size],
    mono ? "font-ledger" : "",
    invalidClass,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

interface ControlStyleProps {
  readonly tone?: ControlTone;
  readonly controlSize?: ControlSize;
  readonly mono?: boolean;
  readonly invalid?: boolean;
}

export function FieldLabel({ className = "", ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={`block text-xs font-semibold text-[var(--ink-secondary)] sm:text-sm ${className}`}
      {...props}
    />
  );
}

export function FieldError({
  id,
  children,
}: {
  readonly id?: string;
  readonly children: string | null | undefined;
}) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-[var(--status-crimson)]">
      {children}
    </p>
  );
}

export function Input({
  tone,
  controlSize,
  mono,
  invalid,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & ControlStyleProps) {
  return (
    <input
      aria-invalid={invalid || props["aria-invalid"]}
      className={controlClasses({ tone, size: controlSize, mono, invalid, className })}
      {...props}
    />
  );
}

export function Select({
  tone,
  controlSize,
  mono,
  invalid,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & ControlStyleProps) {
  return (
    <select
      aria-invalid={invalid || props["aria-invalid"]}
      className={controlClasses({ tone, size: controlSize, mono, invalid, className })}
      {...props}
    />
  );
}

export function Textarea({
  tone,
  controlSize,
  mono,
  invalid,
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & ControlStyleProps) {
  return (
    <textarea
      aria-invalid={invalid || props["aria-invalid"]}
      className={controlClasses({ tone, size: controlSize, mono, invalid, className })}
      {...props}
    />
  );
}

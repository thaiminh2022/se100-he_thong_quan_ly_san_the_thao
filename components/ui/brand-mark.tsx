import Image from "next/image";

interface BrandMarkProps {
  readonly tone?: "light" | "dark";
  readonly subtitle?: string;
  readonly compact?: boolean;
  readonly size?: "md" | "lg";
  /** Lớp thêm cho phần chữ, ví dụ ẩn chữ ở khoảng màn hình chật. */
  readonly labelClassName?: string;
  /** Giữ tương thích chữ ký cũ nếu cần nhãn rút gọn. */
  readonly shortLabel?: string;
}

export function BrandMark({
  tone = "light",
  subtitle,
  compact = false,
  size = "md",
  labelClassName = "",
}: BrandMarkProps) {
  const isDark = tone === "dark";

  if (compact) {
    return (
      <span className="inline-flex items-center gap-2.5 shrink-0">
        <span
          aria-hidden="true"
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border ${
            isDark
              ? "border-[var(--emerald-bright)]/40 bg-[var(--forest-elevated)]"
              : "border-[var(--forest-deep)] bg-[var(--forest-primary)]"
          }`}
        >
          <Image
            src="/brand/fastfield-mark-light.png"
            alt=""
            width={26}
            height={16}
            className="h-4 w-auto object-contain"
            priority
          />
        </span>
        <span className={`flex flex-col leading-none ${labelClassName}`}>
          <span
            className={`text-sm font-bold tracking-tight whitespace-nowrap ${
              isDark ? "text-[var(--bg-surface)]" : "text-[var(--ink-primary)]"
            }`}
          >
            Fastfield
          </span>
          {subtitle ? (
            <span
              className={`mt-1 text-xs font-medium whitespace-nowrap ${
                isDark ? "text-[var(--forest-muted)]" : "text-[var(--ink-muted)]"
              }`}
            >
              {subtitle}
            </span>
          ) : null}
        </span>
      </span>
    );
  }

  const isLarge = size === "lg";

  return (
    <span className="inline-flex flex-col leading-none shrink-0">
      <Image
        src={isDark ? "/brand/fastfield-wordmark-light.png" : "/brand/fastfield-wordmark-dark.png"}
        alt="Fastfield"
        width={isLarge ? 225 : 150}
        height={isLarge ? 36 : 24}
        className={
          isLarge ? "h-8 w-auto object-contain sm:h-9" : "h-5 w-auto object-contain sm:h-[22px]"
        }
        priority
      />
      {subtitle ? (
        <span
          className={`mt-1.5 text-xs font-medium whitespace-nowrap ${
            isDark ? "text-[var(--forest-muted)]" : "text-[var(--ink-muted)]"
          }`}
        >
          {subtitle}
        </span>
      ) : null}
    </span>
  );
}

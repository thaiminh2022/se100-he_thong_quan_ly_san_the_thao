interface BrandMarkProps {
  readonly tone?: "light" | "dark";
  readonly subtitle?: string;
  readonly compact?: boolean;
  /** Lớp thêm cho phần chữ, ví dụ ẩn chữ ở khoảng màn hình chật. */
  readonly labelClassName?: string;
  /** Nhãn rút gọn hiển thị ở khung màn hình 1024–1279px thay vì ẩn hoàn toàn tên thương hiệu. */
  readonly shortLabel?: string;
}

export function BrandMark({
  tone = "light",
  subtitle,
  compact = false,
  labelClassName = "",
  shortLabel,
}: BrandMarkProps) {
  const isDark = tone === "dark";

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0">
      <span
        aria-hidden="true"
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border ${
          isDark
            ? "border-[var(--emerald-bright)]/40 bg-[var(--forest-elevated)] text-[var(--bg-surface)]"
            : "border-[var(--forest-deep)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
        }`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="2.5"
            y="4"
            width="19"
            height="16"
            rx="1"
            stroke="currentColor"
            strokeOpacity="0.88"
            strokeWidth="1.5"
          />
          <path d="M12 4v16" stroke="var(--emerald-bright)" strokeWidth="1.75" />
          <path
            d="M2.5 12h19M6.5 4v16M17.5 4v16"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
          />
        </svg>
      </span>
      <span className={`flex flex-col leading-none ${labelClassName}`}>
        <span
          className={`font-semibold tracking-tight whitespace-nowrap ${
            compact ? "text-sm" : "text-base"
          } ${isDark ? "text-[var(--bg-surface)]" : "text-[var(--ink-primary)]"}`}
        >
          {shortLabel ? (
            <>
              <span className="lg:max-xl:hidden">Sân Thể thao SE100</span>
              <span className="hidden lg:max-xl:inline">{shortLabel}</span>
            </>
          ) : (
            "Sân Thể thao SE100"
          )}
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

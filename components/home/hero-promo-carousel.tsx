"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrowRight } from "@/components/ui/icons";

export interface PromoSlide {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly badge?: string;
  readonly ctaLabel: string;
  readonly href: string;
  readonly secondaryCta?: {
    readonly label: string;
    readonly href: string;
  };
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly gradientClass: string;
  readonly badgeClass?: string;
}

export function HeroPromoCarousel({
  slides,
  intervalMs = 6500,
}: {
  readonly slides: readonly PromoSlide[];
  readonly intervalMs?: number;
}) {
  const [chiSo, setChiSo] = useState(0);
  const [tamDung, setTamDung] = useState(false);

  const tongSo = slides.length;
  const chiSoHopLe = tongSo > 0 ? chiSo % tongSo : 0;

  useEffect(() => {
    if (tongSo <= 1 || tamDung) return;
    const giamChuyenDong =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (giamChuyenDong) return;

    const timer = window.setInterval(() => {
      setChiSo((prev) => (prev + 1) % tongSo);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, tamDung, tongSo]);

  if (tongSo === 0) return null;

  function chuyenTruoc() {
    setChiSo((prev) => (prev - 1 + tongSo) % tongSo);
  }

  function chuyenTiep() {
    setChiSo((prev) => (prev + 1) % tongSo);
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Chương trình khuyến mãi & Giải đấu nổi bật"
      onMouseEnter={() => setTamDung(true)}
      onMouseLeave={() => setTamDung(false)}
      onFocus={() => setTamDung(true)}
      onBlur={() => setTamDung(false)}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[var(--forest-deep)] shadow-xl">
        <div
          className="flex transition-transform duration-1000 ease-in-out will-change-transform"
          style={{ transform: `translateX(-${chiSoHopLe * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              aria-hidden={idx !== chiSoHopLe}
              className="relative aspect-[16/10] w-full shrink-0 sm:aspect-[16/9] lg:aspect-[16/10]"
            >
              <Image
                src={slide.imageSrc}
                alt={slide.imageAlt}
                fill
                priority={idx === 0}
                sizes="(min-width: 1024px) 46vw, 100vw"
                className="object-cover object-center"
              />

              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${slide.gradientClass}`}
              />

              <div className="relative flex h-full flex-col justify-between px-12 py-5 sm:px-14 sm:py-6">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 drop-shadow-sm">
                    {slide.eyebrow}
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-2xl lg:text-[26px] lg:leading-tight">
                    {slide.title}
                  </h2>
                  <p className="line-clamp-2 text-xs leading-5 text-white/90 sm:text-sm">
                    {slide.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {slide.badge ? (
                    <span
                      className={`font-ledger inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold tracking-wide shadow-sm ${slide.badgeClass ?? "bg-white text-[var(--forest-primary)]"}`}
                    >
                      {slide.badge}
                    </span>
                  ) : null}
                  <Link
                    href={slide.href}
                    tabIndex={idx === chiSoHopLe ? 0 : -1}
                    className={
                      slide.secondaryCta && !slide.badge
                        ? "inline-flex items-center gap-1.5 rounded-full bg-[var(--emerald-highlight)] px-4 py-1.5 text-xs font-bold text-[#06241b] shadow-sm transition-colors hover:bg-white"
                        : "inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-black/35 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-[2px] transition-colors hover:bg-white hover:text-[var(--forest-primary)]"
                    }
                  >
                    <span>{slide.ctaLabel}</span>
                    <IconArrowRight size={13} />
                  </Link>
                  {slide.secondaryCta ? (
                    <Link
                      href={slide.secondaryCta.href}
                      tabIndex={idx === chiSoHopLe ? 0 : -1}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-black/35 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-[2px] transition-colors hover:bg-white hover:text-[var(--forest-primary)]"
                    >
                      <span>{slide.secondaryCta.label}</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>

        {tongSo > 1 ? (
          <>
            <button
              type="button"
              onClick={chuyenTruoc}
              aria-label="Banner trước"
              className="absolute top-1/2 left-2.5 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-[2px] transition-colors hover:bg-black/70"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M10 3.5 5.5 8 10 12.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={chuyenTiep}
              aria-label="Banner tiếp theo"
              className="absolute top-1/2 right-2.5 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-[2px] transition-colors hover:bg-black/70"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M6 3.5 10.5 8 6 12.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </>
        ) : null}
      </div>

      {tongSo > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setChiSo(idx)}
              aria-label={`Chuyển tới banner ${idx + 1}: ${s.title}`}
              aria-current={idx === chiSoHopLe ? "true" : undefined}
              className={`h-1.5 cursor-pointer rounded-full transition-all ${
                idx === chiSoHopLe
                  ? "w-6 bg-[var(--emerald-highlight)]"
                  : "w-1.5 bg-white/45 hover:bg-white/75"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

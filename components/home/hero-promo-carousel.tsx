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
  readonly badge: string;
  readonly ctaLabel: string;
  readonly href: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly gradientClass: string;
  readonly badgeClass: string;
}

export function HeroPromoCarousel({
  slides,
  intervalMs = 5000,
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

  const slide = slides[chiSoHopLe]!;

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
      className="relative overflow-hidden rounded-[var(--radius-panel)] border border-white/15 bg-[var(--forest-deep)] shadow-xl"
    >
      <div className="relative aspect-[16/10] w-full sm:aspect-[16/9] lg:aspect-[16/10]">
        <Image
          key={slide.id}
          src={slide.imageSrc}
          alt={slide.imageAlt}
          fill
          priority
          sizes="(min-width: 1024px) 46vw, 100vw"
          className="object-cover object-center transition-opacity duration-500"
        />

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${slide.gradientClass}`}
        />

        <div className="relative flex h-full flex-col justify-between p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 drop-shadow-sm">
              {slide.eyebrow}
            </span>
            <span className="font-ledger rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-semibold text-white/90 backdrop-blur-[2px]">
              {chiSoHopLe + 1} / {tongSo}
            </span>
          </div>

          <div className="max-w-[88%] space-y-2">
            <h2 className="text-xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-2xl lg:text-[26px] lg:leading-tight">
              {slide.title}
            </h2>
            <p className="line-clamp-2 text-xs leading-5 text-white/90 sm:text-sm">
              {slide.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <span
              className={`font-ledger inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold tracking-wide shadow-sm ${slide.badgeClass}`}
            >
              {slide.badge}
            </span>
            <Link
              href={slide.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-black/35 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-[2px] transition-colors hover:bg-white hover:text-[var(--forest-primary)]"
            >
              <span>{slide.ctaLabel}</span>
              <IconArrowRight size={13} />
            </Link>
          </div>
        </div>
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

          <div className="flex items-center justify-center gap-1.5 bg-black/35 py-2 backdrop-blur-[2px]">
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
        </>
      ) : null}
    </div>
  );
}

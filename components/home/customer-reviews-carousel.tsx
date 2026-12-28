"use client";

import { useEffect, useState } from "react";

export interface CustomerReview {
  readonly id: string;
  readonly author: string;
  readonly date: string;
  readonly sport: string;
  readonly rating: number;
  readonly content: string;
}

const DEFAULT_REVIEWS: readonly CustomerReview[] = [
  {
    id: "rev-1",
    author: "Nguyễn Minh Khang",
    date: "19/12/2026",
    sport: "Cầu lông",
    rating: 5,
    content:
      "Thảm sân Nhà A bám chân tốt, đèn LED không bị chói mắt khi đánh cầu cao. Đặt sân trên web thấy rõ từng khung 30 phút nên nhóm mình chốt lịch rất nhanh, không còn phải nhắn tin hỏi sân trống.",
  },
  {
    id: "rev-2",
    author: "Trần Thảo Vy",
    date: "14/12/2026",
    sport: "Pickleball",
    rating: 5,
    content:
      "Khu Pickleball có mái che thoáng mát, trời mưa nhẹ vẫn chơi bình thường. Mình thích nhất là đặt được nhiều khung giờ cùng lúc trong một đơn và nhận sân ở quầy lễ tân chỉ mất chưa tới một phút.",
  },
  {
    id: "rev-3",
    author: "Lê Hoàng Nam",
    date: "08/12/2026",
    sport: "Tennis",
    rating: 5,
    content:
      "Mặt sân cứng khu C có độ nảy chuẩn, khoảng chạy biên rộng và đèn buổi tối rất sáng. Bảng giá theo khung giờ thường và giờ cao điểm hiển thị minh bạch ngay trước khi xác nhận đặt cọc.",
  },
  {
    id: "rev-4",
    author: "Phạm Quỳnh Anh",
    date: "02/12/2026",
    sport: "Cầu lông",
    rating: 5,
    content:
      "Nhóm công ty mình đặt cố định 2 sân mỗi tuần. Quầy lễ tân hỗ trợ nhiệt tình, có sẵn nước uống và cho thuê vợt dự phòng khi bạn cùng nhóm quên mang theo dụng cụ.",
  },
  {
    id: "rev-5",
    author: "Đặng Quốc Huy",
    date: "27/11/2026",
    sport: "Pickleball",
    rating: 5,
    content:
      "Lần đầu đặt nhanh không cần tài khoản vẫn thanh toán gọn lẹ, sau đó tạo tài khoản hội viên để chỉ cần cọc 30% cho các lần sau. Trải nghiệm đặt sân rất mượt trên cả điện thoại.",
  },
  {
    id: "rev-6",
    author: "Võ Thị Mỹ Linh",
    date: "21/11/2026",
    sport: "Tennis",
    rating: 5,
    content:
      "Không gian trung tâm sạch sẽ, bãi gửi xe rộng và khu vực nghỉ giữa hiệp mát mẻ. Có lần nhóm mình cần dời giờ sang hôm sau, thao tác trực tiếp trên web rất rõ ràng và thuận tiện.",
  },
];

function StarRow({
  rating,
  size = "md",
}: {
  readonly rating: number;
  readonly size?: "sm" | "md";
}) {
  const boxClass = size === "sm" ? "h-5 w-5" : "h-6 w-6";
  const iconSize = size === "sm" ? 12 : 14;

  return (
    <div className="flex items-center gap-1" aria-label={`${rating} trên 5 sao`}>
      {Array.from({ length: 5 }, (_, idx) => {
        const filled = idx < rating;
        return (
          <span
            key={idx}
            className={`inline-flex ${boxClass} items-center justify-center rounded-[3px] ${
              filled
                ? "bg-[var(--emerald-accent)] text-white"
                : "bg-[var(--border-hairline)] text-white"
            }`}
          >
            <svg
              width={iconSize}
              height={iconSize}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.4l-4.94 2.61.94-5.5-4-3.9 5.53-.8L10 1.8z" />
            </svg>
          </span>
        );
      })}
    </div>
  );
}

export function CustomerReviewsCarousel({
  reviews = DEFAULT_REVIEWS,
  intervalMs = 5500,
}: {
  readonly reviews?: readonly CustomerReview[];
  readonly intervalMs?: number;
}) {
  const [chiSo, setChiSo] = useState(0);
  const [tamDung, setTamDung] = useState(false);
  const [soHienThi, setSoHienThi] = useState(3);

  useEffect(() => {
    function capNhatSoHienThi() {
      if (window.innerWidth >= 1024) {
        setSoHienThi(3);
      } else if (window.innerWidth >= 768) {
        setSoHienThi(2);
      } else {
        setSoHienThi(1);
      }
    }
    capNhatSoHienThi();
    window.addEventListener("resize", capNhatSoHienThi);
    return () => window.removeEventListener("resize", capNhatSoHienThi);
  }, []);

  const maxIndex = Math.max(0, reviews.length - soHienThi);
  const chiSoHopLe = Math.min(chiSo, maxIndex);

  useEffect(() => {
    if (maxIndex === 0 || tamDung) return;
    const giamChuyenDong =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (giamChuyenDong) return;

    const timer = window.setInterval(() => {
      setChiSo((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, maxIndex, tamDung]);

  if (reviews.length === 0) return null;

  function chuyenTruoc() {
    setChiSo((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }

  function chuyenTiep() {
    setChiSo((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }

  // Gap is 20px (gap-5); translate by (100% + 20px) / soHienThi per step.
  const translateStyle =
    chiSoHopLe === 0
      ? "translateX(0px)"
      : `translateX(calc(-${chiSoHopLe} * (100% + 1.25rem) / ${soHienThi}))`;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Đánh giá từ khách hàng"
      className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14 sm:py-16"
      onMouseEnter={() => setTamDung(true)}
      onMouseLeave={() => setTamDung(false)}
      onFocus={() => setTamDung(true)}
      onBlur={() => setTamDung(false)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--emerald-ink)]">
            Hơn 1.200 lượt chơi mỗi tháng
          </p>
          <h2 className="text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[32px] sm:leading-tight">
            Khách hàng nói gì về Fastfield?
          </h2>
          <p className="text-sm leading-6 text-[var(--ink-secondary)]">
            Cảm nhận thực tế từ người chơi và các đội nhóm đặt sân Cầu lông, Pickleball và Tennis
            tại trung tâm.
          </p>
        </div>

        <div className="mt-8 overflow-hidden">
          <div
            className="flex gap-5 transition-transform duration-700 ease-in-out will-change-transform"
            style={{ transform: translateStyle }}
          >
            {reviews.map((review) => (
              <article
                key={review.id}
                className="flex w-full shrink-0 flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-page)] p-6 md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
              >
                <div>
                  <StarRow rating={review.rating} />
                  <p className="mt-4 text-sm leading-6 text-[var(--ink-secondary)]">
                    &ldquo;{review.content}&rdquo;
                  </p>
                </div>

                <div className="mt-6 border-t border-[var(--border-hairline)]/70 pt-4">
                  <p className="text-sm font-bold text-[var(--ink-primary)]">{review.author}</p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {review.date} · {review.sport}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <StarRow rating={5} size="sm" />
            <span className="text-sm font-bold text-[var(--ink-primary)]">Xuất sắc</span>
            <span className="text-xs text-[var(--ink-muted)]">
              <strong className="font-ledger font-semibold text-[var(--ink-secondary)]">
                4.9 / 5
              </strong>{" "}
              từ người chơi tại Fastfield
            </span>
          </div>

          {maxIndex > 0 ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: maxIndex + 1 }, (_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setChiSo(idx)}
                    aria-label={`Xem nhóm đánh giá ${idx + 1}`}
                    aria-current={idx === chiSoHopLe ? "true" : undefined}
                    className={`h-1.5 cursor-pointer rounded-full transition-all ${
                      idx === chiSoHopLe
                        ? "w-6 bg-[var(--forest-primary)]"
                        : "w-1.5 bg-[var(--border-hairline)] hover:bg-[var(--ink-muted)]"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={chuyenTruoc}
                  aria-label="Đánh giá trước"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:border-[var(--forest-primary)] hover:bg-[var(--bg-page)]"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M10 3.5 5.5 8 10 12.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={chuyenTiep}
                  aria-label="Đánh giá tiếp theo"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:border-[var(--forest-primary)] hover:bg-[var(--bg-page)]"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M6 3.5 10.5 8 6 12.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

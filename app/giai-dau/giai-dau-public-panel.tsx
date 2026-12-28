"use client";

import { useEffect, useState } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { IconClose } from "@/components/ui/icons";
import { NHAN_MON, dinhDangNgayVN, dinhDangTienVnd, type LoaiMon } from "@/lib/dat-san/types";

export interface GiaiDauPublicItem {
  readonly id: string;
  readonly ma_giai: string;
  readonly ten_giai: string;
  readonly loai_mon: LoaiMon;
  readonly ngay_bat_dau: string;
  readonly ngay_ket_thuc: string;
  readonly le_phi: number;
  readonly so_luong_toi_da: number;
  readonly trang_thai: string;
  readonly mo_ta: string | null;
}

const NHAN_TRANG_THAI_GIAI: Record<string, { readonly label: string; readonly tone: BadgeTone }> = {
  mo_dang_ky: { label: "Đang mở đăng ký", tone: "emerald" },
  dang_dien_ra: { label: "Đang diễn ra", tone: "cobalt" },
  da_ket_thuc: { label: "Đã kết thúc", tone: "neutral" },
  da_huy: { label: "Đã hủy", tone: "crimson" },
};

function lamSachMoTaGiai(moTa: string | null): string {
  if (!moTa) return "";
  return moTa
    .replace(/,?\s*dữ liệu mẫu\.?/gi, "")
    .trim()
    .replace(/,\s*$/, "");
}

export function GiaiDauPublicPanel({
  danhSachGiai,
}: {
  readonly danhSachGiai: readonly GiaiDauPublicItem[];
}) {
  const [giaiLienHe, setGiaiLienHe] = useState<GiaiDauPublicItem | null>(null);

  useEffect(() => {
    if (!giaiLienHe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGiaiLienHe(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [giaiLienHe]);

  return (
    <div className="space-y-6">
      {danhSachGiai.length === 0 ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
          Hiện chưa có giải đấu nào đang mở.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {danhSachGiai.map((g) => {
            const moTaSach = lamSachMoTaGiai(g.mo_ta);
            const tt = NHAN_TRANG_THAI_GIAI[g.trang_thai] ?? {
              label: g.trang_thai,
              tone: "neutral" as BadgeTone,
            };

            return (
              <article
                key={g.id}
                className="flex flex-col justify-between space-y-4 rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-[var(--ink-primary)]">{g.ten_giai}</h2>
                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                      <StatusBadge tone="emerald">{NHAN_MON[g.loai_mon] ?? g.loai_mon}</StatusBadge>
                      <StatusBadge tone={tt.tone} dot={g.trang_thai === "mo_dang_ky"}>
                        {tt.label}
                      </StatusBadge>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-[var(--ink-secondary)]">
                    <p>
                      Thời gian:{" "}
                      <span className="font-ledger">
                        {dinhDangNgayVN(g.ngay_bat_dau)} – {dinhDangNgayVN(g.ngay_ket_thuc)}
                      </span>
                    </p>
                    <p>
                      Lệ phí: <strong className="font-ledger">{dinhDangTienVnd(g.le_phi)}</strong> ·
                      Giới hạn: <strong className="font-ledger">{g.so_luong_toi_da}</strong> suất
                      đăng ký
                    </p>
                    {moTaSach ? <p className="pt-1 text-[var(--ink-muted)]">{moTaSach}</p> : null}
                  </div>
                </div>

                {g.trang_thai === "mo_dang_ky" ? (
                  <p className="border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-secondary)]">
                    <button
                      type="button"
                      onClick={() => setGiaiLienHe(g)}
                      className="cursor-pointer font-semibold text-[var(--forest-primary)] underline underline-offset-2 hover:text-[var(--emerald-accent)]"
                    >
                      Liên hệ trung tâm
                    </button>{" "}
                    để đăng ký tham gia.
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {giaiLienHe ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setGiaiLienHe(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-center-title"
            style={{ boxShadow: "var(--shadow-overlay)" }}
            className="w-full max-w-md rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
                  Đăng ký giải đấu
                </p>
                <h2
                  id="contact-center-title"
                  className="mt-0.5 text-lg font-bold text-[var(--ink-primary)]"
                >
                  Liên hệ Trung tâm Fastfield
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGiaiLienHe(null)}
                aria-label="Đóng cửa sổ liên hệ"
                className="cursor-pointer rounded-[var(--radius-control)] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              >
                <IconClose size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-3.5 py-2.5 text-xs text-[var(--emerald-ink)]">
                Giải quan tâm: <strong>{giaiLienHe.ten_giai}</strong> (
                <span className="font-ledger">
                  {dinhDangNgayVN(giaiLienHe.ngay_bat_dau)} –{" "}
                  {dinhDangNgayVN(giaiLienHe.ngay_ket_thuc)}
                </span>
                )
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
                  <div>
                    <dt className="text-xs font-medium text-[var(--ink-muted)]">
                      Hotline lễ tân / Zalo
                    </dt>
                    <dd className="mt-0.5 font-ledger font-bold text-[var(--ink-primary)]">
                      <a href="tel:02837252002" className="hover:underline">
                        028 3725 2002
                      </a>
                    </dd>
                  </div>
                  <CopyButton value="02837252002" label="Sao chép" />
                </div>

                <div className="border-b border-[var(--border-hairline)] pb-2.5">
                  <dt className="text-xs font-medium text-[var(--ink-muted)]">Email liên hệ</dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    <a
                      href="mailto:lienhe@trungtamthethao.vn"
                      className="text-[var(--forest-primary)] hover:underline"
                    >
                      lienhe@trungtamthethao.vn
                    </a>
                  </dd>
                </div>

                <div className="border-b border-[var(--border-hairline)] pb-2.5">
                  <dt className="text-xs font-medium text-[var(--ink-muted)]">
                    Địa chỉ đăng ký trực tiếp
                  </dt>
                  <dd className="mt-0.5 text-[var(--ink-secondary)]">
                    Khu phố 6, phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-[var(--ink-muted)]">Giờ tiếp nhận</dt>
                  <dd className="mt-0.5 font-ledger font-medium text-[var(--ink-primary)]">
                    06:00 – 22:00 (tất cả các ngày trong tuần)
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <a
                href="tel:02837252002"
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                Gọi ngay
              </a>
              <button
                type="button"
                onClick={() => setGiaiLienHe(null)}
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

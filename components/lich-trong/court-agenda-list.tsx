"use client";

import { useMemo } from "react";
import { tinhTrangThaiSlot } from "@/lib/dat-san/tinh-toan-lich";
import {
  type LichGiuChoItem,
  NHAN_MON,
  type SanItem,
  dinhDangPhut,
  taoMocThoiGianVN,
} from "@/lib/dat-san/types";
import { nhomMocTheoBuoi } from "./helpers";

export function CourtAgendaList({
  ngay,
  sanLoc,
  cacMocPhut,
  buocPhut,
  lichTheoSan,
  nowMs,
  sanIdChon,
  tuPhutChon,
  denPhutChon,
  onChonSlot,
}: {
  readonly ngay: string;
  readonly sanLoc: readonly SanItem[];
  readonly cacMocPhut: readonly number[];
  readonly buocPhut: number;
  readonly lichTheoSan: ReadonlyMap<string, readonly LichGiuChoItem[]>;
  readonly nowMs: number;
  readonly sanIdChon: string;
  readonly tuPhutChon: number | null;
  readonly denPhutChon: number | null;
  readonly onChonSlot: (san: SanItem, phut: number) => void;
}) {
  const cacNhomBuoi = useMemo(() => nhomMocTheoBuoi(cacMocPhut), [cacMocPhut]);

  return (
    <div
      aria-label="Danh sách khung giờ trống theo từng sân"
      className="divide-y divide-[var(--border-hairline)]"
    >
      {sanLoc.map((san) => {
        const lichCuaSan = lichTheoSan.get(san.id) ?? [];
        const mocTrongTheoBuoi = cacNhomBuoi
          .map((nhom) => ({
            ...nhom,
            slotsTrong: nhom.cacMoc.filter((phut) => {
              const slotBatDauMs = taoMocThoiGianVN(ngay, phut).getTime();
              if (slotBatDauMs < nowMs - 60_000) return false;
              const slotKetThucMs = taoMocThoiGianVN(ngay, phut + buocPhut).getTime();
              return (
                tinhTrangThaiSlot({ san, lichCuaSan, slotBatDauMs, slotKetThucMs, nowMs }) ===
                "trong"
              );
            }),
          }))
          .filter((n) => n.slotsTrong.length > 0);
        const tongTrong = mocTrongTheoBuoi.reduce((s, n) => s + n.slotsTrong.length, 0);

        return (
          <article key={san.id} className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                  <span className="font-ledger text-[var(--forest-primary)]">{san.ma_san}</span> ·{" "}
                  {san.ten_san}
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  {NHAN_MON[san.loai_mon]} · {san.vi_tri}
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-ledger text-xs font-semibold ${
                  san.trang_thai === "bao_tri" || tongTrong === 0
                    ? "border-[var(--border-control)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                    : "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                }`}
              >
                {san.trang_thai === "bao_tri"
                  ? "Bảo trì"
                  : tongTrong > 0
                    ? `${tongTrong} khung trống`
                    : "Hết khung trống"}
              </span>
            </div>

            {san.trang_thai === "bao_tri" ? (
              <p className="text-xs text-[var(--ink-muted)]">
                Sân đang tạm khóa bảo trì trong ngày này.
              </p>
            ) : tongTrong === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                Không còn khung giờ trống khả dụng cho ngày đã chọn.
              </p>
            ) : (
              <div className="space-y-2.5">
                {mocTrongTheoBuoi.map((nhom) => (
                  <div key={nhom.id} className="space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--ink-secondary)]">{nhom.nhan}</p>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                      {nhom.slotsTrong.map((phut) => {
                        const dangDuocChon =
                          sanIdChon === san.id &&
                          tuPhutChon !== null &&
                          denPhutChon !== null &&
                          phut >= tuPhutChon &&
                          phut < denPhutChon;
                        return (
                          <button
                            key={phut}
                            type="button"
                            onClick={() => onChonSlot(san, phut)}
                            data-testid={`agenda-slot-${san.ma_san}-${dinhDangPhut(phut)}`}
                            aria-pressed={dangDuocChon}
                            aria-label={`${san.ma_san} ${dinhDangPhut(phut)}–${dinhDangPhut(phut + buocPhut)} Trống`}
                            className={`min-h-11 sm:min-h-9 cursor-pointer rounded-[var(--radius-control)] border px-3 py-1.5 font-ledger text-xs font-semibold transition-colors ${
                              dangDuocChon
                                ? "border-[var(--forest-deep)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                                : "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)] hover:bg-[var(--emerald-line)]"
                            }`}
                          >
                            {dinhDangPhut(phut)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

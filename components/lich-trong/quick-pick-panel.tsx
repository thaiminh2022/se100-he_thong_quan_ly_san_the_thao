"use client";

import { FieldLabel, Select } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { kiemTraKhoangSlotTrong } from "@/lib/dat-san/tinh-toan-lich";
import {
  type GioMoCuaItem,
  type LichGiuChoItem,
  type SanItem,
  dinhDangPhut,
  taoMocThoiGianVN,
} from "@/lib/dat-san/types";

export function QuickPickPanel({
  moChonNhanh,
  onToggleMo,
  dangTaiNgay,
  ngay,
  nowMs,
  buocPhut,
  gioMoNgay,
  cacMocPhut,
  sanLoc,
  sanDangChon,
  sanIdChon,
  tuPhutChon,
  lichTheoSan,
  onChangeSan,
  onChangeGioBatDau,
  onXoaLuaChon,
}: {
  readonly moChonNhanh: boolean;
  readonly onToggleMo: () => void;
  readonly dangTaiNgay: boolean;
  readonly ngay: string;
  readonly nowMs: number;
  readonly buocPhut: number;
  readonly gioMoNgay: GioMoCuaItem | null;
  readonly cacMocPhut: readonly number[];
  readonly sanLoc: readonly SanItem[];
  readonly sanDangChon: SanItem | null;
  readonly sanIdChon: string;
  readonly tuPhutChon: number | null;
  readonly lichTheoSan: ReadonlyMap<string, readonly LichGiuChoItem[]>;
  readonly onChangeSan: (idMoi: string) => void;
  readonly onChangeGioBatDau: (tuPhut: number) => void;
  readonly onXoaLuaChon: () => void;
}) {
  return (
    <Panel className="min-w-0 xl:col-span-4 xl:col-start-9">
      <button
        type="button"
        aria-expanded={moChonNhanh}
        aria-controls="chon-nhanh"
        onClick={onToggleMo}
        className="flex min-h-11 w-full items-center justify-between px-4 text-sm font-semibold text-[var(--forest-primary)] xl:hidden"
      >
        Chọn sân và giờ{" "}
        <span aria-hidden="true" className="text-lg">
          {moChonNhanh ? "−" : "+"}
        </span>
      </button>
      <fieldset
        id="chon-nhanh"
        disabled={dangTaiNgay}
        className={`min-w-0 px-4 pb-4 xl:block xl:p-5 ${moChonNhanh ? "block" : "hidden"}`}
      >
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="chon-san-nhanh" className="sm:text-xs">
                Sân
              </FieldLabel>
              {sanIdChon || tuPhutChon !== null ? (
                <button
                  type="button"
                  onClick={onXoaLuaChon}
                  className="min-h-11 cursor-pointer text-xs font-semibold text-[var(--status-crimson)] hover:underline"
                >
                  Bỏ chọn
                </button>
              ) : null}
            </div>
            <Select
              id="chon-san-nhanh"
              value={sanIdChon}
              onChange={(e) => onChangeSan(e.target.value)}
              className="mt-1"
            >
              <option value="">Chọn sân</option>
              {sanLoc
                .filter((s) => s.trang_thai !== "bao_tri")
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.ma_san} – {s.ten_san}
                  </option>
                ))}
            </Select>
          </div>

          {gioMoNgay && gioMoNgay.dang_mo_cua && cacMocPhut.length > 0 ? (
            <div>
              <FieldLabel htmlFor="chon-gio-bat-dau" className="sm:text-xs">
                Giờ bắt đầu
              </FieldLabel>
              <Select
                id="chon-gio-bat-dau"
                disabled={!sanDangChon}
                value={tuPhutChon ?? ""}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  if (Number.isFinite(val)) onChangeGioBatDau(val);
                }}
                className="mt-1"
              >
                <option value="">-- Chọn giờ --</option>
                {cacMocPhut.map((phut) => {
                  const batDauMs = taoMocThoiGianVN(ngay, phut).getTime();
                  const daQua = batDauMs < nowMs - 60_000;
                  const ban =
                    sanDangChon !== null &&
                    !kiemTraKhoangSlotTrong({
                      san: sanDangChon,
                      lichCuaSan: lichTheoSan.get(sanDangChon.id) ?? [],
                      ngayYYYYMMDD: ngay,
                      tuPhut: phut,
                      denPhut: phut + buocPhut,
                      buocPhut,
                      nowMs,
                    });
                  return (
                    <option key={phut} value={phut} disabled={daQua || ban}>
                      {dinhDangPhut(phut)}
                      {daQua ? " (Đã qua)" : ban ? " (Đã kín)" : ""}
                    </option>
                  );
                })}
              </Select>
            </div>
          ) : null}
        </div>
      </fieldset>
    </Panel>
  );
}

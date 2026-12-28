"use client";

import { type ReactNode, type RefObject, useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { type GioMoCuaItem, type SanItem, dinhDangNgayVN, dinhDangPhut } from "@/lib/dat-san/types";
import { MAU_SLOT, dieuHuongLich } from "./helpers";

export type CheDoXemLich = "luoi" | "agenda";

export function SlotMatrixTable({
  ngay,
  cacSan,
  sanLoc,
  gioMoNgay,
  coLichMoCua,
  cacMocPhut,
  datTruocToiDaNgay,
  mocSangDauTien,
  mocChieuDauTien,
  mocToiDauTien,
  loiTaiLich,
  dangTaiNgay,
  ngayMoCuaGanNhat,
  luoiRef,
  hangLich,
  cheDoXem,
  onChangeCheDoXem,
  agendaContent,
  onDoiNgay,
  onTaiDanhSachSan,
  onCuonToiBuoi,
}: {
  readonly ngay: string;
  readonly cacSan: readonly SanItem[];
  readonly sanLoc: readonly SanItem[];
  readonly gioMoNgay: GioMoCuaItem | null;
  readonly coLichMoCua: boolean;
  readonly cacMocPhut: readonly number[];
  readonly datTruocToiDaNgay: number;
  readonly mocSangDauTien: number | null;
  readonly mocChieuDauTien: number | null;
  readonly mocToiDauTien: number | null;
  readonly loiTaiLich: string | null;
  readonly dangTaiNgay: boolean;
  readonly ngayMoCuaGanNhat: string | null;
  readonly luoiRef: RefObject<HTMLDivElement | null>;
  readonly hangLich: ReactNode;
  readonly cheDoXem: CheDoXemLich;
  readonly onChangeCheDoXem: (mode: CheDoXemLich) => void;
  readonly agendaContent: ReactNode;
  readonly onDoiNgay: (ngayMoi: string) => void;
  readonly onTaiDanhSachSan: () => void;
  readonly onCuonToiBuoi: (phut: number) => void;
}) {
  const [coCuonPhai, setCoCuonPhai] = useState(false);

  useEffect(() => {
    const luoi = luoiRef.current;
    if (cheDoXem !== "luoi" || !luoi) return;

    const capNhatCuonPhai = () => {
      setCoCuonPhai(luoi.scrollWidth - luoi.clientWidth - luoi.scrollLeft > 4);
    };

    const rafId = requestAnimationFrame(capNhatCuonPhai);
    luoi.addEventListener("scroll", capNhatCuonPhai, { passive: true });
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(capNhatCuonPhai) : null;
    observer?.observe(luoi);
    return () => {
      cancelAnimationFrame(rafId);
      luoi.removeEventListener("scroll", capNhatCuonPhai);
      observer?.disconnect();
    };
  }, [cheDoXem, luoiRef, cacMocPhut.length, sanLoc.length, dangTaiNgay]);

  return (
    <section className="min-w-0 xl:col-span-8 xl:row-span-2 xl:row-start-1">
      <a
        href="#bang-xac-nhan-dat-san"
        className="sr-only focus:not-sr-only focus:block focus:p-3 focus:underline"
      >
        Đến phần báo giá
      </a>
      <Panel className="overflow-hidden max-sm:[&>div:first-child]:gap-2 max-sm:[&>div:first-child]:p-3">
        <PanelHeader
          title={`Lịch sân · ${dinhDangNgayVN(ngay)}`}
          description={
            cacSan.length === 0
              ? "Chưa có dữ liệu sân khả dụng trong hệ thống"
              : gioMoNgay && gioMoNgay.dang_mo_cua
                ? cheDoXem === "agenda"
                  ? `${dinhDangPhut(gioMoNgay.gio_mo_phut)}–${dinhDangPhut(gioMoNgay.gio_dong_phut)} · Chọn khung giờ trống theo từng sân.`
                  : `${dinhDangPhut(gioMoNgay.gio_mo_phut)}–${dinhDangPhut(gioMoNgay.gio_dong_phut)}`
                : "Trung tâm đóng cửa trong ngày này"
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              {!loiTaiLich && coLichMoCua && cacMocPhut.length > 0 ? (
                <div
                  role="group"
                  aria-label="Chế độ xem lịch"
                  className="inline-flex overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)]"
                >
                  <button
                    type="button"
                    aria-pressed={cheDoXem === "luoi"}
                    onClick={() => onChangeCheDoXem("luoi")}
                    className={`min-h-11 sm:min-h-8 whitespace-nowrap cursor-pointer px-2.5 py-1 text-xs font-semibold transition-colors ${
                      cheDoXem === "luoi"
                        ? "bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    Lưới
                  </button>
                  <button
                    type="button"
                    aria-pressed={cheDoXem === "agenda"}
                    onClick={() => onChangeCheDoXem("agenda")}
                    className={`min-h-11 sm:min-h-8 whitespace-nowrap cursor-pointer border-l border-[var(--border-control)] px-2.5 py-1 text-xs font-semibold transition-colors ${
                      cheDoXem === "agenda"
                        ? "bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    Theo sân
                  </button>
                </div>
              ) : null}
              {!loiTaiLich && cheDoXem === "luoi" && coLichMoCua && cacMocPhut.length > 0 ? (
                <div
                  role="group"
                  aria-label="Nhảy nhanh tới buổi"
                  className="flex items-center gap-2 max-sm:[&>button]:min-w-16"
                >
                  {mocSangDauTien !== null ? (
                    <button
                      type="button"
                      onClick={() => onCuonToiBuoi(mocSangDauTien)}
                      className="min-h-11 sm:min-h-8 cursor-pointer rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Sáng
                    </button>
                  ) : null}
                  {mocChieuDauTien !== null ? (
                    <button
                      type="button"
                      onClick={() => onCuonToiBuoi(mocChieuDauTien)}
                      className="min-h-11 sm:min-h-8 cursor-pointer rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Chiều
                    </button>
                  ) : null}
                  {mocToiDauTien !== null ? (
                    <button
                      type="button"
                      onClick={() => onCuonToiBuoi(mocToiDauTien)}
                      className="min-h-11 sm:min-h-8 cursor-pointer rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Tối
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          }
        />

        {loiTaiLich ? (
          <div
            role="alert"
            className="m-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
          >
            <p className="font-medium">
              {loiTaiLich}{" "}
              <a href="tel:02837252002" className="underline">
                Gọi lễ tân
              </a>
            </p>
            <button
              type="button"
              onClick={() => onDoiNgay(ngay)}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Thử tải lại
            </button>
          </div>
        ) : cacSan.length === 0 ? (
          <div className="px-5 py-8 text-sm text-[var(--ink-secondary)]">
            <p className="font-semibold text-[var(--ink-primary)]">
              Hiện chưa có sân khả dụng trong hệ thống.
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Dữ liệu danh sách sân chưa được đồng bộ hoặc toàn bộ sân đang tạm ngưng hoạt động. Vui
              lòng thử tải lại sau hoặc liên hệ quầy lễ tân.
            </p>
            <button
              type="button"
              onClick={onTaiDanhSachSan}
              className={buttonClasses({ variant: "secondary", size: "sm", className: "mt-3" })}
            >
              Tải lại danh sách sân
            </button>
          </div>
        ) : !gioMoNgay || !gioMoNgay.dang_mo_cua || cacMocPhut.length === 0 ? (
          <div className="px-5 py-8 text-sm text-[var(--ink-secondary)]">
            <p className="font-semibold text-[var(--ink-primary)]">
              Trung tâm tạm đóng cửa vào ngày {dinhDangNgayVN(ngay)}.
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Vui lòng chọn ngày khác trong phạm vi đặt trước tối đa ({datTruocToiDaNgay} ngày) để
              xem khung giờ trống.
            </p>
            {ngayMoCuaGanNhat ? (
              <button
                type="button"
                onClick={() => onDoiNgay(ngayMoCuaGanNhat)}
                className={buttonClasses({ variant: "forest", size: "sm", className: "mt-3" })}
              >
                Chuyển sang ngày mở cửa gần nhất ({dinhDangNgayVN(ngayMoCuaGanNhat)}) →
              </button>
            ) : null}
          </div>
        ) : sanLoc.length === 0 ? (
          <div className="px-5 py-8 text-sm text-[var(--ink-secondary)]">
            Không có sân nào phù hợp với bộ lọc môn đã chọn.
          </div>
        ) : cheDoXem === "agenda" ? (
          <div
            aria-busy={dangTaiNgay}
            inert={dangTaiNgay}
            className={`transition-opacity ${dangTaiNgay ? "pointer-events-none opacity-50" : ""}`}
          >
            {agendaContent}
          </div>
        ) : (
          <div className="relative">
            <div
              ref={luoiRef}
              aria-busy={dangTaiNgay}
              inert={dangTaiNgay}
              className={`[container-type:inline-size] max-h-[58dvh] overflow-auto scroll-pl-[84px] scroll-pt-10 transition-opacity sm:scroll-pl-[144px] ${dangTaiNgay ? "pointer-events-none opacity-50" : ""}`}
            >
              <table
                aria-describedby="huong-dan-ban-phim"
                onKeyDown={dieuHuongLich}
                onFocus={(event) => {
                  const nut = event.target;
                  if (!(nut instanceof HTMLButtonElement) || nut.tabIndex === 0) return;
                  const cu =
                    event.currentTarget.querySelector<HTMLButtonElement>('button[tabindex="0"]');
                  if (cu) cu.tabIndex = -1;
                  nut.tabIndex = 0;
                }}
                aria-label={`Lịch sân ${dinhDangNgayVN(ngay)}`}
                className="min-w-full border-separate border-spacing-0 text-xs [&_td]:border-b [&_th]:border-b"
              >
                <caption id="huong-dan-ban-phim" className="sr-only">
                  Dùng các phím mũi tên để chuyển giữa các ô trống, phím Home hoặc End để nhảy về
                  đầu hoặc cuối hàng, nhấn Enter để chọn.
                </caption>
                <thead className="sticky top-0 z-20">
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                    <th
                      scope="col"
                      className="sticky left-0 z-30 min-w-[84px] border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] sm:min-w-[144px]"
                    >
                      Sân
                    </th>
                    {cacMocPhut.map((phut, idx) => {
                      const laCotCuoi = idx === cacMocPhut.length - 1;
                      const mocKetThuc =
                        laCotCuoi && gioMoNgay ? dinhDangPhut(gioMoNgay.gio_dong_phut) : null;
                      return (
                        <th
                          key={phut}
                          scope="col"
                          className="relative h-9 min-w-[max(54px,calc((100cqw-84px)/4))] min-[390px]:min-w-[calc((100cqw-84px)/5)] overflow-visible bg-[var(--bg-subtle)] p-0 font-ledger text-xs font-semibold text-[var(--ink-secondary)] sm:min-w-[56px]"
                        >
                          <span
                            className={`absolute top-1.5 whitespace-nowrap leading-none ${
                              idx === 0 ? "left-1" : "left-0 -translate-x-1/2"
                            }`}
                          >
                            {dinhDangPhut(phut)}
                          </span>
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 left-0 h-1.5 w-[2px] -translate-x-1/2 bg-[var(--emerald-accent)]"
                          />
                          {mocKetThuc ? (
                            <>
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 right-1 whitespace-nowrap leading-none"
                              >
                                {mocKetThuc}
                              </span>
                              <span
                                aria-hidden="true"
                                className="absolute right-0 bottom-0 h-1.5 w-[2px] bg-[var(--emerald-accent)]"
                              />
                            </>
                          ) : null}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                {hangLich}
              </table>
            </div>
            {coCuonPhai ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-30 w-8 bg-gradient-to-l from-[var(--bg-surface)] to-transparent"
              />
            ) : null}
          </div>
        )}
        {!loiTaiLich && coLichMoCua && cacMocPhut.length > 0 && sanLoc.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 text-xs font-medium text-[var(--ink-secondary)] sm:px-5">
            {(["trong", "dang_giu_cho", "da_dat", "bao_tri"] as const).map((tt) => (
              <span key={tt} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`inline-block h-4 w-4 rounded-[var(--radius-slot)] border border-[var(--border-control)] ${MAU_SLOT[tt].bg}`}
                />
                {MAU_SLOT[tt].nhan}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-flex h-4 w-4 items-center justify-center rounded-[var(--radius-slot)] border-2 border-[var(--forest-deep)] bg-[var(--emerald-accent)] text-white"
              >
                <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3.5 8.5 6.5 11.5 12.5 4.5"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Đang chọn
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 rounded-[var(--radius-slot)] border border-[#d1d5db] bg-[#e5e7eb]"
              />
              Đã qua giờ
            </span>
          </div>
        ) : null}
      </Panel>
    </section>
  );
}

"use client";

import type { ReactNode, RefObject } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { type GioMoCuaItem, type SanItem, dinhDangNgayVN, dinhDangPhut } from "@/lib/dat-san/types";
import { dieuHuongLich } from "./helpers";

export function SlotMatrixTable({
  ngay,
  cacSan,
  sanLoc,
  gioMoNgay,
  coLichMoCua,
  cacMocPhut,
  buocPhut,
  datTruocToiDaNgay,
  mocSangDauTien,
  mocChieuDauTien,
  mocToiDauTien,
  loiTaiLich,
  dangTaiNgay,
  ngayMoCuaGanNhat,
  luoiRef,
  hangLich,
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
  readonly buocPhut: number;
  readonly datTruocToiDaNgay: number;
  readonly mocSangDauTien: number | null;
  readonly mocChieuDauTien: number | null;
  readonly mocToiDauTien: number | null;
  readonly loiTaiLich: string | null;
  readonly dangTaiNgay: boolean;
  readonly ngayMoCuaGanNhat: string | null;
  readonly luoiRef: RefObject<HTMLDivElement | null>;
  readonly hangLich: ReactNode;
  readonly onDoiNgay: (ngayMoi: string) => void;
  readonly onTaiDanhSachSan: () => void;
  readonly onCuonToiBuoi: (phut: number) => void;
}) {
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
                ? `${dinhDangPhut(gioMoNgay.gio_mo_phut)}–${dinhDangPhut(gioMoNgay.gio_dong_phut)} · Chọn thêm ô để kéo dài.`
                : "Trung tâm đóng cửa trong ngày này"
          }
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              {coLichMoCua && cacMocPhut.length > 0 ? (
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
              <span className="hidden font-ledger text-xs font-semibold text-[var(--ink-muted)] sm:inline">
                Bước {buocPhut} phút
              </span>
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
        ) : (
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
              aria-label={`Lịch sân ${dinhDangNgayVN(ngay)} (giờ Việt Nam)`}
              className="min-w-full border-separate border-spacing-0 text-xs [&_td]:border-b [&_th]:border-b"
            >
              <caption id="huong-dan-ban-phim" className="sr-only">
                Dùng các phím mũi tên để chuyển giữa các ô trống, nhấn Enter để chọn.
              </caption>
              <thead className="sticky top-0 z-20">
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 min-w-[84px] border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] sm:min-w-[144px]"
                  >
                    Sân
                  </th>
                  {cacMocPhut.map((phut) => (
                    <th
                      key={phut}
                      scope="col"
                      className="min-w-[max(54px,calc((100cqw-84px)/4))] min-[390px]:min-w-[calc((100cqw-84px)/5)] border-r border-[var(--border-hairline)] px-1.5 py-2.5 text-center font-ledger text-xs font-semibold text-[var(--ink-secondary)] sm:min-w-[54px]"
                    >
                      {dinhDangPhut(phut)}
                    </th>
                  ))}
                </tr>
              </thead>
              {hangLich}
            </table>
          </div>
        )}
      </Panel>
    </section>
  );
}

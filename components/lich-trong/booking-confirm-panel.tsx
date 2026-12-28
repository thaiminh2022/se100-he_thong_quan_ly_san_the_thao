"use client";

import Link from "next/link";
import type { FormEvent, RefObject } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { ThongBaoCoLink } from "@/components/ui/toast";
import { dinhDangThoiLuong } from "./helpers";
import { taoDuongDanLichTrong } from "@/lib/dat-san/booking-url";
import type { KhoangChonSlot } from "@/lib/dat-san/nhom-khung-gio";
import {
  type GoiYDatSan,
  type KhachHangOption,
  type LoaiMon,
  type LoaiNgay,
  NHAN_LOAI_NGAY,
  type SanItem,
  type ThamSoDatSan,
  dinhDangGioVN,
  dinhDangNgayVN,
  dinhDangPhut,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";

export interface ThongTinNguoiDungLuoi {
  readonly loai: "khach_hang" | "nhan_vien";
  readonly hoTen: string;
  readonly vaiTro?: string;
}

export interface KhoangChonHienThi {
  readonly khoang: KhoangChonSlot;
  readonly san: SanItem;
  readonly tienSan: number;
}

export type DuToanHienThi =
  | {
      readonly ok: true;
      readonly loaiNgay: LoaiNgay;
      readonly tienSan: number;
      readonly tienCocYeuCau: number;
      readonly huySom: { readonly phiHuy: number; readonly tienHoan: number };
      readonly huyMuon: { readonly phiHuy: number; readonly tienHoan: number };
      readonly daQuaMocHuyMienPhi: boolean;
    }
  | {
      readonly ok: false;
      readonly thongBao: string;
    };

export function BookingConfirmPanel({
  cheDo,
  thamSo,
  ngay,
  monLoc,
  cacSanCount,
  trungTamSanSangDat,
  ngayMoCuaGanNhat,
  nguoiDung,
  coTheDatOnline,
  coTheDatTaiQuay,
  sanDangChon,
  sanIdChon,
  tuPhutChon,
  denPhutChon,
  cacKhoangHienThi = [],
  onXoaKhoang,
  onXoaTatCa,
  duToan,
  thongBaoKhoiPhuc,
  loaiKhach,
  onChangeLoaiKhach,
  timKhach,
  onChangeTimKhach,
  khachHangId,
  onChangeKhachHangId,
  danhSachKhachLoc,
  khachVangLaiHoTen,
  onChangeKhachVangLaiHoTen,
  khachVangLaiSdt,
  onChangeKhachVangLaiSdt,
  ghiChu,
  onChangeGhiChu,
  dongYDieuKhoan,
  onChangeDongYDieuKhoan,
  loiDatSan,
  cacGoiY,
  isPending,
  bangXacNhanRef,
  onDoiNgay,
  onApDungGoiY,
  onSubmit,
}: {
  readonly cheDo: "online" | "tai_quay";
  readonly thamSo: ThamSoDatSan;
  readonly ngay: string;
  readonly monLoc: LoaiMon | "tat_ca";
  readonly cacSanCount: number;
  readonly trungTamSanSangDat: boolean;
  readonly ngayMoCuaGanNhat: string | null;
  readonly nguoiDung: ThongTinNguoiDungLuoi | null;
  readonly coTheDatOnline: boolean;
  readonly coTheDatTaiQuay: boolean;
  readonly sanDangChon: SanItem | null;
  readonly sanIdChon: string;
  readonly tuPhutChon: number | null;
  readonly denPhutChon: number | null;
  readonly cacKhoangHienThi?: readonly KhoangChonHienThi[];
  readonly onXoaKhoang?: (k: KhoangChonSlot) => void;
  readonly onXoaTatCa?: () => void;
  readonly duToan: DuToanHienThi | null;
  readonly thongBaoKhoiPhuc: string | null;
  readonly loaiKhach: "tai_khoan" | "vang_lai";
  readonly onChangeLoaiKhach: (v: "tai_khoan" | "vang_lai") => void;
  readonly timKhach: string;
  readonly onChangeTimKhach: (v: string) => void;
  readonly khachHangId: string;
  readonly onChangeKhachHangId: (v: string) => void;
  readonly danhSachKhachLoc: readonly KhachHangOption[];
  readonly khachVangLaiHoTen: string;
  readonly onChangeKhachVangLaiHoTen: (v: string) => void;
  readonly khachVangLaiSdt: string;
  readonly onChangeKhachVangLaiSdt: (v: string) => void;
  readonly ghiChu: string;
  readonly onChangeGhiChu: (v: string) => void;
  readonly dongYDieuKhoan: boolean;
  readonly onChangeDongYDieuKhoan: (v: boolean) => void;
  readonly loiDatSan: string | null;
  readonly cacGoiY: readonly GoiYDatSan[];
  readonly isPending: boolean;
  readonly bangXacNhanRef: RefObject<HTMLElement | null>;
  readonly onDoiNgay: (ngayMoi: string) => void;
  readonly onApDungGoiY: (g: GoiYDatSan) => void;
  readonly onSubmit: (e: FormEvent) => void;
}) {
  const redirectUrl = encodeURIComponent(
    taoDuongDanLichTrong({
      ngay,
      mon: monLoc,
      sanId: sanIdChon || null,
      tuPhut: tuPhutChon,
      denPhut: denPhutChon,
    }),
  );

  return (
    <aside
      aria-label="Báo giá và đặt sân"
      id="bang-xac-nhan-dat-san"
      ref={bangXacNhanRef}
      tabIndex={-1}
      className="min-w-0 scroll-mt-20 xl:col-span-4 xl:col-start-9 xl:row-start-2"
    >
      <Panel className="overflow-hidden">
        <PanelHeader
          tone="forest"
          title="Xác nhận khung giờ & báo giá"
          description={
            cheDo === "tai_quay"
              ? "Đặt hộ tại quầy · Kiểm tra xung đột dùng chung"
              : `Đặt sân trực tuyến · Giữ chỗ ${thamSo.thoiGianGiuChoPhut} phút`
          }
        />

        <form onSubmit={onSubmit} className="space-y-4 p-5">
          {thongBaoKhoiPhuc ? (
            <div
              role="status"
              className="rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-3.5 py-2.5 text-xs text-[var(--status-amber)]"
            >
              {thongBaoKhoiPhuc}
            </div>
          ) : null}

          {!trungTamSanSangDat ? (
            <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-xs leading-5 text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--ink-primary)]">
                {cacSanCount === 0
                  ? "Chưa thể đặt sân do chưa có danh sách sân."
                  : `Không nhận đặt sân vào ngày ${dinhDangNgayVN(ngay)}.`}
              </p>
              <p>
                {cacSanCount === 0
                  ? "Vui lòng tải lại danh sách sân ở khung bên trái hoặc liên hệ lễ tân để được hỗ trợ."
                  : "Vui lòng chọn ngày mở cửa khác trên thanh ngày để xem khung giờ trống và báo giá."}
              </p>
              {ngayMoCuaGanNhat ? (
                <button
                  type="button"
                  onClick={() => onDoiNgay(ngayMoCuaGanNhat)}
                  className={buttonClasses({ variant: "forest", size: "sm", className: "w-full" })}
                >
                  Chọn ngày mở cửa gần nhất ({dinhDangNgayVN(ngayMoCuaGanNhat)})
                </button>
              ) : null}
            </div>
          ) : (
            <>
              {cheDo === "tai_quay" && duToan?.ok ? (
                <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--status-cobalt-line)] bg-[var(--status-cobalt-tint)] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--status-cobalt)]">
                    Thông tin khách đặt tại quầy
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      aria-pressed={loaiKhach === "vang_lai"}
                      onClick={() => onChangeLoaiKhach("vang_lai")}
                      className={`min-h-11 cursor-pointer rounded-[var(--radius-control)] px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        loaiKhach === "vang_lai"
                          ? "bg-[var(--status-cobalt)] text-white"
                          : "border border-[var(--status-cobalt-line)] bg-[var(--bg-surface)] text-[var(--status-cobalt)]"
                      }`}
                    >
                      Khách vãng lai
                    </button>
                    <button
                      type="button"
                      aria-pressed={loaiKhach === "tai_khoan"}
                      onClick={() => onChangeLoaiKhach("tai_khoan")}
                      className={`min-h-11 cursor-pointer rounded-[var(--radius-control)] px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        loaiKhach === "tai_khoan"
                          ? "bg-[var(--status-cobalt)] text-white"
                          : "border border-[var(--status-cobalt-line)] bg-[var(--bg-surface)] text-[var(--status-cobalt)]"
                      }`}
                    >
                      Khách có tài khoản
                    </button>
                  </div>

                  {loaiKhach === "vang_lai" ? (
                    <div className="space-y-2.5">
                      <div>
                        <FieldLabel htmlFor="khach-vang-lai-ten" className="font-medium sm:text-xs">
                          Họ tên khách vãng lai{" "}
                          <span className="text-[var(--status-crimson)]">*</span>
                        </FieldLabel>
                        <Input
                          id="khach-vang-lai-ten"
                          required
                          type="text"
                          value={khachVangLaiHoTen}
                          onChange={(e) => onChangeKhachVangLaiHoTen(e.target.value)}
                          placeholder="Ví dụ: Nguyễn Văn Bình"
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <FieldLabel htmlFor="khach-vang-lai-sdt" className="font-medium sm:text-xs">
                          Số điện thoại (tùy chọn)
                        </FieldLabel>
                        <Input
                          id="khach-vang-lai-sdt"
                          type="tel"
                          value={khachVangLaiSdt}
                          onChange={(e) => onChangeKhachVangLaiSdt(e.target.value)}
                          placeholder="09xxxxxxxx"
                          className="mt-1"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Input
                        type="text"
                        value={timKhach}
                        onChange={(e) => onChangeTimKhach(e.target.value)}
                        placeholder="Tìm theo tên, mã KH, SĐT, email…"
                        aria-label="Tìm khách hàng có tài khoản"
                      />
                      <Select
                        aria-label="Chọn khách hàng có tài khoản"
                        value={khachHangId}
                        onChange={(e) => onChangeKhachHangId(e.target.value)}
                      >
                        {danhSachKhachLoc.length === 0 ? (
                          <option value="">Không tìm thấy khách hàng phù hợp</option>
                        ) : (
                          danhSachKhachLoc.map((kh) => (
                            <option key={kh.id} value={kh.id}>
                              {kh.ma_khach} – {kh.ho_ten}
                              {kh.so_dien_thoai ? ` (${kh.so_dien_thoai})` : ""}
                            </option>
                          ))
                        )}
                      </Select>
                    </div>
                  )}
                </div>
              ) : null}

              {sanDangChon && tuPhutChon !== null && denPhutChon !== null ? (
                duToan ? (
                  duToan.ok ? (
                    <div className="space-y-3 border-y border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-3.5 text-sm">
                      <div className="border-b border-[var(--border-hairline)] pb-2.5">
                        {cacKhoangHienThi.length > 1 ? (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-[var(--ink-primary)]">
                                {cacKhoangHienThi.length} khung giờ đã chọn · {dinhDangNgayVN(ngay)}
                              </p>
                              {onXoaTatCa ? (
                                <button
                                  type="button"
                                  onClick={onXoaTatCa}
                                  className="cursor-pointer text-xs font-semibold text-[var(--status-crimson)] hover:underline"
                                >
                                  Xóa tất cả
                                </button>
                              ) : null}
                            </div>
                            <ul className="space-y-1.5">
                              {cacKhoangHienThi.map((item) => (
                                <li
                                  key={`${item.khoang.sanId}-${item.khoang.tuPhut}-${item.khoang.denPhut}`}
                                  className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                                >
                                  <span className="min-w-0 truncate">
                                    <span className="font-ledger font-bold text-[var(--ink-primary)]">
                                      {item.san.ma_san}
                                    </span>{" "}
                                    ·{" "}
                                    <span className="font-ledger text-[var(--ink-secondary)]">
                                      {dinhDangPhut(item.khoang.tuPhut)}–
                                      {dinhDangPhut(item.khoang.denPhut)}
                                    </span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-2">
                                    <span className="font-ledger font-semibold text-[var(--ink-primary)]">
                                      {dinhDangTienVnd(item.tienSan)}
                                    </span>
                                    {onXoaKhoang ? (
                                      <button
                                        type="button"
                                        onClick={() => onXoaKhoang(item.khoang)}
                                        aria-label={`Bỏ chọn ${item.san.ma_san} ${dinhDangPhut(item.khoang.tuPhut)}-${dinhDangPhut(item.khoang.denPhut)}`}
                                        className="cursor-pointer rounded px-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--status-crimson)]"
                                      >
                                        ×
                                      </button>
                                    ) : null}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <p className="font-ledger text-xs text-[var(--ink-muted)]">
                              Áp dụng giá {NHAN_LOAI_NGAY[duToan.loaiNgay]}
                            </p>
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold text-[var(--ink-primary)]">
                              <span className="font-ledger">{sanDangChon.ma_san}</span> ·{" "}
                              {sanDangChon.ten_san}
                            </p>
                            <p className="mt-0.5 font-ledger text-xs text-[var(--ink-muted)]">
                              {dinhDangNgayVN(ngay)} · {dinhDangPhut(tuPhutChon)} –{" "}
                              {dinhDangPhut(denPhutChon)} ({NHAN_LOAI_NGAY[duToan.loaiNgay]})
                            </p>
                          </>
                        )}
                      </div>

                      <dl className="space-y-1.5 text-sm">
                        <div className="flex items-center justify-between">
                          <dt className="text-[var(--ink-secondary)]">Tổng thời gian</dt>
                          <dd className="font-ledger font-semibold text-[var(--ink-primary)]">
                            {dinhDangThoiLuong(
                              cacKhoangHienThi.length > 0
                                ? cacKhoangHienThi.reduce(
                                    (sum, item) => sum + (item.khoang.denPhut - item.khoang.tuPhut),
                                    0,
                                  )
                                : denPhutChon - tuPhutChon,
                            )}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="text-[var(--ink-secondary)]">Tiền sân dự kiến</dt>
                          <dd className="font-ledger font-bold text-[var(--ink-primary)]">
                            {dinhDangTienVnd(duToan.tienSan)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="text-[var(--ink-secondary)]">
                            Cọc tối thiểu ({thamSo.tyLeCocToiThieu}%)
                          </dt>
                          <dd className="font-ledger font-bold text-[var(--emerald-ink)]">
                            {dinhDangTienVnd(duToan.tienCocYeuCau)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                          <dt>Thời gian giữ chỗ chờ cọc</dt>
                          <dd className="font-ledger font-semibold">
                            {thamSo.thoiGianGiuChoPhut} phút
                          </dd>
                        </div>
                      </dl>

                      <div className="border-t border-[var(--border-hairline)] pt-2.5 text-xs leading-5 text-[var(--ink-secondary)]">
                        <p className="font-semibold text-[var(--ink-primary)]">
                          Chính sách hủy &amp; hoàn cọc:
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                          <li>
                            Hủy trước ≥ {thamSo.gioHuyMienPhi} giờ: hoàn{" "}
                            <strong className="font-ledger">
                              {dinhDangTienVnd(duToan.huySom.tienHoan)}
                            </strong>{" "}
                            (phí hủy {dinhDangTienVnd(duToan.huySom.phiHuy)}).
                          </li>
                          <li>
                            Hủy muộn (&lt; {thamSo.gioHuyMienPhi} giờ) hoặc vắng mặt: mất cọc{" "}
                            <strong className="font-ledger">
                              {dinhDangTienVnd(duToan.huyMuon.phiHuy)}
                            </strong>{" "}
                            (hoàn {dinhDangTienVnd(duToan.huyMuon.tienHoan)}).
                          </li>
                        </ul>
                        {duToan.daQuaMocHuyMienPhi ? (
                          <p className="mt-1.5 font-medium text-[var(--status-amber)]">
                            Còn dưới {thamSo.gioHuyMienPhi} giờ đến giờ chơi. Hủy sau khi xác nhận
                            sẽ mất cọc.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-3 text-xs text-[var(--status-amber)]">
                      {duToan.thongBao}
                    </div>
                  )
                ) : null
              ) : (
                <div className="py-2 text-xs leading-5 text-[var(--ink-secondary)]">
                  Chọn một ô <strong>Trống</strong> để xem giá, tiền cọc {thamSo.tyLeCocToiThieu}%
                  và chính sách hủy.
                </div>
              )}

              {(coTheDatOnline || coTheDatTaiQuay) && duToan?.ok && (
                <>
                  <div>
                    <FieldLabel htmlFor="ghi-chu-dat-san" className="sm:text-xs">
                      Ghi chú (tùy chọn)
                    </FieldLabel>
                    <Input
                      id="ghi-chu-dat-san"
                      type="text"
                      value={ghiChu}
                      onChange={(e) => onChangeGhiChu(e.target.value)}
                      placeholder="Ví dụ: Cần mượn thêm lưới / ghi chú khách"
                      className="mt-1"
                    />
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 border-y border-[var(--border-hairline)] py-3 text-xs leading-5 text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={dongYDieuKhoan}
                      onChange={(e) => onChangeDongYDieuKhoan(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded-[2px] border-[var(--border-control)] accent-[var(--forest-primary)]"
                    />
                    <span>
                      {cheDo === "tai_quay"
                        ? `Khách hàng đã được thông báo giá sân, mức cọc ${thamSo.tyLeCocToiThieu}%, chính sách hủy và đồng ý với `
                        : `Tôi xác nhận đã xem giá sân, mức cọc ${thamSo.tyLeCocToiThieu}%, chính sách hủy và đồng ý với `}
                      <Link
                        href="/dieu-khoan"
                        target="_blank"
                        className="font-semibold text-[var(--forest-primary)] underline hover:text-[var(--emerald-accent)]"
                      >
                        Điều khoản sử dụng
                      </Link>
                      .
                    </span>
                  </label>
                </>
              )}

              {loiDatSan ? (
                <div
                  role="alert"
                  className="space-y-2.5 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-3.5 text-xs text-[var(--status-crimson)]"
                >
                  <p className="font-semibold">
                    <ThongBaoCoLink text={loiDatSan} />
                  </p>
                  {cacGoiY.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="font-semibold">Gợi ý sân hoặc khung giờ trống thay thế:</p>
                      <div className="flex flex-col gap-1.5">
                        {cacGoiY.map((g, idx) => (
                          <button
                            key={`${g.sanId}-${g.batDau}-${idx}`}
                            type="button"
                            onClick={() => onApDungGoiY(g)}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--bg-surface)] px-2.5 py-2 text-left font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--emerald-accent)] hover:bg-[var(--emerald-tint)]"
                          >
                            <span>
                              <span className="font-ledger font-bold text-[var(--emerald-ink)]">
                                {g.maSan}
                              </span>{" "}
                              · {dinhDangGioVN(g.batDau)} – {dinhDangGioVN(g.ketThuc)}
                            </span>
                            <span className="shrink-0 rounded-[var(--radius-slot)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs text-[var(--ink-muted)]">
                              {g.loai === "san_khac" ? "Sân khác" : "Giờ khác"}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {cheDo === "online" && !nguoiDung ? (
                <div className="space-y-3.5 border-t border-[var(--border-hairline)] pt-3.5">
                  {duToan?.ok ? (
                    <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)]/45 p-3.5">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-[var(--emerald-ink)]">
                          Đặt nhanh
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                          Khách vãng lai thanh toán trước <strong>100%</strong> (
                          <span className="font-ledger font-semibold text-[var(--ink-primary)]">
                            {dinhDangTienVnd(duToan.tienSan)}
                          </span>
                          ) qua cổng thanh toán thử nghiệm.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <div>
                          <FieldLabel htmlFor="guest-online-ten" className="font-medium sm:text-xs">
                            Họ và tên <span className="text-[var(--status-crimson)]">*</span>
                          </FieldLabel>
                          <Input
                            id="guest-online-ten"
                            required
                            type="text"
                            value={khachVangLaiHoTen}
                            onChange={(e) => onChangeKhachVangLaiHoTen(e.target.value)}
                            placeholder="Ví dụ: Nguyễn Văn Bình"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <FieldLabel htmlFor="guest-online-sdt" className="font-medium sm:text-xs">
                            Số điện thoại <span className="text-[var(--status-crimson)]">*</span>
                          </FieldLabel>
                          <Input
                            id="guest-online-sdt"
                            required
                            type="tel"
                            value={khachVangLaiSdt}
                            onChange={(e) => onChangeKhachVangLaiSdt(e.target.value)}
                            placeholder="09xxxxxxxx"
                            className="mt-1"
                          />
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-[var(--ink-secondary)]">
                        <input
                          type="checkbox"
                          checked={dongYDieuKhoan}
                          onChange={(e) => onChangeDongYDieuKhoan(e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded-[2px] border-[var(--border-control)] accent-[var(--forest-primary)]"
                        />
                        <span>
                          Tôi xác nhận đã xem giá sân, yêu cầu thanh toán 100%, chính sách hủy và
                          đồng ý với{" "}
                          <Link
                            href="/dieu-khoan"
                            target="_blank"
                            className="font-semibold text-[var(--forest-primary)] underline hover:text-[var(--emerald-accent)]"
                          >
                            Điều khoản sử dụng
                          </Link>
                          .
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={isPending}
                        className={buttonClasses({
                          variant: "accent",
                          size: "md",
                          className: "w-full",
                        })}
                      >
                        {isPending ? "Đang tạo lượt đặt…" : "Đặt sân & Thanh toán 100%"}
                      </button>
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <p className="text-xs leading-5 text-[var(--ink-secondary)]">
                      Đã có tài khoản? Đăng nhập để sử dụng các ưu đãi hội viên.
                    </p>
                    <div className="flex flex-col gap-2">
                      <Link
                        href={`/dang-nhap?redirectTo=${redirectUrl}`}
                        className={buttonClasses({
                          variant: "forest",
                          size: "md",
                          className: "w-full",
                        })}
                      >
                        Đăng nhập
                      </Link>
                      <Link
                        href={`/dang-ky?redirectTo=${redirectUrl}`}
                        className={buttonClasses({
                          variant: "secondary",
                          size: "md",
                          className: "w-full",
                        })}
                      >
                        Đăng ký
                      </Link>
                    </div>
                  </div>
                </div>
              ) : cheDo === "online" && nguoiDung?.loai === "nhan_vien" ? (
                <div className="space-y-2.5 rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-3.5 text-xs text-[var(--status-amber)]">
                  {nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam" ? (
                    <>
                      <p>
                        Bạn đang đăng nhập bằng tài khoản nhân viên ({nguoiDung.hoTen}). Để đặt hộ
                        cho khách hàng, vui lòng chuyển sang trang Đặt sân tại quầy.
                      </p>
                      <Link
                        href="/le-tan/dat-ho"
                        className="inline-flex items-center rounded-[var(--radius-control)] bg-[var(--status-cobalt)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--forest-primary)]"
                      >
                        Mở trang Đặt sân tại quầy →
                      </Link>
                    </>
                  ) : (
                    <p>
                      Bạn đang đăng nhập bằng tài khoản nhân viên ({nguoiDung.hoTen}). Tài khoản này
                      chỉ xem lịch sân; nếu cần đặt sân cá nhân, vui lòng đăng nhập bằng tài khoản
                      khách hàng.
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={
                    isPending ||
                    (!coTheDatOnline && !coTheDatTaiQuay) ||
                    !duToan?.ok ||
                    !sanDangChon ||
                    tuPhutChon === null ||
                    denPhutChon === null
                  }
                  className={buttonClasses({
                    variant: "accent",
                    size: "lg",
                    className: "w-full",
                  })}
                >
                  {isPending
                    ? "Đang giữ chỗ và kiểm tra xung đột…"
                    : cheDo === "tai_quay"
                      ? "Tạo lượt đặt tại quầy"
                      : `Xác nhận đặt sân (giữ chỗ ${thamSo.thoiGianGiuChoPhut} phút)`}
                </button>
              )}
            </>
          )}
        </form>
      </Panel>
    </aside>
  );
}

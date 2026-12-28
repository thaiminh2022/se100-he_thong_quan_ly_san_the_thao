"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListSearchBar, khopTuKhoa } from "@/components/ui/list-search-bar";
import { Panel } from "@/components/ui/panel";
import { ThongBaoCoLink } from "@/components/ui/toast";
import type { KetQuaPhuPhiQuaGio } from "@/domain/phu-phi-qua-gio";
import {
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  dinhDangNgayGioVN,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import { checkInLuotDatAction, checkOutLuotDatAction } from "@/lib/le-tan/actions";
import { nhanTrangThaiLuotDat, nhanTrangThaiThanhToan } from "@/lib/ui/status-labels";

export interface LuotDatTrongNgayItem {
  readonly id: string;
  readonly ma_dat: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly created_at: string;
  readonly trang_thai: TrangThaiLuotDat;
  readonly trang_thai_thanh_toan: TrangThaiThanhToan;
  readonly tong_du_kien: number;
  readonly tien_coc_yeu_cau: number;
  readonly san: {
    readonly ma_san: string;
    readonly ten_san: string;
  } | null;
  readonly khach_hang: {
    readonly ma_khach: string;
    readonly ho_ten: string;
    readonly so_dien_thoai: string | null;
  } | null;
}

interface DailyBookingsPanelProps {
  readonly ngay: string;
  readonly danhSach: readonly LuotDatTrongNgayItem[];
  readonly canhBaoQuaGio?: Readonly<Record<string, KetQuaPhuPhiQuaGio>>;
}

function dinhDangGioVN(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function DailyBookingsPanel({
  ngay,
  danhSach,
  canhBaoQuaGio = {},
}: DailyBookingsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [tuKhoa, setTuKhoa] = useState("");
  const [locTrangThai, setLocTrangThai] = useState("tat_ca");
  const [itemChoCheckOut, setItemChoCheckOut] = useState<LuotDatTrongNgayItem | null>(null);

  const danhSachLoc = danhSach.filter((item) => {
    if (locTrangThai !== "tat_ca" && item.trang_thai !== locTrangThai) return false;
    return khopTuKhoa(
      tuKhoa,
      item.ma_dat,
      item.san?.ma_san,
      item.san?.ten_san,
      item.khach_hang?.ho_ten,
      item.khach_hang?.so_dien_thoai,
      item.khach_hang?.ma_khach,
    );
  });

  function handleCheckIn(item: LuotDatTrongNgayItem) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await checkInLuotDatAction(item.id, item.ma_dat);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã check-in lượt ${item.ma_dat}.`);
      router.refresh();
    });
  }

  function handleCheckOut(item: LuotDatTrongNgayItem) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await checkOutLuotDatAction(item.id, item.ma_dat);
      setItemChoCheckOut(null);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      router.push(`/le-tan/hoa-don/${encodeURIComponent(item.ma_dat)}`);
    });
  }

  return (
    <div className="space-y-4">
      <Panel className="flex flex-wrap items-center justify-between gap-3 p-4">
        <form method="get" className="flex flex-wrap items-center gap-2">
          <label htmlFor="ngay" className="text-sm font-medium text-[var(--ink-secondary)]">
            Ngày vận hành:
          </label>
          <input
            id="ngay"
            name="ngay"
            type="date"
            defaultValue={ngay}
            className="font-ledger rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
          />
          <button type="submit" className={buttonClasses({ variant: "forest", size: "sm" })}>
            Xem lịch
          </button>
        </form>

        <div className="text-sm text-[var(--ink-secondary)]">
          Tổng số lượt trong ngày:{" "}
          <strong className="font-ledger text-[var(--ink-primary)]">{danhSach.length}</strong>
        </div>
      </Panel>

      {loi ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
        >
          <ThongBaoCoLink text={loi} />
        </div>
      ) : null}

      {thongBao ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)]">
          {thongBao}
        </div>
      ) : null}

      <Panel className="overflow-hidden">
        <ListSearchBar
          tuKhoa={tuKhoa}
          onChangeTuKhoa={setTuKhoa}
          placeholder="Tìm theo mã đặt, tên/SĐT khách, mã sân…"
          ariaLabel="Tìm lượt đặt trong ngày"
          boLoc={locTrangThai}
          onChangeBoLoc={setLocTrangThai}
          cacTuyChonLoc={[
            { value: "tat_ca", label: "Tất cả trạng thái" },
            { value: "cho_coc", label: "Chờ cọc" },
            { value: "da_xac_nhan", label: "Đã xác nhận" },
            { value: "dang_su_dung", label: "Đang sử dụng" },
            { value: "hoan_thanh", label: "Hoàn thành" },
            { value: "da_huy", label: "Đã hủy" },
            { value: "het_han", label: "Hết hạn" },
            { value: "vang_mat", label: "Vắng mặt" },
          ]}
          soKetQua={danhSachLoc.length}
          tongSo={danhSach.length}
        />
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Khung giờ
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Mã đặt &amp; Sân
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Khách hàng
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thời gian đặt
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái lượt
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thanh toán
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Tổng dự kiến
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {danhSachLoc.map((item) => {
                const ttLuot = nhanTrangThaiLuotDat(item.trang_thai);
                const ttThanhToan = nhanTrangThaiThanhToan(item.trang_thai_thanh_toan);
                const cbQuaGio = canhBaoQuaGio[item.id];
                return (
                  <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                    <td className="px-4 py-2.5">
                      <p className="font-ledger text-xs font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                        {dinhDangGioVN(item.bat_dau)} – {dinhDangGioVN(item.ket_thuc)}
                      </p>
                      {cbQuaGio?.thongDiep ? (
                        <p className="mt-1 max-w-52 rounded-[var(--radius-slot)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]">
                          {cbQuaGio.thongDiep}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/dat-san/${encodeURIComponent(item.ma_dat)}`}
                        className="font-ledger text-xs font-semibold text-[var(--emerald-ink)] hover:underline"
                      >
                        {item.ma_dat}
                      </Link>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {item.san ? `${item.san.ma_san} – ${item.san.ten_san}` : "—"}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[var(--ink-primary)]">
                        {item.khach_hang?.ho_ten ?? "—"}
                      </p>
                      <p className="font-ledger text-xs text-[var(--ink-muted)]">
                        {item.khach_hang?.so_dien_thoai ?? item.khach_hang?.ma_khach ?? ""}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {dinhDangNgayGioVN(item.created_at)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone={ttLuot.tone} dot>
                        {ttLuot.label}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone={ttThanhToan.tone} shape="tag">
                        {ttThanhToan.label}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                      {dinhDangTienVnd(item.tong_du_kien)}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {item.trang_thai === "da_xac_nhan" ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleCheckIn(item)}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Check-in
                          </button>
                        ) : null}
                        {item.trang_thai === "dang_su_dung" ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setItemChoCheckOut(item)}
                            className={buttonClasses({ variant: "forest", size: "sm" })}
                          >
                            Check-out &amp; Chốt
                          </button>
                        ) : null}
                        <Link
                          href={`/le-tan/hoa-don/${encodeURIComponent(item.ma_dat)}`}
                          className={buttonClasses({ variant: "secondary", size: "sm" })}
                        >
                          Hóa đơn
                        </Link>
                        <Link
                          href={`/dat-san/${encodeURIComponent(item.ma_dat)}`}
                          className={buttonClasses({ variant: "secondary", size: "sm" })}
                        >
                          Chi tiết
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                    Không có lượt đặt nào trong ngày {ngay}.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      <ConfirmDialog
        open={Boolean(itemChoCheckOut)}
        title="Xác nhận Check-out & Chốt hóa đơn"
        description={`Bạn chắc chắn muốn check-out lượt ${itemChoCheckOut?.ma_dat ?? ""} (${itemChoCheckOut?.san?.ma_san ?? "Sân"}) và chuyển sang màn hình chốt hóa đơn?`}
        confirmLabel="Xác nhận Check-out"
        cancelLabel="Quay lại"
        tone="primary"
        isPending={isPending}
        onConfirm={() => {
          if (itemChoCheckOut) handleCheckOut(itemChoCheckOut);
        }}
        onCancel={() => setItemChoCheckOut(null)}
      />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  NHAN_TRANG_THAI_LUOT_DAT,
  NHAN_TRANG_THAI_THANH_TOAN,
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import { checkInLuotDatAction, checkOutLuotDatAction } from "@/lib/le-tan/actions";

export interface LuotDatTrongNgayItem {
  readonly id: string;
  readonly ma_dat: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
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
}

function dinhDangGioVN(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function DailyBookingsPanel({ ngay, danhSach }: DailyBookingsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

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
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      router.push(`/le-tan/hoa-don/${encodeURIComponent(item.ma_dat)}`);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <form method="get" className="flex flex-wrap items-center gap-2">
          <label htmlFor="ngay" className="text-sm font-medium text-slate-700">
            Ngày vận hành:
          </label>
          <input
            id="ngay"
            name="ngay"
            type="date"
            defaultValue={ngay}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            Xem lịch
          </button>
        </form>

        <div className="text-sm text-slate-600">
          Tổng số lượt trong ngày: <strong className="text-slate-900">{danhSach.length}</strong>
        </div>
      </div>

      {loi ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {loi}
        </div>
      ) : null}

      {thongBao ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {thongBao}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Khung giờ</th>
                <th className="px-4 py-3">Mã đặt &amp; Sân</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Trạng thái lượt</th>
                <th className="px-4 py-3">Thanh toán</th>
                <th className="px-4 py-3 text-right">Tổng dự kiến</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {danhSach.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {dinhDangGioVN(item.bat_dau)} – {dinhDangGioVN(item.ket_thuc)}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dat-san/${encodeURIComponent(item.ma_dat)}`}
                      className="font-mono text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      {item.ma_dat}
                    </Link>
                    <p className="text-xs text-slate-600">
                      {item.san ? `${item.san.ma_san} – ${item.san.ten_san}` : "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{item.khach_hang?.ho_ten ?? "—"}</p>
                    <p className="text-xs text-slate-500">
                      {item.khach_hang?.so_dien_thoai ?? item.khach_hang?.ma_khach ?? ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800">
                    {NHAN_TRANG_THAI_LUOT_DAT[item.trang_thai]}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {NHAN_TRANG_THAI_THANH_TOAN[item.trang_thai_thanh_toan]}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                    {dinhDangTienVnd(item.tong_du_kien)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {item.trang_thai === "da_xac_nhan" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleCheckIn(item)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                          Check-in
                        </button>
                      ) : null}
                      {item.trang_thai === "dang_su_dung" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleCheckOut(item)}
                          className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                        >
                          Check-out &amp; Chốt
                        </button>
                      ) : null}
                      <Link
                        href={`/le-tan/hoa-don/${encodeURIComponent(item.ma_dat)}`}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Hóa đơn
                      </Link>
                      <Link
                        href={`/dat-san/${encodeURIComponent(item.ma_dat)}`}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Chi tiết
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Không có lượt đặt nào trong ngày {ngay}.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

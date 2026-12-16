"use client";

import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import {
  nhanLoaiGiaoDich,
  nhanPhuongThucThanhToan,
  nhanTrangThaiGiaoDich,
} from "@/lib/ui/status-labels";

export interface GiaoDichSoCaiItem {
  readonly id: string;
  readonly ma_giao_dich: string;
  readonly loai: string;
  readonly so_tien: number;
  readonly phuong_thuc: string;
  readonly trang_thai: string;
  readonly created_at: string;
}

export function SoCaiPanel({ giaoDich }: { readonly giaoDich: readonly GiaoDichSoCaiItem[] }) {
  const [tuKhoa, setTuKhoa] = useState("");
  const [loaiLoc, setLoaiLoc] = useState("tat_ca");
  const [trangThaiLoc, setTrangThaiLoc] = useState("tat_ca");

  const danhSachLoc = useMemo(() => {
    const q = tuKhoa.trim().toLowerCase();
    return giaoDich.filter((gd) => {
      if (loaiLoc !== "tat_ca" && gd.loai !== loaiLoc) return false;
      if (trangThaiLoc !== "tat_ca" && gd.trang_thai !== trangThaiLoc) return false;
      if (q && !gd.ma_giao_dich.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [giaoDich, loaiLoc, trangThaiLoc, tuKhoa]);

  const tongRongLoc = useMemo(
    () =>
      danhSachLoc.reduce(
        (tong, gd) =>
          gd.trang_thai === "thanh_cong"
            ? tong + (gd.loai === "hoan" ? -gd.so_tien : gd.so_tien)
            : tong,
        0,
      ),
    [danhSachLoc],
  );

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Sổ cái giao dịch thanh toán"
        description="Nhật ký giao dịch bất biến (chỉ thêm mới, mọi sai sót được điều chỉnh bằng giao dịch bù trừ)."
        action={
          <StatusBadge tone="neutral" shape="tag">
            20 giao dịch gần nhất · Toàn thời gian
          </StatusBadge>
        }
      />

      <div className="flex flex-wrap items-end gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 sm:px-5">
        <div>
          <label
            htmlFor="loc-ma-giao-dich"
            className="block text-[11px] font-semibold text-[var(--ink-secondary)]"
          >
            Tìm mã giao dịch
          </label>
          <input
            id="loc-ma-giao-dich"
            type="search"
            value={tuKhoa}
            onChange={(e) => setTuKhoa(e.target.value)}
            placeholder="Ví dụ: GD-..."
            className="mt-1 block rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--emerald-accent)] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="loc-loai-gd"
            className="block text-[11px] font-semibold text-[var(--ink-secondary)]"
          >
            Loại giao dịch
          </label>
          <select
            id="loc-loai-gd"
            value={loaiLoc}
            onChange={(e) => setLoaiLoc(e.target.value)}
            className="mt-1 block rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--emerald-accent)] focus:outline-none"
          >
            <option value="tat_ca">Tất cả loại</option>
            <option value="thu">Thu</option>
            <option value="hoan">Hoàn</option>
            <option value="dieu_chinh">Điều chỉnh</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="loc-trang-thai-gd"
            className="block text-[11px] font-semibold text-[var(--ink-secondary)]"
          >
            Trạng thái
          </label>
          <select
            id="loc-trang-thai-gd"
            value={trangThaiLoc}
            onChange={(e) => setTrangThaiLoc(e.target.value)}
            className="mt-1 block rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--emerald-accent)] focus:outline-none"
          >
            <option value="tat_ca">Tất cả trạng thái</option>
            <option value="thanh_cong">Thành công</option>
            <option value="cho_xu_ly">Chờ xử lý</option>
            <option value="that_bai">Thất bại</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
          <thead className="bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <tr>
              <th scope="col" className="px-4 py-3">
                Mã giao dịch
              </th>
              <th scope="col" className="px-4 py-3">
                Loại
              </th>
              <th scope="col" className="px-4 py-3">
                Phương thức
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Số tiền (VNĐ)
              </th>
              <th scope="col" className="px-4 py-3">
                Trạng thái
              </th>
              <th scope="col" className="px-4 py-3">
                Thời điểm (GMT+7)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {danhSachLoc.map((gd) => {
              const loaiInfo = nhanLoaiGiaoDich(gd.loai);
              const ttInfo = nhanTrangThaiGiaoDich(gd.trang_thai);
              return (
                <tr key={gd.id} className="hover:bg-[var(--bg-canvas)]/70">
                  <td className="px-4 py-3 font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                    {gd.ma_giao_dich}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={loaiInfo.tone} shape="tag">
                      {loaiInfo.label}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-[var(--ink-secondary)]">
                    {nhanPhuongThucThanhToan(gd.phuong_thuc)}
                  </td>
                  <td className="px-4 py-3 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                    {dinhDangTienVnd(gd.so_tien)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={ttInfo.tone}>{ttInfo.label}</StatusBadge>
                  </td>
                  <td className="px-4 py-3 font-ledger text-xs text-[var(--ink-muted)] whitespace-nowrap">
                    {dinhDangNgayGioVN(gd.created_at)}
                  </td>
                </tr>
              );
            })}
            {danhSachLoc.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                  Không có giao dịch nào phù hợp với bộ lọc hiện tại.
                </td>
              </tr>
            ) : null}
          </tbody>
          {danhSachLoc.length > 0 ? (
            <tfoot className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold">
              <tr>
                <td colSpan={3} className="px-4 py-2.5 text-[var(--ink-secondary)]">
                  Tổng ròng giao dịch thành công đang hiển thị ({danhSachLoc.length} dòng)
                </td>
                <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                  {dinhDangTienVnd(tongRongLoc)}
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </Panel>
  );
}

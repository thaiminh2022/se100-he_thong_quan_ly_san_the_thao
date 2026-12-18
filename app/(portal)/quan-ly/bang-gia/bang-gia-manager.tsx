"use client";

import { useActionState, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import {
  LOAI_MON_THE_THAO,
  LOAI_NGAY,
  NHAN_LOAI_NGAY,
  NHAN_MON,
  formatNgayVietNam,
  formatPhutSangGio,
  formatTienVnd,
  type DongBangGia,
} from "@/lib/quan-ly/validation";
import type { KetQuaHanhDongQuanLy } from "../san/actions";
import { capNhatBangGiaAction, taoBangGiaAction, xoaBangGiaAction } from "./actions";

const TRANG_THAI_BAN_DAU: KetQuaHanhDongQuanLy = {};

const MOC_GIO_BAT_DAU: readonly string[] = Array.from({ length: 48 }, (_, i) =>
  formatPhutSangGio(i * 30),
);
const MOC_GIO_KET_THUC: readonly string[] = Array.from({ length: 48 }, (_, i) =>
  formatPhutSangGio((i + 1) * 30),
);

function DongQuyTacGia({ dong }: { dong: DongBangGia }) {
  const [dangSua, setDangSua] = useState(false);
  const [editState, editAction, editPending] = useActionState(
    capNhatBangGiaAction,
    TRANG_THAI_BAN_DAU,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    xoaBangGiaAction,
    TRANG_THAI_BAN_DAU,
  );

  const thongBao = editState.error || deleteState.error || editState.success || deleteState.success;
  const coLoi = Boolean(editState.error || deleteState.error);

  return (
    <>
      <tr className="border-t border-[var(--border-hairline)] align-top hover:bg-[var(--bg-subtle)]/40 transition-colors">
        <td className="px-4 py-2.5 font-ledger text-xs font-semibold text-[var(--ink-primary)] whitespace-nowrap">
          {dong.maBangGia}
          {thongBao ? (
            <p
              className={`mt-1 font-sans text-xs ${
                coLoi ? "text-[var(--status-crimson)]" : "text-[var(--emerald-ink)]"
              }`}
            >
              {thongBao}
            </p>
          ) : null}
        </td>
        <td className="px-4 py-2.5 text-sm text-[var(--ink-primary)] whitespace-nowrap">
          {NHAN_MON[dong.loaiMon]}
        </td>
        <td className="px-4 py-2.5 text-sm text-[var(--ink-secondary)] whitespace-nowrap">
          {NHAN_LOAI_NGAY[dong.loaiNgay]}
        </td>
        <td className="px-4 py-2.5 font-ledger text-sm text-[var(--ink-primary)] whitespace-nowrap">
          {formatPhutSangGio(dong.tuPhut)} – {formatPhutSangGio(dong.denPhut)}
        </td>
        <td className="px-4 py-2.5 text-right font-ledger text-sm font-semibold text-[var(--emerald-ink)] whitespace-nowrap">
          {formatTienVnd(dong.donGiaGio)}/giờ
        </td>
        <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)] whitespace-nowrap">
          Từ {formatNgayVietNam(dong.hieuLucTu)}
          {dong.hetHanTu ? ` đến trước ${formatNgayVietNam(dong.hetHanTu)}` : " (chưa hết hạn)"}
        </td>
        <td className="px-4 py-2.5 text-sm whitespace-nowrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDangSua((prev) => !prev)}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              {dangSua ? "Đóng" : "Sửa"}
            </button>
            <form action={deleteAction}>
              <input type="hidden" name="bang_gia_id" value={dong.id} />
              <button
                type="submit"
                disabled={deletePending}
                className={buttonClasses({
                  variant: "secondary",
                  size: "sm",
                  className:
                    "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
                })}
              >
                {deletePending ? "Đang xóa..." : "Xóa"}
              </button>
            </form>
          </div>
        </td>
      </tr>

      {dangSua ? (
        <tr className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
          <td colSpan={7} className="px-4 py-4">
            <form action={editAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input type="hidden" name="bang_gia_id" value={dong.id} />

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Mã bảng giá
                </label>
                <input
                  name="ma_bang_gia"
                  type="text"
                  required
                  defaultValue={dong.maBangGia}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Loại môn
                </label>
                <select
                  name="loai_mon"
                  defaultValue={dong.loaiMon}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
                >
                  {LOAI_MON_THE_THAO.map((mon) => (
                    <option key={mon} value={mon}>
                      {NHAN_MON[mon]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Loại ngày
                </label>
                <select
                  name="loai_ngay"
                  defaultValue={dong.loaiNgay}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
                >
                  {LOAI_NGAY.map((ngay) => (
                    <option key={ngay} value={ngay}>
                      {NHAN_LOAI_NGAY[ngay]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Đơn giá (VNĐ/giờ)
                </label>
                <input
                  name="don_gia_gio"
                  type="number"
                  min={0}
                  step={1000}
                  required
                  defaultValue={dong.donGiaGio}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Từ giờ
                </label>
                <select
                  name="tu_gio"
                  defaultValue={formatPhutSangGio(dong.tuPhut)}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                >
                  {MOC_GIO_BAT_DAU.map((gio) => (
                    <option key={gio} value={gio}>
                      {gio}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Đến giờ
                </label>
                <select
                  name="den_gio"
                  defaultValue={formatPhutSangGio(dong.denPhut)}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                >
                  {MOC_GIO_KET_THUC.map((gio) => (
                    <option key={gio} value={gio}>
                      {gio}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Hiệu lực từ
                </label>
                <input
                  name="hieu_luc_tu"
                  type="date"
                  required
                  defaultValue={dong.hieuLucTu}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Hết hạn từ (tùy chọn)
                </label>
                <input
                  name="het_han_tu"
                  type="date"
                  defaultValue={dong.hetHanTu ?? ""}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button
                  type="submit"
                  disabled={editPending}
                  className={buttonClasses({ variant: "forest", size: "sm" })}
                >
                  {editPending ? "Đang lưu..." : "Lưu quy tắc giá"}
                </button>
              </div>
            </form>
          </td>
        </tr>
      ) : null}
    </>
  );
}

export function BangGiaManager({ danhSach }: { danhSach: readonly DongBangGia[] }) {
  const [createState, createAction, createPending] = useActionState(
    taoBangGiaAction,
    TRANG_THAI_BAN_DAU,
  );
  const [monLoc, setMonLoc] = useState<string>("tat_ca");

  const danhSachLoc =
    monLoc === "tat_ca" ? danhSach : danhSach.filter((item) => item.loaiMon === monLoc);

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelHeader title="Thêm quy tắc bảng giá mới" />
        <div className="p-5">
          <p className="text-sm text-[var(--ink-secondary)]">
            Hệ thống kiểm tra chống chồng khung giờ cùng môn, loại ngày và ngày hiệu lực qua lớp
            miền <code className="font-ledger text-xs">BangGia</code> và ràng buộc{" "}
            <code className="font-ledger text-xs">23P01</code>. Các lượt đặt đã xác nhận giữ nguyên
            bản chụp giá cũ (T14).
          </p>

          {createState.error ? (
            <div
              role="alert"
              className="mt-4 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-3.5 py-2.5 text-sm text-[var(--status-crimson)]"
            >
              {createState.error}
            </div>
          ) : null}

          {createState.success ? (
            <div
              role="status"
              className="mt-4 rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-3.5 py-2.5 text-sm text-[var(--emerald-ink)]"
            >
              {createState.success}
            </div>
          ) : null}

          <form action={createAction} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="ma_bang_gia"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Mã bảng giá
              </label>
              <input
                id="ma_bang_gia"
                name="ma_bang_gia"
                type="text"
                required
                placeholder="BG-CL-THUONG-DEM"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="bg_loai_mon"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Loại môn
              </label>
              <select
                id="bg_loai_mon"
                name="loai_mon"
                defaultValue="cau_long"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {LOAI_MON_THE_THAO.map((mon) => (
                  <option key={mon} value={mon}>
                    {NHAN_MON[mon]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bg_loai_ngay"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Loại ngày
              </label>
              <select
                id="bg_loai_ngay"
                name="loai_ngay"
                defaultValue="thuong"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {LOAI_NGAY.map((ngay) => (
                  <option key={ngay} value={ngay}>
                    {NHAN_LOAI_NGAY[ngay]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="don_gia_gio"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Đơn giá (VNĐ/giờ)
              </label>
              <input
                id="don_gia_gio"
                name="don_gia_gio"
                type="number"
                min={0}
                step={1000}
                required
                defaultValue={100000}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="tu_gio"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Từ giờ
              </label>
              <select
                id="tu_gio"
                name="tu_gio"
                defaultValue="22:00"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              >
                {MOC_GIO_BAT_DAU.map((gio) => (
                  <option key={gio} value={gio}>
                    {gio}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="den_gio"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Đến giờ
              </label>
              <select
                id="den_gio"
                name="den_gio"
                defaultValue="23:00"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              >
                {MOC_GIO_KET_THUC.map((gio) => (
                  <option key={gio} value={gio}>
                    {gio}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="hieu_luc_tu"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Hiệu lực từ ngày
              </label>
              <input
                id="hieu_luc_tu"
                name="hieu_luc_tu"
                type="date"
                required
                defaultValue="2026-01-01"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="het_han_tu"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Hết hạn từ ngày (tùy chọn)
              </label>
              <input
                id="het_han_tu"
                name="het_han_tu"
                type="date"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="submit"
                disabled={createPending}
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                {createPending ? "Đang thêm..." : "Thêm quy tắc giá"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader
          title={`Danh sách quy tắc giá (${danhSachLoc.length})`}
          description="Mọi thay đổi bảng giá đều được ghi vào nhật ký thao tác bất biến."
          action={
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="loc_mon" className="text-xs font-medium text-[var(--ink-secondary)]">
                Lọc theo môn:
              </label>
              <select
                id="loc_mon"
                value={monLoc}
                onChange={(e) => setMonLoc(e.target.value)}
                className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
              >
                <option value="tat_ca">Tất cả môn</option>
                {LOAI_MON_THE_THAO.map((mon) => (
                  <option key={mon} value={mon}>
                    {NHAN_MON[mon]}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã giá
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Môn
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Loại ngày
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Khung giờ
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Đơn giá
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Hiệu lực
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-[var(--bg-surface)]">
              {danhSachLoc.map((dong) => (
                <DongQuyTacGia key={dong.id} dong={dong} />
              ))}
              {danhSachLoc.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-sm text-[var(--ink-muted)]">
                    Chưa có quy tắc giá phù hợp bộ lọc.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import {
  TEN_THU_TRONG_TUAN,
  formatNgayVietNam,
  formatPhutSangGio,
  type CauHinhGioMoCua,
} from "@/lib/quan-ly/validation";
import type { KetQuaHanhDongQuanLy } from "../san/actions";
import { capNhatGioMoCuaAction, taoGioMoCuaAction, xoaGioMoCuaAction } from "./actions";

const TRANG_THAI_BAN_DAU: KetQuaHanhDongQuanLy = {};

const DANH_SACH_THU: readonly number[] = [1, 2, 3, 4, 5, 6, 0];
const MOC_GIO_MO: readonly string[] = Array.from({ length: 48 }, (_, i) =>
  formatPhutSangGio(i * 30),
);
const MOC_GIO_DONG: readonly string[] = Array.from({ length: 48 }, (_, i) =>
  formatPhutSangGio((i + 1) * 30),
);

function DongGioMoCua({ item }: { item: CauHinhGioMoCua }) {
  const [dangSua, setDangSua] = useState(false);
  const [editState, editAction, editPending] = useActionState(
    capNhatGioMoCuaAction,
    TRANG_THAI_BAN_DAU,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    xoaGioMoCuaAction,
    TRANG_THAI_BAN_DAU,
  );

  const thongBao = editState.error || deleteState.error || editState.success || deleteState.success;
  const coLoi = Boolean(editState.error || deleteState.error);

  return (
    <>
      <tr className="border-t border-[var(--border-hairline)] align-top hover:bg-[var(--bg-subtle)]/40 transition-colors">
        <td className="px-4 py-2.5 text-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap">
          {TEN_THU_TRONG_TUAN[item.thuTrongTuan] ?? `Thứ ${item.thuTrongTuan}`}
          {thongBao ? (
            <p
              className={`mt-1 text-xs font-medium ${
                coLoi ? "text-[var(--status-crimson)]" : "text-[var(--emerald-ink)]"
              }`}
            >
              {thongBao}
            </p>
          ) : null}
        </td>
        <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)] whitespace-nowrap">
          {item.mua}
        </td>
        <td className="px-4 py-2.5 font-ledger text-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap">
          {formatPhutSangGio(item.gioMoPhut)} – {formatPhutSangGio(item.gioDongPhut)}
        </td>
        <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)] whitespace-nowrap">
          Từ {formatNgayVietNam(item.hieuLucTu)}
          {item.hetHanTu ? ` đến trước ${formatNgayVietNam(item.hetHanTu)}` : " (mặc định lâu dài)"}
        </td>
        <td className="px-4 py-2.5 text-sm whitespace-nowrap">
          <StatusBadge tone={item.dangMoCua ? "emerald" : "crimson"} dot>
            {item.dangMoCua ? "Đang mở cửa" : "Đóng cửa"}
          </StatusBadge>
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
              <input type="hidden" name="gio_mo_cua_id" value={item.id} />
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
          <td colSpan={6} className="px-4 py-4">
            <form action={editAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input type="hidden" name="gio_mo_cua_id" value={item.id} />

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Thứ trong tuần
                </label>
                <select
                  name="thu_trong_tuan"
                  defaultValue={String(item.thuTrongTuan)}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
                >
                  {DANH_SACH_THU.map((thu) => (
                    <option key={thu} value={thu}>
                      {TEN_THU_TRONG_TUAN[thu]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Mùa / đợt áp dụng
                </label>
                <input
                  name="mua"
                  type="text"
                  required
                  defaultValue={item.mua}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Giờ mở cửa
                </label>
                <select
                  name="gio_mo"
                  defaultValue={formatPhutSangGio(item.gioMoPhut)}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                >
                  {MOC_GIO_MO.map((gio) => (
                    <option key={gio} value={gio}>
                      {gio}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Giờ đóng cửa
                </label>
                <select
                  name="gio_dong"
                  defaultValue={formatPhutSangGio(item.gioDongPhut)}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                >
                  {MOC_GIO_DONG.map((gio) => (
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
                  defaultValue={item.hieuLucTu}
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
                  defaultValue={item.hetHanTu ?? ""}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Trạng thái
                </label>
                <select
                  name="dang_mo_cua"
                  defaultValue={item.dangMoCua ? "true" : "false"}
                  className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
                >
                  <option value="true">Đang mở cửa</option>
                  <option value="false">Đóng cửa</option>
                </select>
              </div>

              <div className="flex items-end justify-end">
                <button
                  type="submit"
                  disabled={editPending}
                  className={buttonClasses({ variant: "forest", size: "sm" })}
                >
                  {editPending ? "Đang lưu..." : "Lưu giờ mở cửa"}
                </button>
              </div>
            </form>
          </td>
        </tr>
      ) : null}
    </>
  );
}

export function GioMoCuaManager({ danhSach }: { danhSach: readonly CauHinhGioMoCua[] }) {
  const [createState, createAction, createPending] = useActionState(
    taoGioMoCuaAction,
    TRANG_THAI_BAN_DAU,
  );

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelHeader title="Thêm khung giờ mở cửa theo thứ / mùa" />
        <div className="p-5">
          <p className="text-sm text-[var(--ink-secondary)]">
            Mỗi thứ trong tuần không được chồng khoảng ngày hiệu lực với cấu hình khác (ràng buộc{" "}
            <code className="font-ledger text-xs">23P01</code>). Đặt sân ngoài giờ mở cửa sẽ bị từ
            chối tự động (B3, T4).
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
                htmlFor="thu_trong_tuan"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Thứ trong tuần
              </label>
              <select
                id="thu_trong_tuan"
                name="thu_trong_tuan"
                defaultValue="1"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {DANH_SACH_THU.map((thu) => (
                  <option key={thu} value={thu}>
                    {TEN_THU_TRONG_TUAN[thu]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mua"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Mùa / đợt áp dụng
              </label>
              <input
                id="mua"
                name="mua"
                type="text"
                required
                defaultValue="mua_he_2027"
                placeholder="mac_dinh"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="gio_mo"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Giờ mở cửa
              </label>
              <select
                id="gio_mo"
                name="gio_mo"
                defaultValue="06:00"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              >
                {MOC_GIO_MO.map((gio) => (
                  <option key={gio} value={gio}>
                    {gio}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="gio_dong"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Giờ đóng cửa
              </label>
              <select
                id="gio_dong"
                name="gio_dong"
                defaultValue="22:00"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              >
                {MOC_GIO_DONG.map((gio) => (
                  <option key={gio} value={gio}>
                    {gio}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="gmc_hieu_luc_tu"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Hiệu lực từ ngày
              </label>
              <input
                id="gmc_hieu_luc_tu"
                name="hieu_luc_tu"
                type="date"
                required
                defaultValue="2027-01-01"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="gmc_het_han_tu"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Hết hạn từ ngày (tùy chọn)
              </label>
              <input
                id="gmc_het_han_tu"
                name="het_han_tu"
                type="date"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="dang_mo_cua"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Trạng thái mở cửa
              </label>
              <select
                id="dang_mo_cua"
                name="dang_mo_cua"
                defaultValue="true"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option value="true">Đang mở cửa</option>
                <option value="false">Đóng cửa</option>
              </select>
            </div>

            <div className="flex items-end justify-end">
              <button
                type="submit"
                disabled={createPending}
                className={buttonClasses({
                  variant: "forest",
                  size: "md",
                  className: "w-full sm:w-auto",
                })}
              >
                {createPending ? "Đang thêm..." : "Thêm lịch mở cửa"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title={`Cấu hình giờ mở cửa hiện tại (${danhSach.length})`} />

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Thứ
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Mùa
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Giờ hoạt động
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Khoảng hiệu lực
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-[var(--bg-surface)]">
              {danhSach.map((item) => (
                <DongGioMoCua key={item.id} item={item} />
              ))}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-[var(--ink-muted)]">
                    Chưa có cấu hình giờ mở cửa nào.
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

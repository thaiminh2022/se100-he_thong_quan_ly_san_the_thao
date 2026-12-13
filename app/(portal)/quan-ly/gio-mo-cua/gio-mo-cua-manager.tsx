"use client";

import { useActionState, useState } from "react";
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
      <tr className="border-t border-slate-200 align-top">
        <td className="px-4 py-3 text-sm font-semibold text-slate-900 whitespace-nowrap">
          {TEN_THU_TRONG_TUAN[item.thuTrongTuan] ?? `Thứ ${item.thuTrongTuan}`}
          {thongBao ? (
            <p
              className={`mt-1 text-xs font-medium ${coLoi ? "text-rose-600" : "text-emerald-700"}`}
            >
              {thongBao}
            </p>
          ) : null}
        </td>
        <td className="px-4 py-3 text-xs font-mono text-slate-700 whitespace-nowrap">{item.mua}</td>
        <td className="px-4 py-3 font-mono text-sm font-semibold text-slate-900 whitespace-nowrap">
          {formatPhutSangGio(item.gioMoPhut)} – {formatPhutSangGio(item.gioDongPhut)}
        </td>
        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
          Từ {formatNgayVietNam(item.hieuLucTu)}
          {item.hetHanTu ? ` đến trước ${formatNgayVietNam(item.hetHanTu)}` : " (mặc định lâu dài)"}
        </td>
        <td className="px-4 py-3 text-sm whitespace-nowrap">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              item.dangMoCua
                ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                : "border-rose-200 bg-rose-100 text-rose-800"
            }`}
          >
            {item.dangMoCua ? "Đang mở cửa" : "Đóng cửa"}
          </span>
        </td>
        <td className="px-4 py-3 text-sm whitespace-nowrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDangSua((prev) => !prev)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {dangSua ? "Đóng" : "Sửa"}
            </button>
            <form action={deleteAction}>
              <input type="hidden" name="gio_mo_cua_id" value={item.id} />
              <button
                type="submit"
                disabled={deletePending}
                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
              >
                {deletePending ? "Đang xóa..." : "Xóa"}
              </button>
            </form>
          </div>
        </td>
      </tr>

      {dangSua ? (
        <tr className="border-t border-slate-100 bg-slate-50">
          <td colSpan={6} className="px-4 py-4">
            <form action={editAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input type="hidden" name="gio_mo_cua_id" value={item.id} />

              <div>
                <label className="block text-xs font-medium text-slate-700">Thứ trong tuần</label>
                <select
                  name="thu_trong_tuan"
                  defaultValue={String(item.thuTrongTuan)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {DANH_SACH_THU.map((thu) => (
                    <option key={thu} value={thu}>
                      {TEN_THU_TRONG_TUAN[thu]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Mùa / đợt áp dụng
                </label>
                <input
                  name="mua"
                  type="text"
                  required
                  defaultValue={item.mua}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Giờ mở cửa</label>
                <select
                  name="gio_mo"
                  defaultValue={formatPhutSangGio(item.gioMoPhut)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {MOC_GIO_MO.map((gio) => (
                    <option key={gio} value={gio}>
                      {gio}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Giờ đóng cửa</label>
                <select
                  name="gio_dong"
                  defaultValue={formatPhutSangGio(item.gioDongPhut)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {MOC_GIO_DONG.map((gio) => (
                    <option key={gio} value={gio}>
                      {gio}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Hiệu lực từ</label>
                <input
                  name="hieu_luc_tu"
                  type="date"
                  required
                  defaultValue={item.hieuLucTu}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Hết hạn từ (tùy chọn)
                </label>
                <input
                  name="het_han_tu"
                  type="date"
                  defaultValue={item.hetHanTu ?? ""}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Trạng thái</label>
                <select
                  name="dang_mo_cua"
                  defaultValue={item.dangMoCua ? "true" : "false"}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="true">Đang mở cửa</option>
                  <option value="false">Đóng cửa</option>
                </select>
              </div>

              <div className="flex items-end justify-end">
                <button
                  type="submit"
                  disabled={editPending}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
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
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">
          Thêm khung giờ mở cửa theo thứ / mùa
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Mỗi thứ trong tuần không được chồng khoảng ngày hiệu lực với cấu hình khác (ràng buộc{" "}
          <code className="font-mono text-xs">23P01</code>). Đặt sân ngoài giờ mở cửa sẽ bị từ chối
          tự động (B3, T4).
        </p>

        {createState.error ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {createState.error}
          </div>
        ) : null}

        {createState.success ? (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
          >
            {createState.success}
          </div>
        ) : null}

        <form action={createAction} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="thu_trong_tuan" className="block text-xs font-medium text-slate-700">
              Thứ trong tuần
            </label>
            <select
              id="thu_trong_tuan"
              name="thu_trong_tuan"
              defaultValue="1"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {DANH_SACH_THU.map((thu) => (
                <option key={thu} value={thu}>
                  {TEN_THU_TRONG_TUAN[thu]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mua" className="block text-xs font-medium text-slate-700">
              Mùa / đợt áp dụng
            </label>
            <input
              id="mua"
              name="mua"
              type="text"
              required
              defaultValue="mua_he_2027"
              placeholder="mac_dinh"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="gio_mo" className="block text-xs font-medium text-slate-700">
              Giờ mở cửa
            </label>
            <select
              id="gio_mo"
              name="gio_mo"
              defaultValue="06:00"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {MOC_GIO_MO.map((gio) => (
                <option key={gio} value={gio}>
                  {gio}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gio_dong" className="block text-xs font-medium text-slate-700">
              Giờ đóng cửa
            </label>
            <select
              id="gio_dong"
              name="gio_dong"
              defaultValue="22:00"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {MOC_GIO_DONG.map((gio) => (
                <option key={gio} value={gio}>
                  {gio}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gmc_hieu_luc_tu" className="block text-xs font-medium text-slate-700">
              Hiệu lực từ ngày
            </label>
            <input
              id="gmc_hieu_luc_tu"
              name="hieu_luc_tu"
              type="date"
              required
              defaultValue="2027-01-01"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="gmc_het_han_tu" className="block text-xs font-medium text-slate-700">
              Hết hạn từ ngày (tùy chọn)
            </label>
            <input
              id="gmc_het_han_tu"
              name="het_han_tu"
              type="date"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="dang_mo_cua" className="block text-xs font-medium text-slate-700">
              Trạng thái mở cửa
            </label>
            <select
              id="dang_mo_cua"
              name="dang_mo_cua"
              defaultValue="true"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="true">Đang mở cửa</option>
              <option value="false">Đóng cửa</option>
            </select>
          </div>

          <div className="flex items-end justify-end">
            <button
              type="submit"
              disabled={createPending}
              className="w-full sm:w-auto rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {createPending ? "Đang thêm..." : "Thêm lịch mở cửa"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Cấu hình giờ mở cửa hiện tại ({danhSach.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Thứ</th>
                <th className="px-4 py-3">Mùa</th>
                <th className="px-4 py-3">Giờ hoạt động</th>
                <th className="px-4 py-3">Khoảng hiệu lực</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {danhSach.map((item) => (
                <DongGioMoCua key={item.id} item={item} />
              ))}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-500">
                    Chưa có cấu hình giờ mở cửa nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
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
      <tr className="border-t border-slate-200 align-top">
        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
          {dong.maBangGia}
          {thongBao ? (
            <p className={`mt-1 font-sans text-xs ${coLoi ? "text-rose-600" : "text-emerald-700"}`}>
              {thongBao}
            </p>
          ) : null}
        </td>
        <td className="px-4 py-3 text-sm text-slate-900 whitespace-nowrap">
          {NHAN_MON[dong.loaiMon]}
        </td>
        <td className="px-4 py-3 text-sm text-slate-700 whitespace-nowrap">
          {NHAN_LOAI_NGAY[dong.loaiNgay]}
        </td>
        <td className="px-4 py-3 font-mono text-sm text-slate-900 whitespace-nowrap">
          {formatPhutSangGio(dong.tuPhut)} – {formatPhutSangGio(dong.denPhut)}
        </td>
        <td className="px-4 py-3 text-right text-sm font-semibold text-emerald-700 whitespace-nowrap">
          {formatTienVnd(dong.donGiaGio)}/giờ
        </td>
        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
          Từ {formatNgayVietNam(dong.hieuLucTu)}
          {dong.hetHanTu ? ` đến trước ${formatNgayVietNam(dong.hetHanTu)}` : " (chưa hết hạn)"}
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
              <input type="hidden" name="bang_gia_id" value={dong.id} />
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
          <td colSpan={7} className="px-4 py-4">
            <form action={editAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input type="hidden" name="bang_gia_id" value={dong.id} />

              <div>
                <label className="block text-xs font-medium text-slate-700">Mã bảng giá</label>
                <input
                  name="ma_bang_gia"
                  type="text"
                  required
                  defaultValue={dong.maBangGia}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Loại môn</label>
                <select
                  name="loai_mon"
                  defaultValue={dong.loaiMon}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {LOAI_MON_THE_THAO.map((mon) => (
                    <option key={mon} value={mon}>
                      {NHAN_MON[mon]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Loại ngày</label>
                <select
                  name="loai_ngay"
                  defaultValue={dong.loaiNgay}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {LOAI_NGAY.map((ngay) => (
                    <option key={ngay} value={ngay}>
                      {NHAN_LOAI_NGAY[ngay]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Đơn giá (VNĐ/giờ)
                </label>
                <input
                  name="don_gia_gio"
                  type="number"
                  min={0}
                  step={1000}
                  required
                  defaultValue={dong.donGiaGio}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Từ giờ</label>
                <select
                  name="tu_gio"
                  defaultValue={formatPhutSangGio(dong.tuPhut)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {MOC_GIO_BAT_DAU.map((gio) => (
                    <option key={gio} value={gio}>
                      {gio}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Đến giờ</label>
                <select
                  name="den_gio"
                  defaultValue={formatPhutSangGio(dong.denPhut)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {MOC_GIO_KET_THUC.map((gio) => (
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
                  defaultValue={dong.hieuLucTu}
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
                  defaultValue={dong.hetHanTu ?? ""}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button
                  type="submit"
                  disabled={editPending}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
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
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">Thêm quy tắc bảng giá mới</h2>
        <p className="mt-1 text-sm text-slate-600">
          Hệ thống kiểm tra chống chồng khung giờ cùng môn, loại ngày và ngày hiệu lực qua lớp miền{" "}
          <code className="font-mono text-xs">BangGia</code> và ràng buộc{" "}
          <code className="font-mono text-xs">23P01</code>. Các lượt đặt đã xác nhận giữ nguyên bản
          chụp giá cũ (T14).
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
            <label htmlFor="ma_bang_gia" className="block text-xs font-medium text-slate-700">
              Mã bảng giá
            </label>
            <input
              id="ma_bang_gia"
              name="ma_bang_gia"
              type="text"
              required
              placeholder="BG-CL-THUONG-DEM"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="bg_loai_mon" className="block text-xs font-medium text-slate-700">
              Loại môn
            </label>
            <select
              id="bg_loai_mon"
              name="loai_mon"
              defaultValue="cau_long"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {LOAI_MON_THE_THAO.map((mon) => (
                <option key={mon} value={mon}>
                  {NHAN_MON[mon]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bg_loai_ngay" className="block text-xs font-medium text-slate-700">
              Loại ngày
            </label>
            <select
              id="bg_loai_ngay"
              name="loai_ngay"
              defaultValue="thuong"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {LOAI_NGAY.map((ngay) => (
                <option key={ngay} value={ngay}>
                  {NHAN_LOAI_NGAY[ngay]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="don_gia_gio" className="block text-xs font-medium text-slate-700">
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
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="tu_gio" className="block text-xs font-medium text-slate-700">
              Từ giờ
            </label>
            <select
              id="tu_gio"
              name="tu_gio"
              defaultValue="22:00"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {MOC_GIO_BAT_DAU.map((gio) => (
                <option key={gio} value={gio}>
                  {gio}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="den_gio" className="block text-xs font-medium text-slate-700">
              Đến giờ
            </label>
            <select
              id="den_gio"
              name="den_gio"
              defaultValue="23:00"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {MOC_GIO_KET_THUC.map((gio) => (
                <option key={gio} value={gio}>
                  {gio}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hieu_luc_tu" className="block text-xs font-medium text-slate-700">
              Hiệu lực từ ngày
            </label>
            <input
              id="hieu_luc_tu"
              name="hieu_luc_tu"
              type="date"
              required
              defaultValue="2026-01-01"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="het_han_tu" className="block text-xs font-medium text-slate-700">
              Hết hạn từ ngày (tùy chọn)
            </label>
            <input
              id="het_han_tu"
              name="het_han_tu"
              type="date"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={createPending}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {createPending ? "Đang thêm..." : "Thêm quy tắc giá"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Danh sách quy tắc giá ({danhSachLoc.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Mọi thay đổi bảng giá đều được ghi vào nhật ký thao tác bất biến.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="loc_mon" className="text-xs font-medium text-slate-600">
              Lọc theo môn:
            </label>
            <select
              id="loc_mon"
              value={monLoc}
              onChange={(e) => setMonLoc(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="tat_ca">Tất cả môn</option>
              {LOAI_MON_THE_THAO.map((mon) => (
                <option key={mon} value={mon}>
                  {NHAN_MON[mon]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã giá</th>
                <th className="px-4 py-3">Môn</th>
                <th className="px-4 py-3">Loại ngày</th>
                <th className="px-4 py-3">Khung giờ</th>
                <th className="px-4 py-3 text-right">Đơn giá</th>
                <th className="px-4 py-3">Hiệu lực</th>
                <th className="px-4 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {danhSachLoc.map((dong) => (
                <DongQuyTacGia key={dong.id} dong={dong} />
              ))}
              {danhSachLoc.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-sm text-slate-500">
                    Chưa có quy tắc giá phù hợp bộ lọc.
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

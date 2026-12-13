"use client";

import { useActionState, useState } from "react";
import {
  LOAI_MON_THE_THAO,
  NHAN_MON,
  NHAN_TRANG_THAI_SAN,
  TRANG_THAI_SAN,
  type HoSoSan,
  type TrangThaiSan,
} from "@/lib/quan-ly/validation";
import {
  capNhatSanAction,
  doiTrangThaiSanAction,
  taoSanAction,
  type KetQuaHanhDongQuanLy,
} from "./actions";

const TRANG_THAI_BAN_DAU: KetQuaHanhDongQuanLy = {};

const BADGE_TRANG_THAI: Record<TrangThaiSan, string> = {
  trong: "bg-emerald-100 text-emerald-800 border-emerald-200",
  dang_dung: "bg-amber-100 text-amber-800 border-amber-200",
  bao_tri: "bg-rose-100 text-rose-800 border-rose-200",
};

function DongSan({ san }: { san: HoSoSan }) {
  const [dangSua, setDangSua] = useState(false);
  const [statusState, statusAction, statusPending] = useActionState(
    doiTrangThaiSanAction,
    TRANG_THAI_BAN_DAU,
  );
  const [editState, editAction, editPending] = useActionState(capNhatSanAction, TRANG_THAI_BAN_DAU);

  const thongBao = editState.error || statusState.error || editState.success || statusState.success;
  const coLoi = Boolean(editState.error || statusState.error);

  return (
    <>
      <tr className="border-t border-slate-200 align-top">
        <td className="px-4 py-3 font-mono text-sm font-semibold text-slate-900 whitespace-nowrap">
          {san.maSan}
        </td>
        <td className="px-4 py-3 text-sm text-slate-900">
          <p className="font-semibold">{san.tenSan}</p>
          <p className="text-xs text-slate-500">
            {NHAN_MON[san.loaiMon]} · Sức chứa: {san.sucChua} người · Đệm VS: {san.demVeSinhPhut}{" "}
            phút
          </p>
          <p className="text-xs text-slate-500">Vị trí: {san.viTri}</p>
          {san.ghiChu ? <p className="mt-1 text-xs text-slate-600">Ghi chú: {san.ghiChu}</p> : null}
          {thongBao ? (
            <p
              className={`mt-1 text-xs font-medium ${coLoi ? "text-rose-600" : "text-emerald-700"}`}
            >
              {thongBao}
            </p>
          ) : null}
        </td>
        <td className="px-4 py-3 text-sm whitespace-nowrap">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${BADGE_TRANG_THAI[san.trangThai]}`}
          >
            {NHAN_TRANG_THAI_SAN[san.trangThai]}
          </span>
        </td>
        <td className="px-4 py-3 text-sm">
          <form action={statusAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="san_id" value={san.id} />
            <select
              name="trang_thai"
              defaultValue={san.trangThai}
              aria-label={`Đổi trạng thái ${san.maSan}`}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              {TRANG_THAI_SAN.map((tt) => (
                <option key={tt} value={tt}>
                  {NHAN_TRANG_THAI_SAN[tt]}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={statusPending}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              {statusPending ? "Đang lưu..." : "Đổi trạng thái"}
            </button>
          </form>
        </td>
        <td className="px-4 py-3 text-sm whitespace-nowrap">
          <button
            type="button"
            onClick={() => setDangSua((prev) => !prev)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {dangSua ? "Đóng" : "Sửa"}
          </button>
        </td>
      </tr>

      {dangSua ? (
        <tr className="border-t border-slate-100 bg-slate-50">
          <td colSpan={5} className="px-4 py-4">
            <form action={editAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input type="hidden" name="san_id" value={san.id} />

              <div>
                <label className="block text-xs font-medium text-slate-700">Mã sân</label>
                <input
                  name="ma_san"
                  type="text"
                  required
                  defaultValue={san.maSan}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Tên sân</label>
                <input
                  name="ten_san"
                  type="text"
                  required
                  defaultValue={san.tenSan}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Loại môn</label>
                <select
                  name="loai_mon"
                  defaultValue={san.loaiMon}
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
                <label className="block text-xs font-medium text-slate-700">Sức chứa</label>
                <input
                  name="suc_chua"
                  type="number"
                  min={1}
                  max={100}
                  required
                  defaultValue={san.sucChua}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Vị trí</label>
                <input
                  name="vi_tri"
                  type="text"
                  required
                  defaultValue={san.viTri}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Trạng thái</label>
                <select
                  name="trang_thai"
                  defaultValue={san.trangThai}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {TRANG_THAI_SAN.map((tt) => (
                    <option key={tt} value={tt}>
                      {NHAN_TRANG_THAI_SAN[tt]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Đệm vệ sinh (phút)
                </label>
                <input
                  name="dem_ve_sinh_phut"
                  type="number"
                  min={0}
                  max={120}
                  defaultValue={san.demVeSinhPhut}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  URL ảnh (tùy chọn)
                </label>
                <input
                  name="anh_url"
                  type="text"
                  defaultValue={san.anhUrl ?? ""}
                  placeholder="https://..."
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-medium text-slate-700">Ghi chú</label>
                <input
                  name="ghi_chu"
                  type="text"
                  defaultValue={san.ghiChu ?? ""}
                  placeholder="Thông tin bảo trì hoặc mô tả thêm"
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div className="flex items-end justify-end">
                <button
                  type="submit"
                  disabled={editPending}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                >
                  {editPending ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          </td>
        </tr>
      ) : null}
    </>
  );
}

export function SanManager({ danhSach }: { danhSach: readonly HoSoSan[] }) {
  const [createState, createAction, createPending] = useActionState(
    taoSanAction,
    TRANG_THAI_BAN_DAU,
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">Thêm sân mới</h2>
        <p className="mt-1 text-sm text-slate-600">
          Sân mới (trạng thái khác Bảo trì) sẽ hiển thị ngay trên trang công khai và lưới lịch đặt
          sân.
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
            <label htmlFor="ma_san" className="block text-xs font-medium text-slate-700">
              Mã sân
            </label>
            <input
              id="ma_san"
              name="ma_san"
              type="text"
              required
              placeholder="CL-11"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ten_san" className="block text-xs font-medium text-slate-700">
              Tên sân
            </label>
            <input
              id="ten_san"
              name="ten_san"
              type="text"
              required
              placeholder="Sân Cầu lông 11"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="loai_mon" className="block text-xs font-medium text-slate-700">
              Loại môn
            </label>
            <select
              id="loai_mon"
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
            <label htmlFor="suc_chua" className="block text-xs font-medium text-slate-700">
              Sức chứa
            </label>
            <input
              id="suc_chua"
              name="suc_chua"
              type="number"
              min={1}
              max={100}
              required
              defaultValue={4}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="vi_tri" className="block text-xs font-medium text-slate-700">
              Vị trí
            </label>
            <input
              id="vi_tri"
              name="vi_tri"
              type="text"
              required
              placeholder="Nhà A - Tầng 2"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="trang_thai" className="block text-xs font-medium text-slate-700">
              Trạng thái ban đầu
            </label>
            <select
              id="trang_thai"
              name="trang_thai"
              defaultValue="trong"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {TRANG_THAI_SAN.map((tt) => (
                <option key={tt} value={tt}>
                  {NHAN_TRANG_THAI_SAN[tt]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dem_ve_sinh_phut" className="block text-xs font-medium text-slate-700">
              Đệm vệ sinh (phút)
            </label>
            <input
              id="dem_ve_sinh_phut"
              name="dem_ve_sinh_phut"
              type="number"
              min={0}
              max={120}
              defaultValue={0}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="anh_url" className="block text-xs font-medium text-slate-700">
              URL ảnh (tùy chọn)
            </label>
            <input
              id="anh_url"
              name="anh_url"
              type="text"
              placeholder="/images/san-cl.jpg"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="ghi_chu" className="block text-xs font-medium text-slate-700">
              Ghi chú (tùy chọn)
            </label>
            <input
              id="ghi_chu"
              name="ghi_chu"
              type="text"
              placeholder="Ghi chú vận hành hoặc bảo trì"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-end justify-end">
            <button
              type="submit"
              disabled={createPending}
              className="w-full sm:w-auto rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {createPending ? "Đang thêm..." : "Thêm sân"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Danh sách sân ({danhSach.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Sân ở trạng thái Bảo trì sẽ tự động bị từ chối khi khách hoặc lễ tân đặt mới.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã sân</th>
                <th className="px-4 py-3">Thông tin sân</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Đổi trạng thái nhanh</th>
                <th className="px-4 py-3">Chỉnh sửa</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {danhSach.map((san) => (
                <DongSan key={san.id} san={san} />
              ))}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                    Chưa có sân nào trong hệ thống.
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

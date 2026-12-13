"use client";

import { useActionState } from "react";
import type { TrangThaiNhanVien, VaiTroNhanVien } from "@/lib/auth/session";
import {
  doiVaiTroNhanVienAction,
  khoiPhucNhanVienAction,
  taoNhanVienAction,
  thuHoiNhanVienAction,
  type KetQuaHanhDongNhanVien,
} from "./actions";

export interface HoSoNhanVienItem {
  id: string;
  userId: string;
  email: string;
  maNhanVien: string;
  hoTen: string;
  soDienThoai: string;
  cccd: string;
  tenDangNhap: string;
  vaiTro: VaiTroNhanVien;
  trangThai: TrangThaiNhanVien;
}

const LUA_CHON_VAI_TRO: ReadonlyArray<{ value: VaiTroNhanVien; label: string }> = [
  { value: "chu_trung_tam", label: "Chủ trung tâm" },
  { value: "le_tan", label: "Lễ tân" },
  { value: "ke_toan", label: "Kế toán" },
  { value: "quan_ly_vat_tu", label: "Quản lý vật tư" },
  { value: "nhan_vien_ve_sinh", label: "Nhân viên vệ sinh" },
];

const NHAN_TRANG_THAI: Record<TrangThaiNhanVien, { label: string; badgeClass: string }> = {
  hoat_dong: {
    label: "Hoạt động",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  nghi_viec: {
    label: "Nghỉ việc",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  thu_hoi: {
    label: "Đã thu hồi",
    badgeClass: "bg-red-100 text-red-700 border-red-200",
  },
};

const TRANG_THAI_BAN_DAU: KetQuaHanhDongNhanVien = {};

function DongNhanVien({ nv, laBanThan }: { nv: HoSoNhanVienItem; laBanThan: boolean }) {
  const [roleState, roleAction, rolePending] = useActionState(
    doiVaiTroNhanVienAction,
    TRANG_THAI_BAN_DAU,
  );
  const [revokeState, revokeAction, revokePending] = useActionState(
    thuHoiNhanVienAction,
    TRANG_THAI_BAN_DAU,
  );
  const [restoreState, restoreAction, restorePending] = useActionState(
    khoiPhucNhanVienAction,
    TRANG_THAI_BAN_DAU,
  );

  const thongBao =
    roleState.error ||
    revokeState.error ||
    restoreState.error ||
    roleState.success ||
    revokeState.success ||
    restoreState.success;
  const coLoi = Boolean(roleState.error || revokeState.error || restoreState.error);
  const trangThaiInfo = NHAN_TRANG_THAI[nv.trangThai];

  return (
    <tr className="border-t border-slate-200 align-top">
      <td className="px-4 py-3 text-sm font-medium text-slate-900 whitespace-nowrap">
        {nv.maNhanVien}
        {laBanThan ? (
          <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-normal text-slate-600">
            Bạn
          </span>
        ) : null}
      </td>
      <td className="px-4 py-3 text-sm text-slate-900">
        <p className="font-medium">{nv.hoTen}</p>
        <p className="text-xs text-slate-500">
          {nv.tenDangNhap} {nv.email ? `· ${nv.email}` : ""}
        </p>
        <p className="text-xs text-slate-500">
          SĐT: {nv.soDienThoai} · CCCD: {nv.cccd}
        </p>
        {thongBao ? (
          <p
            className={`mt-1.5 text-xs font-medium ${coLoi ? "text-red-600" : "text-emerald-700"}`}
          >
            {thongBao}
          </p>
        ) : null}
      </td>
      <td className="px-4 py-3 text-sm">
        <form action={roleAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="nhan_vien_id" value={nv.id} />
          <select
            name="vai_tro"
            defaultValue={nv.vaiTro}
            aria-label={`Vai trò của ${nv.hoTen}`}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
          >
            {LUA_CHON_VAI_TRO.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={rolePending}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            {rolePending ? "Đang lưu..." : "Đổi vai trò"}
          </button>
        </form>
      </td>
      <td className="px-4 py-3 text-sm whitespace-nowrap">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${trangThaiInfo.badgeClass}`}
        >
          {trangThaiInfo.label}
        </span>
      </td>
      <td className="px-4 py-3 text-sm whitespace-nowrap">
        {nv.trangThai === "hoat_dong" ? (
          <form action={revokeAction}>
            <input type="hidden" name="nhan_vien_id" value={nv.id} />
            <button
              type="submit"
              disabled={revokePending || laBanThan}
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {revokePending ? "Đang thu hồi..." : "Thu hồi quyền"}
            </button>
          </form>
        ) : (
          <form action={restoreAction}>
            <input type="hidden" name="nhan_vien_id" value={nv.id} />
            <button
              type="submit"
              disabled={restorePending}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
            >
              {restorePending ? "Đang khôi phục..." : "Khôi phục quyền"}
            </button>
          </form>
        )}
      </td>
    </tr>
  );
}

export function NhanVienManager({
  danhSach,
  currentUserId,
}: {
  danhSach: readonly HoSoNhanVienItem[];
  currentUserId: string;
}) {
  const [createState, createAction, createPending] = useActionState(
    taoNhanVienAction,
    TRANG_THAI_BAN_DAU,
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">Tạo tài khoản nhân viên mới</h2>
        <p className="mt-1 text-sm text-slate-600">
          Tài khoản nhân viên được kích hoạt ngay, gắn cờ nhân viên ở máy chủ và ghi nhật ký thao
          tác khi cấp quyền.
        </p>

        {createState.error ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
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
            <label htmlFor="ma_nhan_vien" className="block text-xs font-medium text-slate-700">
              Mã nhân viên
            </label>
            <input
              id="ma_nhan_vien"
              name="ma_nhan_vien"
              type="text"
              required
              placeholder="NV-006"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ho_ten" className="block text-xs font-medium text-slate-700">
              Họ và tên
            </label>
            <input
              id="ho_ten"
              name="ho_ten"
              type="text"
              required
              placeholder="Nguyễn Thị Lan"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="so_dien_thoai" className="block text-xs font-medium text-slate-700">
              Số điện thoại
            </label>
            <input
              id="so_dien_thoai"
              name="so_dien_thoai"
              type="tel"
              required
              placeholder="0909000006"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="cccd" className="block text-xs font-medium text-slate-700">
              CCCD / CMND
            </label>
            <input
              id="cccd"
              name="cccd"
              type="text"
              required
              placeholder="079096000006"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ten_dang_nhap" className="block text-xs font-medium text-slate-700">
              Tên đăng nhập
            </label>
            <input
              id="ten_dang_nhap"
              name="ten_dang_nhap"
              type="text"
              required
              placeholder="letan2"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="nv_email" className="block text-xs font-medium text-slate-700">
              Email đăng nhập
            </label>
            <input
              id="nv_email"
              name="email"
              type="email"
              required
              placeholder="letan2@test.local"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="nv_password" className="block text-xs font-medium text-slate-700">
              Mật khẩu tạm
            </label>
            <input
              id="nv_password"
              name="password"
              type="password"
              minLength={6}
              required
              placeholder="Tối thiểu 6 ký tự"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="vai_tro" className="block text-xs font-medium text-slate-700">
              Vai trò
            </label>
            <select
              id="vai_tro"
              name="vai_tro"
              defaultValue="le_tan"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {LUA_CHON_VAI_TRO.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={createPending}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {createPending ? "Đang tạo nhân viên..." : "Tạo nhân viên"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Danh sách nhân viên ({danhSach.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Thu hồi quyền sẽ khóa đăng nhập, xóa ngay các phiên đang mở và giữ nguyên tên người thao
            tác trong nhật ký cũ.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã NV</th>
                <th className="px-4 py-3">Thông tin nhân viên</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Hành động</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {danhSach.map((nv) => (
                <DongNhanVien key={nv.id} nv={nv} laBanThan={nv.userId === currentUserId} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

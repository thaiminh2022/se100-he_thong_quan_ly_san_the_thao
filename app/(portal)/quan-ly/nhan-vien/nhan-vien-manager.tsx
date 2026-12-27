"use client";

import { useActionState, useState } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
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

const NHAN_TRANG_THAI: Record<TrangThaiNhanVien, { label: string; tone: BadgeTone }> = {
  hoat_dong: { label: "Hoạt động", tone: "emerald" },
  nghi_viec: { label: "Nghỉ việc", tone: "neutral" },
  thu_hoi: { label: "Đã thu hồi", tone: "crimson" },
};

const TRANG_THAI_BAN_DAU: KetQuaHanhDongNhanVien = {};

function DongNhanVien({ nv, laBanThan }: { nv: HoSoNhanVienItem; laBanThan: boolean }) {
  const [dangXacNhanThuHoi, setDangXacNhanThuHoi] = useState(false);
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
    <tr className="border-t border-[var(--border-hairline)] align-top hover:bg-[var(--bg-subtle)]/40 transition-colors">
      <td className="px-4 py-2.5 font-ledger text-sm font-medium text-[var(--ink-primary)] whitespace-nowrap">
        {nv.maNhanVien}
        {laBanThan ? (
          <StatusBadge tone="neutral" shape="tag" className="ml-1.5">
            Bạn
          </StatusBadge>
        ) : null}
      </td>
      <td className="px-4 py-2.5 text-sm text-[var(--ink-primary)]">
        <p className="font-medium">{nv.hoTen}</p>
        <p className="font-ledger text-xs text-[var(--ink-muted)]">
          {nv.tenDangNhap} {nv.email ? `· ${nv.email}` : ""}
        </p>
        <p className="font-ledger text-xs text-[var(--ink-muted)]">
          SĐT: {nv.soDienThoai} · CCCD: {nv.cccd}
        </p>
        {thongBao ? (
          <p
            aria-live="polite"
            className={`mt-1.5 text-xs font-medium ${
              coLoi ? "text-[var(--status-crimson)]" : "text-[var(--emerald-ink)]"
            }`}
          >
            {thongBao}
          </p>
        ) : null}
      </td>
      <td className="px-4 py-2.5 text-sm">
        <form action={roleAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="nhan_vien_id" value={nv.id} />
          <select
            name="vai_tro"
            defaultValue={nv.vaiTro}
            aria-label={`Vai trò của ${nv.hoTen}`}
            className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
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
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            {rolePending ? "Đang lưu…" : "Đổi vai trò"}
          </button>
        </form>
      </td>
      <td className="px-4 py-2.5 text-sm whitespace-nowrap">
        <StatusBadge tone={trangThaiInfo.tone} dot={nv.trangThai === "hoat_dong"}>
          {trangThaiInfo.label}
        </StatusBadge>
      </td>
      <td className="px-4 py-2.5 text-sm whitespace-nowrap">
        {nv.trangThai === "hoat_dong" ? (
          dangXacNhanThuHoi ? (
            <div
              role="group"
              aria-label={`Xác nhận thu hồi quyền của ${nv.hoTen}`}
              className="flex flex-col gap-2 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-2.5 whitespace-normal"
              onKeyDown={(e) => {
                if (e.key === "Escape" && !revokePending) setDangXacNhanThuHoi(false);
              }}
            >
              <p className="text-xs font-medium text-[var(--status-crimson)]">
                Khóa đăng nhập và hủy mọi phiên của <strong>{nv.hoTen}</strong>?
              </p>
              <div className="flex flex-wrap gap-2">
                <form action={revokeAction}>
                  <input type="hidden" name="nhan_vien_id" value={nv.id} />
                  <button
                    type="submit"
                    disabled={revokePending || laBanThan}
                    className={buttonClasses({ variant: "danger", size: "sm" })}
                  >
                    {revokePending ? "Đang thu hồi…" : "Xác nhận thu hồi"}
                  </button>
                </form>
                <button
                  type="button"
                  disabled={revokePending}
                  onClick={() => setDangXacNhanThuHoi(false)}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={revokePending || laBanThan}
              onClick={() => setDangXacNhanThuHoi(true)}
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className:
                  "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
              })}
            >
              Thu hồi quyền
            </button>
          )
        ) : (
          <form action={restoreAction}>
            <input type="hidden" name="nhan_vien_id" value={nv.id} />
            <button
              type="submit"
              disabled={restorePending}
              className={buttonClasses({ variant: "accent", size: "sm" })}
            >
              {restorePending ? "Đang khôi phục…" : "Khôi phục quyền"}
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
      <Panel className="overflow-hidden">
        <PanelHeader
          title="Tạo tài khoản nhân viên mới"
          description="Tài khoản nhân viên được kích hoạt ngay, gắn cờ nhân viên ở máy chủ và ghi nhật ký thao tác khi cấp quyền."
        />
        <div className="p-5">
          {createState.error ? (
            <div
              role="alert"
              className="mb-4 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-3.5 py-2.5 text-sm text-[var(--status-crimson)]"
            >
              {createState.error}
            </div>
          ) : null}

          {createState.success ? (
            <div
              role="status"
              className="mb-4 rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-3.5 py-2.5 text-sm text-[var(--emerald-ink)]"
            >
              {createState.success}
            </div>
          ) : null}

          <form action={createAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="ma_nhan_vien"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Mã nhân viên
              </label>
              <input
                id="ma_nhan_vien"
                name="ma_nhan_vien"
                type="text"
                required
                placeholder="NV-006"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="ho_ten"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Họ và tên
              </label>
              <input
                id="ho_ten"
                name="ho_ten"
                type="text"
                required
                placeholder="Nguyễn Thị Lan"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="so_dien_thoai"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Số điện thoại
              </label>
              <input
                id="so_dien_thoai"
                name="so_dien_thoai"
                type="tel"
                required
                placeholder="0909000006"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="cccd"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                CCCD / CMND
              </label>
              <input
                id="cccd"
                name="cccd"
                type="text"
                required
                placeholder="079096000006"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="ten_dang_nhap"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Tên đăng nhập
              </label>
              <input
                id="ten_dang_nhap"
                name="ten_dang_nhap"
                type="text"
                required
                placeholder="letan2"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="nv_email"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Email đăng nhập
              </label>
              <input
                id="nv_email"
                name="email"
                type="email"
                required
                placeholder="letan2@test.local"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="nv_password"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Mật khẩu tạm
              </label>
              <input
                id="nv_password"
                name="password"
                type="password"
                minLength={6}
                required
                placeholder="Tối thiểu 6 ký tự"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="vai_tro"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Vai trò
              </label>
              <select
                id="vai_tro"
                name="vai_tro"
                defaultValue="le_tan"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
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
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                {createPending ? "Đang tạo nhân viên…" : "Tạo nhân viên"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader
          title={`Danh sách nhân viên (${danhSach.length})`}
          description="Thu hồi quyền sẽ khóa đăng nhập, xóa ngay các phiên đang mở và giữ nguyên tên người thao tác trong nhật ký cũ."
        />

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã NV
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thông tin nhân viên
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Vai trò
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody className="bg-[var(--bg-surface)]">
              {danhSach.map((nv) => (
                <DongNhanVien key={nv.id} nv={nv} laBanThan={nv.userId === currentUserId} />
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

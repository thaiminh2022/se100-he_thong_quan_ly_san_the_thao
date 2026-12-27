"use client";

import { useActionState, useState } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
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

const BADGE_TONE_TRANG_THAI: Record<TrangThaiSan, BadgeTone> = {
  trong: "emerald",
  dang_dung: "amber",
  bao_tri: "crimson",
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
      <tr className="border-t border-[var(--border-hairline)] align-top hover:bg-[var(--bg-subtle)]/40 transition-colors">
        <td className="px-4 py-2.5 font-ledger text-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap">
          {san.maSan}
        </td>
        <td className="px-4 py-2.5 text-sm text-[var(--ink-primary)]">
          <p className="font-semibold">{san.tenSan}</p>
          <p className="text-xs text-[var(--ink-muted)]">
            {NHAN_MON[san.loaiMon]} · Sức chứa: <span className="font-ledger">{san.sucChua}</span>{" "}
            người · Đệm VS: <span className="font-ledger">{san.demVeSinhPhut}</span> phút
          </p>
          <p className="text-xs text-[var(--ink-muted)]">Vị trí: {san.viTri}</p>
          {san.ghiChu ? (
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">Ghi chú: {san.ghiChu}</p>
          ) : null}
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
        <td className="px-4 py-2.5 text-sm whitespace-nowrap">
          <StatusBadge tone={BADGE_TONE_TRANG_THAI[san.trangThai]} dot>
            {NHAN_TRANG_THAI_SAN[san.trangThai]}
          </StatusBadge>
        </td>
        <td className="px-4 py-2.5 text-sm">
          <form action={statusAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="san_id" value={san.id} />
            <Select
              name="trang_thai"
              controlSize="sm"
              defaultValue={san.trangThai}
              aria-label={`Đổi trạng thái ${san.maSan}`}
              className="w-auto font-medium"
            >
              {TRANG_THAI_SAN.map((tt) => (
                <option key={tt} value={tt}>
                  {NHAN_TRANG_THAI_SAN[tt]}
                </option>
              ))}
            </Select>
            <button
              type="submit"
              disabled={statusPending}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              {statusPending ? "Đang lưu…" : "Đổi trạng thái"}
            </button>
          </form>
        </td>
        <td className="px-4 py-2.5 text-sm whitespace-nowrap">
          <button
            type="button"
            onClick={() => setDangSua((prev) => !prev)}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            {dangSua ? "Đóng" : "Sửa"}
          </button>
        </td>
      </tr>

      {dangSua ? (
        <tr className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
          <td colSpan={5} className="px-4 py-4">
            <form action={editAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input type="hidden" name="san_id" value={san.id} />

              <div>
                <FieldLabel className="sm:text-xs">Mã sân</FieldLabel>
                <Input
                  name="ma_san"
                  type="text"
                  controlSize="sm"
                  mono
                  required
                  defaultValue={san.maSan}
                  className="mt-1"
                />
              </div>

              <div>
                <FieldLabel className="sm:text-xs">Tên sân</FieldLabel>
                <Input
                  name="ten_san"
                  type="text"
                  controlSize="sm"
                  required
                  defaultValue={san.tenSan}
                  className="mt-1"
                />
              </div>

              <div>
                <FieldLabel className="sm:text-xs">Loại môn</FieldLabel>
                <Select
                  name="loai_mon"
                  controlSize="sm"
                  defaultValue={san.loaiMon}
                  className="mt-1"
                >
                  {LOAI_MON_THE_THAO.map((mon) => (
                    <option key={mon} value={mon}>
                      {NHAN_MON[mon]}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <FieldLabel className="sm:text-xs">Sức chứa</FieldLabel>
                <Input
                  name="suc_chua"
                  type="number"
                  controlSize="sm"
                  mono
                  min={1}
                  max={100}
                  required
                  defaultValue={san.sucChua}
                  className="mt-1"
                />
              </div>

              <div>
                <FieldLabel className="sm:text-xs">Vị trí</FieldLabel>
                <Input
                  name="vi_tri"
                  type="text"
                  controlSize="sm"
                  required
                  defaultValue={san.viTri}
                  className="mt-1"
                />
              </div>

              <div>
                <FieldLabel className="sm:text-xs">Trạng thái</FieldLabel>
                <Select
                  name="trang_thai"
                  controlSize="sm"
                  defaultValue={san.trangThai}
                  className="mt-1"
                >
                  {TRANG_THAI_SAN.map((tt) => (
                    <option key={tt} value={tt}>
                      {NHAN_TRANG_THAI_SAN[tt]}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <FieldLabel className="sm:text-xs">Đệm vệ sinh (phút)</FieldLabel>
                <Input
                  name="dem_ve_sinh_phut"
                  type="number"
                  controlSize="sm"
                  mono
                  min={0}
                  max={120}
                  defaultValue={san.demVeSinhPhut}
                  className="mt-1"
                />
              </div>

              <div>
                <FieldLabel className="sm:text-xs">URL ảnh (tùy chọn)</FieldLabel>
                <Input
                  name="anh_url"
                  type="text"
                  controlSize="sm"
                  defaultValue={san.anhUrl ?? ""}
                  placeholder="https://example.com/anh-san.jpg"
                  className="mt-1"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <FieldLabel className="sm:text-xs">Ghi chú</FieldLabel>
                <Input
                  name="ghi_chu"
                  type="text"
                  controlSize="sm"
                  defaultValue={san.ghiChu ?? ""}
                  placeholder="Thông tin bảo trì hoặc mô tả thêm"
                  className="mt-1"
                />
              </div>

              <div className="flex items-end justify-end">
                <button
                  type="submit"
                  disabled={editPending}
                  className={buttonClasses({ variant: "forest", size: "sm" })}
                >
                  {editPending ? "Đang lưu…" : "Lưu thay đổi"}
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
      <Panel className="overflow-hidden">
        <PanelHeader
          title="Thêm sân mới"
          description="Sân mới (trạng thái khác Bảo trì) sẽ hiển thị ngay trên trang công khai và lưới lịch đặt sân."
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
              <FieldLabel htmlFor="ma_san" className="sm:text-xs">
                Mã sân
              </FieldLabel>
              <Input
                id="ma_san"
                name="ma_san"
                type="text"
                mono
                required
                placeholder="CL-11"
                className="mt-1"
              />
            </div>

            <div>
              <FieldLabel htmlFor="ten_san" className="sm:text-xs">
                Tên sân
              </FieldLabel>
              <Input
                id="ten_san"
                name="ten_san"
                type="text"
                required
                placeholder="Sân Cầu lông 11"
                className="mt-1"
              />
            </div>

            <div>
              <FieldLabel htmlFor="loai_mon" className="sm:text-xs">
                Loại môn
              </FieldLabel>
              <Select id="loai_mon" name="loai_mon" defaultValue="cau_long" className="mt-1">
                {LOAI_MON_THE_THAO.map((mon) => (
                  <option key={mon} value={mon}>
                    {NHAN_MON[mon]}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="suc_chua" className="sm:text-xs">
                Sức chứa
              </FieldLabel>
              <Input
                id="suc_chua"
                name="suc_chua"
                type="number"
                mono
                min={1}
                max={100}
                required
                defaultValue={4}
                className="mt-1"
              />
            </div>

            <div>
              <FieldLabel htmlFor="vi_tri" className="sm:text-xs">
                Vị trí
              </FieldLabel>
              <Input
                id="vi_tri"
                name="vi_tri"
                type="text"
                required
                placeholder="Nhà A - Tầng 2"
                className="mt-1"
              />
            </div>

            <div>
              <FieldLabel htmlFor="trang_thai" className="sm:text-xs">
                Trạng thái ban đầu
              </FieldLabel>
              <Select id="trang_thai" name="trang_thai" defaultValue="trong" className="mt-1">
                {TRANG_THAI_SAN.map((tt) => (
                  <option key={tt} value={tt}>
                    {NHAN_TRANG_THAI_SAN[tt]}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="dem_ve_sinh_phut" className="sm:text-xs">
                Đệm vệ sinh (phút)
              </FieldLabel>
              <Input
                id="dem_ve_sinh_phut"
                name="dem_ve_sinh_phut"
                type="number"
                mono
                min={0}
                max={120}
                defaultValue={0}
                className="mt-1"
              />
            </div>

            <div>
              <FieldLabel htmlFor="anh_url" className="sm:text-xs">
                URL ảnh (tùy chọn)
              </FieldLabel>
              <Input
                id="anh_url"
                name="anh_url"
                type="text"
                placeholder="/images/san-cl.jpg"
                className="mt-1"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <FieldLabel htmlFor="ghi_chu" className="sm:text-xs">
                Ghi chú (tùy chọn)
              </FieldLabel>
              <Input
                id="ghi_chu"
                name="ghi_chu"
                type="text"
                placeholder="Ghi chú vận hành hoặc bảo trì"
                className="mt-1"
              />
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
                {createPending ? "Đang thêm…" : "Thêm sân"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader
          title={`Danh sách sân (${danhSach.length})`}
          description="Sân ở trạng thái Bảo trì sẽ tự động bị từ chối khi khách hoặc lễ tân đặt mới."
        />

        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã sân
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thông tin sân
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Đổi trạng thái nhanh
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Chỉnh sửa
                </th>
              </tr>
            </thead>
            <tbody className="bg-[var(--bg-surface)]">
              {danhSach.map((san) => (
                <DongSan key={san.id} san={san} />
              ))}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-[var(--ink-muted)]">
                    Chưa có sân nào trong hệ thống.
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

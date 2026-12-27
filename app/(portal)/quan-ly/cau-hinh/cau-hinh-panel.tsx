"use client";

import { useActionState, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FieldError, FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import {
  DANH_MUC_THAM_SO,
  type DinhNghiaThamSo,
  NHAN_NHOM_THAM_SO,
  type NhomThamSo,
} from "@/domain/tham-so";
import { type KetQuaCapNhatThamSo, capNhatThamSoAction } from "./actions";

const THU_TU_NHOM: readonly NhomThamSo[] = [
  "dat_san",
  "huy_phat",
  "thanh_toan",
  "hoi_vien",
  "khau_hao",
];

const INITIAL_STATE: KetQuaCapNhatThamSo = {};

function DongThamSo({
  dinhNghia,
  giaTriHienTai,
  capNhatLuc,
}: {
  readonly dinhNghia: DinhNghiaThamSo;
  readonly giaTriHienTai: string;
  readonly capNhatLuc: string | null;
}) {
  const [state, formAction, isPending] = useActionState(capNhatThamSoAction, INITIAL_STATE);
  const [giaTri, setGiaTri] = useState(giaTriHienTai);
  const [prevGiaTri, setPrevGiaTri] = useState(giaTriHienTai);

  if (giaTriHienTai !== prevGiaTri) {
    setPrevGiaTri(giaTriHienTai);
    setGiaTri(giaTriHienTai);
  }

  const inputId = `tham-so-${dinhNghia.khoa}`;
  const errorId = `loi-${dinhNghia.khoa}`;
  const dangKhacMacDinh = giaTriHienTai !== dinhNghia.macDinh;
  const daThayDoi = giaTri.trim() !== giaTriHienTai;

  return (
    <form action={formAction} className="grid gap-3 py-4 sm:grid-cols-12 sm:items-start">
      <input type="hidden" name="khoa" value={dinhNghia.khoa} />

      <div className="min-w-0 space-y-1 sm:col-span-6">
        <div className="flex flex-wrap items-center gap-2">
          <FieldLabel htmlFor={inputId}>{dinhNghia.nhan}</FieldLabel>
          {dinhNghia.khoa === "cong_thanh_toan_dang_loi" && giaTriHienTai === "true" ? (
            <StatusBadge tone="amber">Đang mô phỏng lỗi</StatusBadge>
          ) : dangKhacMacDinh ? (
            <StatusBadge tone="emerald">Đã tùy chỉnh</StatusBadge>
          ) : null}
        </div>
        <p className="text-xs text-[var(--ink-secondary)]">{dinhNghia.moTa}</p>
        <p className="text-xs text-[var(--ink-muted)]">
          Mã: <span className="font-ledger">{dinhNghia.khoa}</span> · Mặc định:{" "}
          <span className="font-ledger">
            {dinhNghia.kieu === "boolean"
              ? dinhNghia.macDinh === "true"
                ? "Bật"
                : "Tắt"
              : `${dinhNghia.macDinh}${dinhNghia.donVi ? ` ${dinhNghia.donVi}` : ""}`}
          </span>
          {capNhatLuc ? ` · Sửa lần cuối: ${capNhatLuc}` : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:col-span-6 sm:justify-end">
        <div className="min-w-0 flex-1 sm:max-w-52">
          {dinhNghia.kieu === "boolean" ? (
            <Select
              id={inputId}
              name="gia_tri"
              controlSize="sm"
              value={giaTri}
              disabled={isPending}
              invalid={Boolean(state.error)}
              aria-describedby={state.error ? errorId : undefined}
              onChange={(e) => setGiaTri(e.target.value)}
            >
              <option value="false">Tắt (hoạt động bình thường)</option>
              <option value="true">Bật (mô phỏng sự cố cổng)</option>
            </Select>
          ) : dinhNghia.giaTriChoPhep ? (
            <Select
              id={inputId}
              name="gia_tri"
              controlSize="sm"
              mono
              value={giaTri}
              disabled={isPending}
              invalid={Boolean(state.error)}
              aria-describedby={state.error ? errorId : undefined}
              onChange={(e) => setGiaTri(e.target.value)}
            >
              {dinhNghia.giaTriChoPhep.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} {dinhNghia.donVi ?? ""}
                </option>
              ))}
            </Select>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                id={inputId}
                name="gia_tri"
                type={dinhNghia.kieu === "integer" ? "number" : "text"}
                inputMode={dinhNghia.kieu === "integer" ? "numeric" : undefined}
                min={dinhNghia.min}
                max={dinhNghia.max}
                step={dinhNghia.kieu === "integer" ? 1 : undefined}
                maxLength={dinhNghia.kieu === "text" ? 64 : undefined}
                controlSize="sm"
                mono
                value={giaTri}
                disabled={isPending}
                invalid={Boolean(state.error)}
                aria-describedby={state.error ? errorId : undefined}
                onChange={(e) => setGiaTri(e.target.value)}
              />
              {dinhNghia.donVi ? (
                <span className="shrink-0 text-xs font-medium text-[var(--ink-muted)]">
                  {dinhNghia.donVi}
                </span>
              ) : null}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending || !daThayDoi}
          className={buttonClasses({ variant: "forest", size: "sm" })}
        >
          {isPending ? "Đang lưu…" : "Lưu"}
        </button>
      </div>

      <div className="sm:col-span-12" aria-live="polite">
        <FieldError id={errorId}>{state.error}</FieldError>
        {state.success ? (
          <p className="mt-1 text-xs font-medium text-[var(--emerald-ink)]">{state.success}</p>
        ) : null}
      </div>
    </form>
  );
}

export interface MucThamSoHienThi {
  readonly khoa: string;
  readonly giaTri: string;
  readonly capNhatLuc: string | null;
}

export function CauHinhPanel({ danhSach }: { readonly danhSach: readonly MucThamSoHienThi[] }) {
  const banDo = new Map(danhSach.map((item) => [item.khoa, item]));

  return (
    <div className="space-y-6">
      {THU_TU_NHOM.map((nhom) => {
        const info = NHAN_NHOM_THAM_SO[nhom];
        const cacMuc = DANH_MUC_THAM_SO.filter((d) => d.nhom === nhom);
        return (
          <Panel key={nhom} className="overflow-hidden">
            <PanelHeader title={info.tieuDe} description={info.moTa} />
            <div className="divide-y divide-[var(--border-hairline)] px-5">
              {cacMuc.map((dinhNghia) => {
                const hienCo = banDo.get(dinhNghia.khoa);
                return (
                  <DongThamSo
                    key={dinhNghia.khoa}
                    dinhNghia={dinhNghia}
                    giaTriHienTai={hienCo?.giaTri ?? dinhNghia.macDinh}
                    capNhatLuc={hienCo?.capNhatLuc ?? null}
                  />
                );
              })}
            </div>
          </Panel>
        );
      })}
    </div>
  );
}

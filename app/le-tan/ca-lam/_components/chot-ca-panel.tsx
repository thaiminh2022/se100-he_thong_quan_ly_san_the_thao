"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import type { CaLamRow, NhanVienOption } from "./types";

interface ChotCaPanelProps {
  readonly caDangMo: CaLamRow;
  readonly duKienCaMo: {
    readonly tienMat: number;
    readonly pos: number;
    readonly qr: number;
    readonly hoan: number;
  };
  readonly danhSachNhanVien: readonly NhanVienOption[];
  readonly isPending: boolean;
  readonly onSubmit: (payload: {
    readonly caLamId: string;
    readonly thucTeTienMat: number;
    readonly thucTePos: number;
    readonly thucTeQr: number;
    readonly lyDoChenhLech: string;
    readonly nguoiPhuTrachId: string;
    readonly ghiChu: string;
  }) => void;
}

export function ChotCaPanel({
  caDangMo,
  duKienCaMo,
  danhSachNhanVien,
  isPending,
  onSubmit,
}: ChotCaPanelProps) {
  const tongTienMatDuKien = caDangMo.tien_mat_dau_ca + duKienCaMo.tienMat;
  const [thucTeTienMat, setThucTeTienMat] = useState(tongTienMatDuKien);
  const [thucTePos, setThucTePos] = useState(duKienCaMo.pos);
  const [thucTeQr, setThucTeQr] = useState(duKienCaMo.qr);
  const [lyDoChenhLech, setLyDoChenhLech] = useState("");
  const [nguoiPhuTrachId, setNguoiPhuTrachId] = useState(caDangMo.nhan_vien_id);
  const [ghiChuChotCa, setGhiChuChotCa] = useState("");

  const lechTienMat = thucTeTienMat - tongTienMatDuKien;
  const lechPos = thucTePos - duKienCaMo.pos;
  const lechQr = thucTeQr - duKienCaMo.qr;
  const coChenhLech = lechTienMat !== 0 || lechPos !== 0 || lechQr !== 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      caLamId: caDangMo.id,
      thucTeTienMat,
      thucTePos,
      thucTeQr,
      lyDoChenhLech,
      nguoiPhuTrachId,
      ghiChu: ghiChuChotCa,
    });
  }

  return (
    <Panel className="overflow-hidden border-[var(--emerald-line)]">
      <PanelHeader
        tone="forest"
        title={`${caDangMo.ma_ca} · Mở lúc ${dinhDangNgayGioVN(caDangMo.thoi_diem_mo)}`}
        description="Ca đang mở"
        action={
          <StatusBadge tone="emerald" dot>
            Đang hoạt động
          </StatusBadge>
        }
      />
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
            <p className="text-xs text-[var(--ink-muted)]">Tiền mặt đầu ca</p>
            <p className="mt-1 font-ledger font-bold text-[var(--ink-primary)]">
              {dinhDangTienVnd(caDangMo.tien_mat_dau_ca)}
            </p>
          </div>
          <div className="border-l-2 border-[var(--emerald-line)] bg-[var(--emerald-tint)] p-3">
            <p className="text-xs text-[var(--emerald-ink)]">Dự kiến tiền mặt trong két</p>
            <p className="mt-1 font-ledger font-bold text-[var(--emerald-ink)]">
              {dinhDangTienVnd(tongTienMatDuKien)}
            </p>
          </div>
          <div className="border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
            <p className="text-xs text-[var(--ink-muted)]">Dự kiến POS</p>
            <p className="mt-1 font-ledger font-bold text-[var(--ink-primary)]">
              {dinhDangTienVnd(duKienCaMo.pos)}
            </p>
          </div>
          <div className="border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
            <p className="text-xs text-[var(--ink-muted)]">Dự kiến QR tĩnh</p>
            <p className="mt-1 font-ledger font-bold text-[var(--ink-primary)]">
              {dinhDangTienVnd(duKienCaMo.qr)}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 border-t border-[var(--border-hairline)] pt-4"
        >
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">Chốt ca &amp; Đối soát</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel htmlFor="thucTeTienMat" className="sm:text-xs">
                Thực tế tiền mặt kiểm đếm (VNĐ)
              </FieldLabel>
              <Input
                id="thucTeTienMat"
                type="number"
                min={0}
                mono
                value={thucTeTienMat}
                onChange={(e) => setThucTeTienMat(Number(e.target.value))}
                required
                className="mt-1"
              />
              <p className="mt-1 font-ledger text-xs text-[var(--ink-muted)]">
                Chênh lệch: {dinhDangTienVnd(lechTienMat)}
              </p>
            </div>
            <div>
              <FieldLabel htmlFor="thucTePos" className="sm:text-xs">
                Thực tế POS (VNĐ)
              </FieldLabel>
              <Input
                id="thucTePos"
                type="number"
                min={0}
                mono
                value={thucTePos}
                onChange={(e) => setThucTePos(Number(e.target.value))}
                required
                className="mt-1"
              />
              <p className="mt-1 font-ledger text-xs text-[var(--ink-muted)]">
                Chênh lệch: {dinhDangTienVnd(lechPos)}
              </p>
            </div>
            <div>
              <FieldLabel htmlFor="thucTeQr" className="sm:text-xs">
                Thực tế QR tĩnh (VNĐ)
              </FieldLabel>
              <Input
                id="thucTeQr"
                type="number"
                min={0}
                mono
                value={thucTeQr}
                onChange={(e) => setThucTeQr(Number(e.target.value))}
                required
                className="mt-1"
              />
              <p className="mt-1 font-ledger text-xs text-[var(--ink-muted)]">
                Chênh lệch: {dinhDangTienVnd(lechQr)}
              </p>
            </div>
          </div>

          {coChenhLech ? (
            <div className="grid grid-cols-1 gap-4 rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-4 sm:grid-cols-2">
              <div>
                <FieldLabel
                  htmlFor="lyDoChenhLech"
                  className="text-[var(--status-amber)]! sm:text-xs"
                >
                  Lý do chênh lệch (bắt buộc)
                </FieldLabel>
                <Input
                  id="lyDoChenhLech"
                  type="text"
                  value={lyDoChenhLech}
                  onChange={(e) => setLyDoChenhLech(e.target.value)}
                  required
                  placeholder="Ghi rõ nguyên nhân lệch tiền"
                  className="mt-1 border-[var(--status-amber-line)]!"
                />
              </div>
              <div>
                <FieldLabel
                  htmlFor="nguoiPhuTrachId"
                  className="text-[var(--status-amber)]! sm:text-xs"
                >
                  Người phụ trách (bắt buộc)
                </FieldLabel>
                <Select
                  id="nguoiPhuTrachId"
                  value={nguoiPhuTrachId}
                  onChange={(e) => setNguoiPhuTrachId(e.target.value)}
                  required
                  className="mt-1 border-[var(--status-amber-line)]!"
                >
                  <option value="">-- Chọn nhân viên --</option>
                  {danhSachNhanVien.map((nv) => (
                    <option key={nv.id} value={nv.id}>
                      {nv.ma_nhan_vien} – {nv.ho_ten}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          ) : null}

          <div>
            <FieldLabel htmlFor="ghiChuChotCa" className="sm:text-xs">
              Ghi chú chốt ca
            </FieldLabel>
            <Input
              id="ghiChuChotCa"
              type="text"
              value={ghiChuChotCa}
              onChange={(e) => setGhiChuChotCa(e.target.value)}
              className="mt-1"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "forest", size: "md" })}
            >
              {isPending ? "Đang chốt ca…" : "Xác nhận chốt ca"}
            </button>
          </div>
        </form>
      </div>
    </Panel>
  );
}

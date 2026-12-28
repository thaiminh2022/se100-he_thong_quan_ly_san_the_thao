"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { ListSearchBar, khopTuKhoa } from "@/components/ui/list-search-bar";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { ToastNotice, type ToastMessage } from "@/components/ui/toast";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import {
  duyetYeuCauHoanTienAction,
  taoYeuCauHoanTienAction,
  xacNhanDaHoanTienAction,
} from "@/lib/hoan-tien/actions";
import { nhanTrangThaiLuotDat } from "@/lib/ui/status-labels";

export interface YeuCauHoanTienRow {
  readonly id: string;
  readonly ma_yeu_cau: string;
  readonly luot_dat_id: string;
  readonly so_tien: number;
  readonly ly_do: string;
  readonly nguon_goc: string;
  readonly trang_thai: "cho_duyet" | "da_duyet" | "da_hoan" | "tu_choi";
  readonly ly_do_tu_choi: string | null;
  readonly chung_tu_xac_nhan: string | null;
  readonly created_at: string;
  readonly luot_dat?: { readonly ma_dat: string } | null;
  readonly nguoi_yeu_cau?: { readonly ho_ten: string } | null;
  readonly nguoi_duyet?: { readonly ho_ten: string } | null;
}

export interface LuotDatHoanOption {
  readonly id: string;
  readonly ma_dat: string;
  readonly trang_thai: string;
}

interface HoanTienPanelProps {
  readonly vaiTro: VaiTroNhanVien;
  readonly danhSach: readonly YeuCauHoanTienRow[];
  readonly cacLuotDat: readonly LuotDatHoanOption[];
}

const NHAN_TRANG_THAI: Record<
  YeuCauHoanTienRow["trang_thai"],
  { readonly label: string; readonly tone: BadgeTone }
> = {
  cho_duyet: { label: "Chờ duyệt", tone: "amber" },
  da_duyet: { label: "Đã duyệt (chờ chi)", tone: "cobalt" },
  da_hoan: { label: "Đã hoàn", tone: "emerald" },
  tu_choi: { label: "Từ chối", tone: "crimson" },
};

export function HoanTienPanel({ vaiTro, danhSach, cacLuotDat }: HoanTienPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [xacNhan, setXacNhan] = useState<
    | { loai: "duyet" | "tu_choi"; yc: YeuCauHoanTienRow }
    | { loai: "xac_nhan_hoan"; yc: YeuCauHoanTienRow }
    | null
  >(null);

  const [luotDatId, setLuotDatId] = useState(cacLuotDat[0]?.id ?? "");
  const [soTien, setSoTien] = useState(50000);
  const [lyDo, setLyDo] = useState("");
  const [chungTuMap, setChungTuMap] = useState<Record<string, string>>({});
  const [tuKhoa, setTuKhoa] = useState("");
  const [locTrangThai, setLocTrangThai] = useState("tat_ca");

  const laChu = vaiTro === "chu_trung_tam";

  const danhSachLoc = danhSach.filter((yc) => {
    if (locTrangThai !== "tat_ca" && yc.trang_thai !== locTrangThai) return false;
    return khopTuKhoa(
      tuKhoa,
      yc.ma_yeu_cau,
      yc.luot_dat?.ma_dat,
      yc.ly_do,
      yc.nguoi_yeu_cau?.ho_ten,
      yc.nguoi_duyet?.ho_ten,
      yc.chung_tu_xac_nhan,
    );
  });

  function handleTao(e: React.FormEvent) {
    e.preventDefault();
    if (!luotDatId) return;
    startTransition(async () => {
      const kq = await taoYeuCauHoanTienAction({
        luotDatId,
        soTien,
        lyDo,
        nguonGoc: "dieu_chinh",
      });
      if (!kq.ok) {
        setToast({ ok: false, msg: kq.thongBao });
        return;
      }
      setToast({
        ok: true,
        msg: `Đã tạo yêu cầu hoàn tiền ${String(kq.duLieu["ma_yeu_cau"] ?? "")}.`,
      });
      setLyDo("");
    });
  }

  function handleDuyet(id: string, chapThuan: boolean) {
    setXacNhan(null);
    startTransition(async () => {
      const kq = await duyetYeuCauHoanTienAction({
        yeuCauId: id,
        chapThuan,
        lyDoTuChoi: chapThuan ? undefined : "Không đủ điều kiện hoàn tiền",
      });
      if (!kq.ok) {
        setToast({ ok: false, msg: kq.thongBao });
        return;
      }
      setToast({
        ok: true,
        msg: chapThuan ? "Đã phê duyệt yêu cầu hoàn tiền." : "Đã từ chối yêu cầu.",
      });
    });
  }

  function handleXacNhanHoan(id: string) {
    setXacNhan(null);
    const chungTu = chungTuMap[id] ?? "";
    startTransition(async () => {
      const kq = await xacNhanDaHoanTienAction({
        yeuCauId: id,
        chungTuXacNhan: chungTu,
        phuongThuc: "qr_tinh_gia_lap",
      });
      if (!kq.ok) {
        setToast({ ok: false, msg: kq.thongBao });
        return;
      }
      setToast({
        ok: true,
        msg: "Đã ghi nhận giao dịch hoàn tiền bất biến và đánh dấu Đã hoàn.",
      });
    });
  }

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelHeader title="Tạo yêu cầu hoàn tiền mới" />
        <form onSubmit={handleTao} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <div>
            <FieldLabel htmlFor="luotDatId" className="sm:text-xs">
              Lượt đặt
            </FieldLabel>
            <Select
              id="luotDatId"
              value={luotDatId}
              onChange={(e) => setLuotDatId(e.target.value)}
              className="mt-1"
            >
              {cacLuotDat.map((ld) => (
                <option key={ld.id} value={ld.id}>
                  {ld.ma_dat} ({nhanTrangThaiLuotDat(ld.trang_thai).label})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="soTienHoan" className="sm:text-xs">
              Số tiền đề nghị hoàn (VNĐ)
            </FieldLabel>
            <Input
              id="soTienHoan"
              type="number"
              mono
              min={1000}
              step={1000}
              value={soTien}
              onChange={(e) => setSoTien(Number(e.target.value))}
              required
              className="mt-1"
            />
          </div>
          <div>
            <FieldLabel htmlFor="lyDoHoan" className="sm:text-xs">
              Lý do hoàn tiền
            </FieldLabel>
            <Input
              id="lyDoHoan"
              type="text"
              value={lyDo}
              onChange={(e) => setLyDo(e.target.value)}
              required
              placeholder="Ví dụ: Thu dư / hủy hợp lệ"
              className="mt-1"
            />
          </div>
          <div className="flex justify-end sm:col-span-3">
            <button
              type="submit"
              disabled={isPending || cacLuotDat.length === 0}
              className={buttonClasses({ variant: "forest", size: "md" })}
            >
              Gửi yêu cầu hoàn tiền
            </button>
          </div>
        </form>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title="Danh sách yêu cầu hoàn tiền" />
        <ListSearchBar
          tuKhoa={tuKhoa}
          onChangeTuKhoa={setTuKhoa}
          placeholder="Tìm theo mã yêu cầu, mã đặt sân, lý do, chứng từ…"
          ariaLabel="Tìm yêu cầu hoàn tiền"
          boLoc={locTrangThai}
          onChangeBoLoc={setLocTrangThai}
          cacTuyChonLoc={[
            { value: "tat_ca", label: "Tất cả trạng thái" },
            { value: "cho_duyet", label: "Chờ duyệt" },
            { value: "da_duyet", label: "Đã duyệt (chờ chi)" },
            { value: "da_hoan", label: "Đã hoàn" },
            { value: "tu_choi", label: "Từ chối" },
          ]}
          soKetQua={danhSachLoc.length}
          tongSo={danhSach.length}
        />
        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã yêu cầu &amp; Lượt đặt
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Số tiền
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Lý do
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Người duyệt / Chứng từ
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Thao tác (Chủ)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {danhSachLoc.map((yc) => {
                const tt = NHAN_TRANG_THAI[yc.trang_thai];
                return (
                  <tr key={yc.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                    <td className="px-4 py-2.5">
                      <p className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                        {yc.ma_yeu_cau}
                      </p>
                      {yc.luot_dat ? (
                        <Link
                          href={`/dat-san/${encodeURIComponent(yc.luot_dat.ma_dat)}`}
                          className="font-ledger text-xs text-[var(--emerald-ink)] hover:underline"
                        >
                          {yc.luot_dat.ma_dat}
                        </Link>
                      ) : null}
                      <p className="font-ledger text-xs text-[var(--ink-muted)]">
                        {dinhDangNgayGioVN(yc.created_at)}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger font-bold text-[var(--ink-primary)] whitespace-nowrap">
                      {dinhDangTienVnd(yc.so_tien)}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)] max-w-xs">
                      {yc.ly_do}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone={tt.tone} dot>
                        {tt.label}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                      {yc.nguoi_duyet ? <p>Duyệt: {yc.nguoi_duyet.ho_ten}</p> : null}
                      {yc.chung_tu_xac_nhan ? (
                        <p className="font-ledger text-[var(--emerald-ink)]">
                          CT: {yc.chung_tu_xac_nhan}
                        </p>
                      ) : null}
                      {yc.ly_do_tu_choi ? (
                        <p className="text-[var(--status-crimson)]">Từ chối: {yc.ly_do_tu_choi}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {laChu && yc.trang_thai === "cho_duyet" ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setXacNhan({ loai: "duyet", yc })}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Duyệt
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setXacNhan({ loai: "tu_choi", yc })}
                            className={buttonClasses({ variant: "danger", size: "sm" })}
                          >
                            Từ chối
                          </button>
                        </div>
                      ) : null}
                      {laChu && yc.trang_thai === "da_duyet" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Input
                            type="text"
                            controlSize="sm"
                            mono
                            aria-label={`Mã chứng từ cho ${yc.ma_yeu_cau}`}
                            value={chungTuMap[yc.id] ?? ""}
                            onChange={(e) =>
                              setChungTuMap((prev) => ({ ...prev, [yc.id]: e.target.value }))
                            }
                            placeholder="Mã chứng từ / UNC"
                            className="w-36"
                          />
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setXacNhan({ loai: "xac_nhan_hoan", yc })}
                            className={buttonClasses({ variant: "forest", size: "sm" })}
                          >
                            Xác nhận Đã hoàn
                          </button>
                        </div>
                      ) : null}
                      {!laChu && yc.trang_thai === "cho_duyet" ? (
                        <span className="text-xs text-[var(--ink-muted)]">Chờ Chủ duyệt</span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                    Chưa có yêu cầu hoàn tiền nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      <ToastNotice thongBao={toast} onClose={() => setToast(null)} />

      <ConfirmDialog
        open={Boolean(xacNhan)}
        title={
          xacNhan?.loai === "tu_choi"
            ? "Từ chối yêu cầu hoàn tiền?"
            : xacNhan?.loai === "xac_nhan_hoan"
              ? "Xác nhận đã chi hoàn tiền?"
              : "Phê duyệt yêu cầu hoàn tiền?"
        }
        description={
          xacNhan
            ? xacNhan.loai === "tu_choi"
              ? `Từ chối yêu cầu ${xacNhan.yc.ma_yeu_cau} (${dinhDangTienVnd(xacNhan.yc.so_tien)})? Thao tác này không thể hoàn tác.`
              : xacNhan.loai === "xac_nhan_hoan"
                ? `Ghi nhận giao dịch hoàn tiền ${dinhDangTienVnd(xacNhan.yc.so_tien)} cho ${xacNhan.yc.ma_yeu_cau} vào sổ cái thanh toán (không thể xóa/sửa)?`
                : `Phê duyệt yêu cầu hoàn tiền ${xacNhan.yc.ma_yeu_cau} với số tiền ${dinhDangTienVnd(xacNhan.yc.so_tien)}?`
            : ""
        }
        confirmLabel={
          xacNhan?.loai === "tu_choi"
            ? "Xác nhận từ chối"
            : xacNhan?.loai === "xac_nhan_hoan"
              ? "Xác nhận đã hoàn"
              : "Xác nhận duyệt"
        }
        tone={xacNhan?.loai === "tu_choi" ? "danger" : "primary"}
        isPending={isPending}
        onCancel={() => setXacNhan(null)}
        onConfirm={() => {
          if (!xacNhan) return;
          if (xacNhan.loai === "duyet") handleDuyet(xacNhan.yc.id, true);
          else if (xacNhan.loai === "tu_choi") handleDuyet(xacNhan.yc.id, false);
          else handleXacNhanHoan(xacNhan.yc.id);
        }}
      />
    </div>
  );
}

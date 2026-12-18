"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import {
  duyetYeuCauHoanTienAction,
  taoYeuCauHoanTienAction,
  xacNhanDaHoanTienAction,
} from "@/lib/hoan-tien/actions";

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
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const [luotDatId, setLuotDatId] = useState(cacLuotDat[0]?.id ?? "");
  const [soTien, setSoTien] = useState(50000);
  const [lyDo, setLyDo] = useState("");
  const [chungTuMap, setChungTuMap] = useState<Record<string, string>>({});

  const laChu = vaiTro === "chu_trung_tam";

  function handleTao(e: React.FormEvent) {
    e.preventDefault();
    if (!luotDatId) return;
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await taoYeuCauHoanTienAction({
        luotDatId,
        soTien,
        lyDo,
        nguonGoc: "dieu_chinh",
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã tạo yêu cầu hoàn tiền ${String(kq.duLieu["ma_yeu_cau"] ?? "")}.`);
      setLyDo("");
      router.refresh();
    });
  }

  function handleDuyet(id: string, chapThuan: boolean) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await duyetYeuCauHoanTienAction({
        yeuCauId: id,
        chapThuan,
        lyDoTuChoi: chapThuan ? undefined : "Không đủ điều kiện hoàn tiền",
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(chapThuan ? "Đã phê duyệt yêu cầu hoàn tiền." : "Đã từ chối yêu cầu.");
      router.refresh();
    });
  }

  function handleXacNhanHoan(id: string) {
    setLoi(null);
    setThongBao(null);
    const chungTu = chungTuMap[id] ?? "";
    startTransition(async () => {
      const kq = await xacNhanDaHoanTienAction({
        yeuCauId: id,
        chungTuXacNhan: chungTu,
        phuongThuc: "qr_tinh_gia_lap",
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã ghi nhận giao dịch hoàn tiền bất biến và đánh dấu Đã hoàn.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {loi ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
        >
          {loi}
        </div>
      ) : null}
      {thongBao ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)]">
          {thongBao}
        </div>
      ) : null}

      <Panel className="overflow-hidden">
        <PanelHeader title="Tạo yêu cầu hoàn tiền mới (D4)" />
        <form onSubmit={handleTao} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="luotDatId"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Lượt đặt
            </label>
            <select
              id="luotDatId"
              value={luotDatId}
              onChange={(e) => setLuotDatId(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {cacLuotDat.map((ld) => (
                <option key={ld.id} value={ld.id}>
                  {ld.ma_dat} ({ld.trang_thai})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="soTienHoan"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Số tiền đề nghị hoàn (VNĐ)
            </label>
            <input
              id="soTienHoan"
              type="number"
              min={1000}
              step={1000}
              value={soTien}
              onChange={(e) => setSoTien(Number(e.target.value))}
              required
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="lyDoHoan"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Lý do hoàn tiền
            </label>
            <input
              id="lyDoHoan"
              type="text"
              value={lyDo}
              onChange={(e) => setLyDo(e.target.value)}
              required
              placeholder="Ví dụ: Thu dư / hủy hợp lệ"
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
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
        <div className="overflow-x-auto">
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
              {danhSach.map((yc) => {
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
                      <p className="font-ledger text-[11px] text-[var(--ink-muted)]">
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
                            onClick={() => handleDuyet(yc.id, true)}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Duyệt
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDuyet(yc.id, false)}
                            className={buttonClasses({ variant: "danger", size: "sm" })}
                          >
                            Từ chối
                          </button>
                        </div>
                      ) : null}
                      {laChu && yc.trang_thai === "da_duyet" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="text"
                            value={chungTuMap[yc.id] ?? ""}
                            onChange={(e) =>
                              setChungTuMap((prev) => ({ ...prev, [yc.id]: e.target.value }))
                            }
                            placeholder="Mã chứng từ / UNC"
                            className="w-32 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                          />
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleXacNhanHoan(yc.id)}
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
    </div>
  );
}

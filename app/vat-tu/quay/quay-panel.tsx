"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { dinhDangGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { banHangGanLuotDatAction, choThueDungCuAction } from "@/lib/hoa-don/actions";
import { nhanTrangThaiLuotDat } from "@/lib/ui/status-labels";

export interface LuotDatQuay {
  readonly luot_dat_id: string;
  readonly ma_dat: string;
  readonly ma_san: string;
  readonly ten_san: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly trang_thai: string;
}

export interface HangQuay {
  readonly id: string;
  readonly ten_hang: string;
  readonly loai: "ban_dut" | "cho_thue";
  readonly don_vi: string;
  readonly so_luong_kha_dung: number;
  readonly gia_ban: number;
  readonly gia_thue: number;
}

const oNhap =
  "w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]";

export function QuayPanel({
  luotDat,
  hang,
}: {
  readonly luotDat: readonly LuotDatQuay[];
  readonly hang: readonly HangQuay[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [chonId, setChonId] = useState(luotDat[0]?.luot_dat_id ?? "");
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const hangBan = hang.filter((h) => h.loai === "ban_dut");
  const hangThue = hang.filter((h) => h.loai === "cho_thue");
  const [fbId, setFbId] = useState(hangBan[0]?.id ?? "");
  const [fbSoLuong, setFbSoLuong] = useState(1);
  const [thueId, setThueId] = useState(hangThue[0]?.id ?? "");
  const [thueSoLuong, setThueSoLuong] = useState(1);

  const luotChon = luotDat.find((l) => l.luot_dat_id === chonId) ?? null;

  function ghiNhan(
    loai: "ban" | "thue",
    hangHoaId: string,
    soLuong: number,
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();
    if (!luotChon || !hangHoaId) return;
    const ten = hang.find((h) => h.id === hangHoaId)?.ten_hang ?? "";
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const input = {
        luotDatId: luotChon.luot_dat_id,
        maDat: luotChon.ma_dat,
        hangHoaId,
        soLuong,
      };
      const kq =
        loai === "ban" ? await banHangGanLuotDatAction(input) : await choThueDungCuAction(input);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(
        `${loai === "ban" ? "Đã bán" : "Đã cho thuê"} ${soLuong} × ${ten} cho lượt ${luotChon.ma_dat}.`,
      );
      router.refresh();
    });
  }

  if (luotDat.length === 0) {
    return (
      <Panel className="p-6 text-sm text-[var(--ink-secondary)]">
        Hôm nay chưa có lượt đặt nào đã xác nhận hoặc đang chơi để gắn món bán hay phiếu thuê.
      </Panel>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <Panel className="p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--ink-primary)]">Lượt đặt hôm nay</h2>
        <ul className="space-y-2">
          {luotDat.map((l) => {
            const tt = nhanTrangThaiLuotDat(l.trang_thai);
            const dangChon = l.luot_dat_id === chonId;
            return (
              <li key={l.luot_dat_id}>
                <button
                  type="button"
                  data-testid={`luot-dat-${l.ma_dat}`}
                  aria-pressed={dangChon}
                  onClick={() => setChonId(l.luot_dat_id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-control)] border px-3 py-2 text-left text-sm transition-colors ${
                    dangChon
                      ? "border-[var(--forest-primary)] bg-[var(--emerald-tint)]"
                      : "border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span>
                    <span className="font-ledger font-semibold text-[var(--ink-primary)]">
                      {l.ma_san}
                    </span>{" "}
                    <span className="font-ledger text-[var(--ink-secondary)]">
                      {dinhDangGioVN(l.bat_dau)}–{dinhDangGioVN(l.ket_thuc)}
                    </span>
                    <span className="block font-ledger text-xs text-[var(--ink-muted)]">
                      {l.ma_dat}
                    </span>
                  </span>
                  <StatusBadge tone={tt.tone}>{tt.label}</StatusBadge>
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>

      <div className="space-y-4">
        {luotChon ? (
          <p className="text-sm text-[var(--ink-secondary)]">
            Đang ghi cho lượt{" "}
            <span className="font-ledger font-semibold text-[var(--ink-primary)]">
              {luotChon.ma_dat}
            </span>{" "}
            · {luotChon.ma_san}
          </p>
        ) : null}
        {loi ? (
          <div
            role="alert"
            className="rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-3 text-sm text-[var(--status-crimson)]"
          >
            {loi}
          </div>
        ) : null}
        {thongBao ? (
          <div
            role="status"
            className="rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] p-3 text-sm text-[var(--emerald-ink)]"
          >
            {thongBao}
          </div>
        ) : null}

        <Panel className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">Bán nước / F&amp;B (E1)</h3>
          <form onSubmit={(e) => ghiNhan("ban", fbId, fbSoLuong, e)} className="space-y-3">
            <select
              aria-label="Mặt hàng"
              value={fbId}
              onChange={(e) => setFbId(e.target.value)}
              className={oNhap}
            >
              {hangBan.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.ten_hang} ({dinhDangTienVnd(h.gia_ban)} · còn {h.so_luong_kha_dung} {h.don_vi})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              aria-label="Số lượng bán"
              value={fbSoLuong}
              onChange={(e) => setFbSoLuong(Number(e.target.value))}
              className={`${oNhap} font-ledger`}
            />
            <button
              type="submit"
              disabled={isPending || hangBan.length === 0}
              className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
            >
              Thêm vào hóa đơn
            </button>
          </form>
        </Panel>

        <Panel className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">Cho thuê dụng cụ (E2)</h3>
          <form onSubmit={(e) => ghiNhan("thue", thueId, thueSoLuong, e)} className="space-y-3">
            <select
              aria-label="Dụng cụ"
              value={thueId}
              onChange={(e) => setThueId(e.target.value)}
              className={oNhap}
            >
              {hangThue.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.ten_hang} (thuê {dinhDangTienVnd(h.gia_thue)} · còn {h.so_luong_kha_dung}{" "}
                  {h.don_vi})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              aria-label="Số lượng thuê"
              value={thueSoLuong}
              onChange={(e) => setThueSoLuong(Number(e.target.value))}
              className={`${oNhap} font-ledger`}
            />
            <button
              type="submit"
              disabled={isPending || hangThue.length === 0}
              className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
            >
              Lập phiếu thuê
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

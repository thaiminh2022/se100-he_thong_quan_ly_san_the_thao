"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import {
  NHAN_MON,
  dinhDangNgayGioVN,
  dinhDangNgayVN,
  dinhDangTienVnd,
  type LoaiMon,
} from "@/lib/dat-san/types";
import { ganLichSanGiaiDauAction, taoGiaiDauAction } from "@/lib/giai-dau/actions";
import type { GiaiDauPublicItem } from "@/app/giai-dau/giai-dau-public-panel";

export interface SanGiaiDauOption {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
}

export interface LichGiaiDauItem {
  readonly id: string;
  readonly giai_dau_id: string;
  readonly san_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly ten_tran_dau: string;
}

export function GiaiDauManager({
  danhSachGiai,
  cacSan,
  danhSachLich,
  ngayMacDinh,
}: {
  readonly danhSachGiai: readonly GiaiDauPublicItem[];
  readonly cacSan: readonly SanGiaiDauOption[];
  readonly danhSachLich: readonly LichGiaiDauItem[];
  readonly ngayMacDinh: string;
}) {
  const router = useRouter();
  const [tenGiai, setTenGiai] = useState("");
  const [loaiMon, setLoaiMon] = useState<LoaiMon>("cau_long");
  const [ngayBatDau, setNgayBatDau] = useState(ngayMacDinh);
  const [ngayKetThuc, setNgayKetThuc] = useState(ngayMacDinh);
  const [lePhi, setLePhi] = useState(200000);
  const [soLuongToiDa, setSoLuongToiDa] = useState(16);
  const [moTa, setMoTa] = useState("");

  const [lichGiaiId, setLichGiaiId] = useState(danhSachGiai[0]?.id ?? "");
  const [lichSanId, setLichSanId] = useState(cacSan[0]?.id ?? "");
  const [lichNgay, setLichNgay] = useState(ngayMacDinh);
  const [lichGioBd, setLichGioBd] = useState("08:00");
  const [lichGioKt, setLichGioKt] = useState("11:00");
  const [tenTranDau, setTenTranDau] = useState("");

  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const sanMap = new Map(cacSan.map((s) => [s.id, s]));
  const giaiMap = new Map(danhSachGiai.map((g) => [g.id, g]));

  return (
    <div className="space-y-6">
      {thongBao ? (
        <div
          role={thongBao.ok ? "status" : "alert"}
          className={`rounded-[var(--radius-panel)] border px-4 py-3 text-sm ${
            thongBao.ok
              ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
              : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
          }`}
        >
          {thongBao.msg}
        </div>
      ) : null}

      <Panel className="overflow-hidden">
        <PanelHeader title="Tạo giải đấu mới (H2)" />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await taoGiaiDauAction({
                tenGiai,
                loaiMon,
                ngayBatDau,
                ngayKetThuc,
                lePhi,
                soLuongToiDa,
                moTa,
              });
              setThongBao({ ok: res.ok, msg: res.thongBao });
              if (res.ok) {
                setTenGiai("");
                setMoTa("");
                router.refresh();
              }
            });
          }}
          className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="sm:col-span-2">
            <label
              htmlFor="tenGiai"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Tên giải đấu
            </label>
            <input
              type="text"
              required
              id="tenGiai"
              value={tenGiai}
              onChange={(e) => setTenGiai(e.target.value)}
              placeholder="Giải Cầu lông Mở rộng SE100"
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>
          <div>
            <label
              htmlFor="loaiMon"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Môn thi đấu
            </label>
            <select
              id="loaiMon"
              value={loaiMon}
              onChange={(e) => setLoaiMon(e.target.value as LoaiMon)}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {(["cau_long", "pickleball", "tennis"] as const).map((m) => (
                <option key={m} value={m}>
                  {NHAN_MON[m]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="lePhi"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Lệ phí (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              id="lePhi"
              value={lePhi}
              onChange={(e) => setLePhi(Number(e.target.value))}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="ngayBatDau"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Từ ngày
            </label>
            <input
              type="date"
              required
              id="ngayBatDau"
              value={ngayBatDau}
              onChange={(e) => setNgayBatDau(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="ngayKetThuc"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Đến ngày
            </label>
            <input
              type="date"
              required
              id="ngayKetThuc"
              value={ngayKetThuc}
              onChange={(e) => setNgayKetThuc(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="soLuongToiDa"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Số lượng tối đa
            </label>
            <input
              type="number"
              min={2}
              id="soLuongToiDa"
              value={soLuongToiDa}
              onChange={(e) => setSoLuongToiDa(Number(e.target.value))}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
            >
              Tạo giải đấu
            </button>
          </div>
        </form>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title="Gán lịch thi đấu chiếm sân (dùng chung kiểm tra xung đột)" />
        <div className="p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const res = await ganLichSanGiaiDauAction({
                  giaiDauId: lichGiaiId,
                  sanId: lichSanId,
                  batDauIso: `${lichNgay}T${lichGioBd}:00+07:00`,
                  ketThucIso: `${lichNgay}T${lichGioKt}:00+07:00`,
                  tenTranDau,
                });
                setThongBao({ ok: res.ok, msg: res.thongBao });
                if (res.ok) {
                  setTenTranDau("");
                  router.refresh();
                }
              });
            }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <select
              aria-label="Giải đấu"
              value={lichGiaiId}
              onChange={(e) => setLichGiaiId(e.target.value)}
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {danhSachGiai.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.ma_giai} - {g.ten_giai}
                </option>
              ))}
            </select>
            <select
              aria-label="Sân thi đấu"
              value={lichSanId}
              onChange={(e) => setLichSanId(e.target.value)}
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {cacSan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} - {s.ten_san}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              aria-label="Tên trận hoặc vòng đấu"
              value={tenTranDau}
              onChange={(e) => setTenTranDau(e.target.value)}
              placeholder="Tên trận / vòng đấu"
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
            <input
              type="date"
              required
              aria-label="Ngày thi đấu"
              value={lichNgay}
              onChange={(e) => setLichNgay(e.target.value)}
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
            <div className="flex gap-2">
              <input
                type="time"
                required
                aria-label="Giờ bắt đầu"
                value={lichGioBd}
                onChange={(e) => setLichGioBd(e.target.value)}
                className="min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
              <input
                type="time"
                required
                aria-label="Giờ kết thúc"
                value={lichGioKt}
                onChange={(e) => setLichGioKt(e.target.value)}
                className="min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={isPending || !lichGiaiId || !lichSanId}
              className={buttonClasses({ variant: "forest", size: "md" })}
            >
              Gán lịch &amp; khóa sân
            </button>
          </form>

          {danhSachLich.length > 0 ? (
            <ul className="divide-y divide-[var(--border-hairline)] text-xs">
              {danhSachLich.map((l) => {
                const s = sanMap.get(l.san_id);
                const g = giaiMap.get(l.giai_dau_id);
                return (
                  <li key={l.id} className="flex flex-wrap justify-between gap-2 p-3">
                    <span>
                      <strong className="font-ledger text-[var(--ink-primary)]">
                        {g?.ma_giai ?? ""}
                      </strong>{" "}
                      · {l.ten_tran_dau} — {s ? `${s.ma_san} (${s.ten_san})` : ""}
                    </span>
                    <span className="font-ledger text-[var(--ink-muted)]">
                      {dinhDangNgayGioVN(l.bat_dau)} – {dinhDangNgayGioVN(l.ket_thuc)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title={`Danh sách giải đấu (${danhSachGiai.length})`} />
        <ul className="divide-y divide-[var(--border-hairline)] px-5 py-2 text-sm">
          {danhSachGiai.map((g) => (
            <li key={g.id} className="flex flex-wrap justify-between gap-2 py-2.5">
              <span>
                <strong className="font-ledger text-[var(--ink-primary)]">{g.ma_giai}</strong> ·{" "}
                {g.ten_giai} ({NHAN_MON[g.loai_mon]})
              </span>
              <span className="font-ledger text-xs text-[var(--ink-muted)]">
                {dinhDangNgayVN(g.ngay_bat_dau)} – {dinhDangNgayVN(g.ngay_ket_thuc)} · Lệ phí{" "}
                {dinhDangTienVnd(g.le_phi)} · Tối đa {g.so_luong_toi_da}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
          className={`rounded-xl border px-4 py-3 text-sm ${
            thongBao.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {thongBao.msg}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">Tạo giải đấu mới (H2)</h2>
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
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Tên giải đấu</label>
            <input
              type="text"
              required
              value={tenGiai}
              onChange={(e) => setTenGiai(e.target.value)}
              placeholder="Giải Cầu lông Mở rộng SE100"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Môn thi đấu</label>
            <select
              value={loaiMon}
              onChange={(e) => setLoaiMon(e.target.value as LoaiMon)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {(["cau_long", "pickleball", "tennis"] as const).map((m) => (
                <option key={m} value={m}>
                  {NHAN_MON[m]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Lệ phí (VNĐ)</label>
            <input
              type="number"
              min={0}
              step={10000}
              value={lePhi}
              onChange={(e) => setLePhi(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Từ ngày</label>
            <input
              type="date"
              required
              value={ngayBatDau}
              onChange={(e) => setNgayBatDau(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Đến ngày</label>
            <input
              type="date"
              required
              value={ngayKetThuc}
              onChange={(e) => setNgayKetThuc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Số lượng tối đa</label>
            <input
              type="number"
              min={2}
              value={soLuongToiDa}
              onChange={(e) => setSoLuongToiDa(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
            >
              Tạo giải đấu
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">
          Gán lịch thi đấu chiếm sân (dùng chung kiểm tra xung đột)
        </h2>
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
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <select
            value={lichGiaiId}
            onChange={(e) => setLichGiaiId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {danhSachGiai.map((g) => (
              <option key={g.id} value={g.id}>
                {g.ma_giai} - {g.ten_giai}
              </option>
            ))}
          </select>
          <select
            value={lichSanId}
            onChange={(e) => setLichSanId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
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
            value={tenTranDau}
            onChange={(e) => setTenTranDau(e.target.value)}
            placeholder="Tên trận / vòng đấu"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={lichNgay}
            onChange={(e) => setLichNgay(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="time"
              required
              value={lichGioBd}
              onChange={(e) => setLichGioBd(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="time"
              required
              value={lichGioKt}
              onChange={(e) => setLichGioKt(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={isPending || !lichGiaiId || !lichSanId}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Gán lịch &amp; khóa sân
          </button>
        </form>

        {danhSachLich.length > 0 ? (
          <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 text-xs">
            {danhSachLich.map((l) => {
              const s = sanMap.get(l.san_id);
              const g = giaiMap.get(l.giai_dau_id);
              return (
                <li key={l.id} className="flex flex-wrap justify-between gap-2 p-3">
                  <span>
                    <strong>{g?.ma_giai ?? ""}</strong> · {l.ten_tran_dau} —{" "}
                    {s ? `${s.ma_san} (${s.ten_san})` : ""}
                  </span>
                  <span className="text-slate-600">
                    {dinhDangNgayGioVN(l.bat_dau)} – {dinhDangNgayGioVN(l.ket_thuc)}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Danh sách giải đấu ({danhSachGiai.length})
        </h2>
        <ul className="mt-3 divide-y divide-slate-200 text-sm">
          {danhSachGiai.map((g) => (
            <li key={g.id} className="flex flex-wrap justify-between gap-2 py-2.5">
              <span>
                <strong className="font-mono">{g.ma_giai}</strong> · {g.ten_giai} (
                {NHAN_MON[g.loai_mon]})
              </span>
              <span className="text-xs text-slate-600">
                {dinhDangNgayVN(g.ngay_bat_dau)} – {dinhDangNgayVN(g.ngay_ket_thuc)} · Lệ phí{" "}
                {dinhDangTienVnd(g.le_phi)} · Tối đa {g.so_luong_toi_da}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

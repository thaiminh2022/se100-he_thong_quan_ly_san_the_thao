"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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

const NHAN_TRANG_THAI: Record<YeuCauHoanTienRow["trang_thai"], string> = {
  cho_duyet: "Chờ duyệt",
  da_duyet: "Đã duyệt (chờ chi)",
  da_hoan: "Đã hoàn",
  tu_choi: "Từ chối",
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
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {loi}
        </div>
      ) : null}
      {thongBao ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {thongBao}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Tạo yêu cầu hoàn tiền mới (D4)</h2>
        <form onSubmit={handleTao} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="luotDatId" className="block text-xs font-semibold text-slate-700">
              Lượt đặt
            </label>
            <select
              id="luotDatId"
              value={luotDatId}
              onChange={(e) => setLuotDatId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {cacLuotDat.map((ld) => (
                <option key={ld.id} value={ld.id}>
                  {ld.ma_dat} ({ld.trang_thai})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="soTienHoan" className="block text-xs font-semibold text-slate-700">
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
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="lyDoHoan" className="block text-xs font-semibold text-slate-700">
              Lý do hoàn tiền
            </label>
            <input
              id="lyDoHoan"
              type="text"
              value={lyDo}
              onChange={(e) => setLyDo(e.target.value)}
              required
              placeholder="Ví dụ: Thu dư / hủy hợp lệ"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={isPending || cacLuotDat.length === 0}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              Gửi yêu cầu hoàn tiền
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Danh sách yêu cầu hoàn tiền</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã yêu cầu &amp; Lượt đặt</th>
                <th className="px-4 py-3 text-right">Số tiền</th>
                <th className="px-4 py-3">Lý do</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Người duyệt / Chứng từ</th>
                <th className="px-4 py-3 text-right">Thao tác (Chủ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {danhSach.map((yc) => (
                <tr key={yc.id}>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold text-slate-900">
                      {yc.ma_yeu_cau}
                    </p>
                    {yc.luot_dat ? (
                      <Link
                        href={`/dat-san/${encodeURIComponent(yc.luot_dat.ma_dat)}`}
                        className="font-mono text-xs text-emerald-700 hover:underline"
                      >
                        {yc.luot_dat.ma_dat}
                      </Link>
                    ) : null}
                    <p className="text-[11px] text-slate-500">{dinhDangNgayGioVN(yc.created_at)}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900 whitespace-nowrap">
                    {dinhDangTienVnd(yc.so_tien)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 max-w-xs">{yc.ly_do}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                    {NHAN_TRANG_THAI[yc.trang_thai]}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {yc.nguoi_duyet ? <p>Duyệt: {yc.nguoi_duyet.ho_ten}</p> : null}
                    {yc.chung_tu_xac_nhan ? (
                      <p className="font-mono text-emerald-700">CT: {yc.chung_tu_xac_nhan}</p>
                    ) : null}
                    {yc.ly_do_tu_choi ? (
                      <p className="text-rose-700">Từ chối: {yc.ly_do_tu_choi}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {laChu && yc.trang_thai === "cho_duyet" ? (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDuyet(yc.id, true)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Duyệt
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDuyet(yc.id, false)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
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
                          className="w-32 rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleXacNhanHoan(yc.id)}
                          className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                        >
                          Xác nhận Đã hoàn
                        </button>
                      </div>
                    ) : null}
                    {!laChu && yc.trang_thai === "cho_duyet" ? (
                      <span className="text-xs text-slate-400">Chờ Chủ duyệt</span>
                    ) : null}
                  </td>
                </tr>
              ))}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Chưa có yêu cầu hoàn tiền nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { NHAN_MON, dinhDangNgayVN, dinhDangTienVnd, type LoaiMon } from "@/lib/dat-san/types";
import { dangKyGiaiDauAction, thuLePhiGiaiDauGiaLapAction } from "@/lib/giai-dau/actions";

export interface GiaiDauPublicItem {
  readonly id: string;
  readonly ma_giai: string;
  readonly ten_giai: string;
  readonly loai_mon: LoaiMon;
  readonly ngay_bat_dau: string;
  readonly ngay_ket_thuc: string;
  readonly le_phi: number;
  readonly so_luong_toi_da: number;
  readonly trang_thai: string;
  readonly mo_ta: string | null;
}

export interface DangKyCuaToiItem {
  readonly id: string;
  readonly giai_dau_id: string;
  readonly ten_doi_hoac_vdv: string;
  readonly trang_thai_thanh_toan: string;
  readonly so_tien_da_thu: number;
}

export function GiaiDauPublicPanel({
  danhSachGiai,
  dangKyCuaToi,
  laKhachHang,
}: {
  readonly danhSachGiai: readonly GiaiDauPublicItem[];
  readonly dangKyCuaToi: readonly DangKyCuaToiItem[];
  readonly laKhachHang: boolean;
}) {
  const router = useRouter();
  const [tenDoiMap, setTenDoiMap] = useState<Record<string, string>>({});
  const [sdtMap, setSdtMap] = useState<Record<string, string>>({});
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const dkTheoGiai = new Map(dangKyCuaToi.map((d) => [d.giai_dau_id, d]));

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

      {danhSachGiai.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Hiện chưa có giải đấu nào đang mở.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {danhSachGiai.map((g) => {
            const dk = dkTheoGiai.get(g.id);
            return (
              <article
                key={g.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-emerald-700">{g.ma_giai}</p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">{g.ten_giai}</h2>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {NHAN_MON[g.loai_mon] ?? g.loai_mon}
                  </span>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <p>
                    Thời gian: {dinhDangNgayVN(g.ngay_bat_dau)} – {dinhDangNgayVN(g.ngay_ket_thuc)}
                  </p>
                  <p>
                    Lệ phí: <strong>{dinhDangTienVnd(g.le_phi)}</strong> · Quy mô tối đa:{" "}
                    <strong>{g.so_luong_toi_da}</strong> đội/VĐV
                  </p>
                  {g.mo_ta ? <p className="text-slate-500">{g.mo_ta}</p> : null}
                </div>

                {dk ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs space-y-2">
                    <p className="font-semibold text-emerald-900">
                      Đã đăng ký: {dk.ten_doi_hoac_vdv} · Thanh toán:{" "}
                      {dk.trang_thai_thanh_toan === "da_thu_du" ? "Đã thu đủ" : "Chưa thu"}
                    </p>
                    {dk.trang_thai_thanh_toan !== "da_thu_du" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await thuLePhiGiaiDauGiaLapAction({ dangKyId: dk.id });
                            setThongBao({ ok: res.ok, msg: res.thongBao });
                            router.refresh();
                          });
                        }}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Thanh toán lệ phí (Thanh toán thử nghiệm)
                      </button>
                    ) : null}
                  </div>
                ) : laKhachHang && g.trang_thai === "mo_dang_ky" ? (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={tenDoiMap[g.id] ?? ""}
                        onChange={(e) =>
                          setTenDoiMap((prev) => ({ ...prev, [g.id]: e.target.value }))
                        }
                        placeholder="Tên đội / VĐV"
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={sdtMap[g.id] ?? ""}
                        onChange={(e) => setSdtMap((prev) => ({ ...prev, [g.id]: e.target.value }))}
                        placeholder="Số điện thoại"
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isPending || !(tenDoiMap[g.id] ?? "").trim()}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await dangKyGiaiDauAction({
                            giaiDauId: g.id,
                            tenDoiHoacVdv: tenDoiMap[g.id] ?? "",
                            soDienThoai: sdtMap[g.id],
                          });
                          setThongBao({ ok: res.ok, msg: res.thongBao });
                          router.refresh();
                        });
                      }}
                      className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                    >
                      Đăng ký tham gia
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

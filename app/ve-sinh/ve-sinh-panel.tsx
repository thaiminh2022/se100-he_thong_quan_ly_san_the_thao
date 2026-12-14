"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { capNhatNhiemVuVeSinhAction, taoNhiemVuVeSinhAction } from "@/lib/ve-sinh/actions";

export interface SanVeSinhOption {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
}

export interface NhiemVuVeSinhItem {
  readonly id: string;
  readonly san_id: string;
  readonly khung_gio_du_kien: string;
  readonly chi_thi: string;
  readonly trang_thai: string;
  readonly ghi_chu_hoan_thanh: string | null;
  readonly created_at: string;
}

const NHAN_TRANG_THAI: Record<string, string> = {
  moi: "Mới giao",
  dang_lam: "Đang thực hiện",
  hoan_thanh: "Hoàn thành",
};

export function VeSinhPanel({
  cacSan,
  danhSachNhiemVu,
  coQuyenGiaoViec,
}: {
  readonly cacSan: readonly SanVeSinhOption[];
  readonly danhSachNhiemVu: readonly NhiemVuVeSinhItem[];
  readonly coQuyenGiaoViec: boolean;
}) {
  const router = useRouter();
  const [sanId, setSanId] = useState(cacSan[0]?.id ?? "");
  const [khungGio, setKhungGio] = useState("Sau lượt 18:00");
  const [chiThi, setChiThi] = useState("");
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const sanMap = new Map(cacSan.map((s) => [s.id, s]));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">
          Chỉ thị &amp; Nhiệm vụ vệ sinh sân (G5)
        </h2>
        <span className="text-xs text-slate-500">{danhSachNhiemVu.length} nhiệm vụ</span>
      </div>

      {thongBao ? (
        <div
          role={thongBao.ok ? "status" : "alert"}
          className={`rounded-lg border px-3.5 py-2.5 text-sm ${
            thongBao.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {thongBao.msg}
        </div>
      ) : null}

      {coQuyenGiaoViec ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await taoNhiemVuVeSinhAction({
                sanId,
                khungGioDuKien: khungGio,
                chiThi,
              });
              setThongBao({ ok: res.ok, msg: res.thongBao });
              if (res.ok) {
                setChiThi("");
                router.refresh();
              }
            });
          }}
          className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4"
        >
          <select
            value={sanId}
            onChange={(e) => setSanId(e.target.value)}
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
            value={khungGio}
            onChange={(e) => setKhungGio(e.target.value)}
            placeholder="Khung giờ dự kiến"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={chiThi}
            onChange={(e) => setChiThi(e.target.value)}
            placeholder="Nội dung chỉ thị vệ sinh..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
          >
            Giao chỉ thị
          </button>
        </form>
      ) : null}

      {danhSachNhiemVu.length === 0 ? (
        <p className="text-sm text-slate-500">Chưa có nhiệm vụ vệ sinh nào.</p>
      ) : (
        <div className="space-y-2">
          {danhSachNhiemVu.map((nv) => {
            const san = sanMap.get(nv.san_id);
            return (
              <div
                key={nv.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {san ? `${san.ma_san} - ${san.ten_san}` : nv.san_id} ·{" "}
                    <span className="text-teal-700">{nv.khung_gio_du_kien}</span>
                  </p>
                  <p className="mt-0.5 text-slate-700">{nv.chi_thi}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Giao lúc: {dinhDangNgayGioVN(nv.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {NHAN_TRANG_THAI[nv.trang_thai] ?? nv.trang_thai}
                  </span>
                  {nv.trang_thai === "moi" ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await capNhatNhiemVuVeSinhAction({
                            nhiemVuId: nv.id,
                            trangThai: "dang_lam",
                          });
                          setThongBao({ ok: res.ok, msg: res.thongBao });
                          router.refresh();
                        });
                      }}
                      className="rounded bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                    >
                      Bắt đầu làm
                    </button>
                  ) : null}
                  {nv.trang_thai !== "hoan_thanh" ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await capNhatNhiemVuVeSinhAction({
                            nhiemVuId: nv.id,
                            trangThai: "hoan_thanh",
                            ghiChu: "Đã vệ sinh sạch sẽ",
                          });
                          setThongBao({ ok: res.ok, msg: res.thongBao });
                          router.refresh();
                        });
                      }}
                      className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      Hoàn thành
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

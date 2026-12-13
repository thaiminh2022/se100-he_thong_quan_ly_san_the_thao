"use client";

import { useState, useTransition } from "react";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { phanHoiDanhGiaAction, xuLyYeuCauDuLieuAction } from "@/lib/tai-khoan/actions";

export interface DanhGiaQuanLyItem {
  readonly id: string;
  readonly so_sao: number;
  readonly noi_dung: string;
  readonly trang_thai: string;
  readonly phan_hoi_quan_ly: string | null;
  readonly created_at: string;
  readonly luot_dat_ma: string;
  readonly khach_hang_ten: string;
  readonly san_ten: string;
}

export interface YeuCauDuLieuItem {
  readonly id: string;
  readonly loai_yeu_cau: string;
  readonly ly_do: string | null;
  readonly trang_thai: string;
  readonly ghi_chu_xu_ly: string | null;
  readonly created_at: string;
  readonly khach_hang_ten: string;
  readonly khach_hang_ma: string;
}

export function DanhGiaPanel({
  danhSachDanhGia,
  danhSachYeuCau,
  laChuTrungTam,
}: {
  readonly danhSachDanhGia: readonly DanhGiaQuanLyItem[];
  readonly danhSachYeuCau: readonly YeuCauDuLieuItem[];
  readonly laChuTrungTam: boolean;
}) {
  const [phanHoiMap, setPhanHoiMap] = useState<Record<string, string>>({});
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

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

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Phản hồi & Đánh giá từ khách hàng ({danhSachDanhGia.length})
        </h2>
        {danhSachDanhGia.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có đánh giá nào.</p>
        ) : (
          <div className="space-y-3">
            {danhSachDanhGia.map((dg) => (
              <div key={dg.id} className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900">{dg.khach_hang_ten}</span> ·{" "}
                    <span className="font-mono text-xs text-slate-600">{dg.luot_dat_ma}</span> ·{" "}
                    <span className="text-xs text-slate-600">{dg.san_ten}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-amber-600">
                      {"★".repeat(dg.so_sao)} ({dg.so_sao}/5)
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        dg.trang_thai === "da_phan_hoi"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {dg.trang_thai === "da_phan_hoi" ? "Đã phản hồi" : "Chờ xử lý"}
                    </span>
                  </div>
                </div>
                <p className="text-slate-700">{dg.noi_dung}</p>
                {dg.phan_hoi_quan_ly ? (
                  <p className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-900">
                    <strong>Phản hồi của trung tâm:</strong> {dg.phan_hoi_quan_ly}
                  </p>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={phanHoiMap[dg.id] ?? ""}
                      onChange={(e) =>
                        setPhanHoiMap((prev) => ({ ...prev, [dg.id]: e.target.value }))
                      }
                      placeholder="Nhập phản hồi của quản lý..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={isPending || !(phanHoiMap[dg.id] ?? "").trim()}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await phanHoiDanhGiaAction({
                            danhGiaId: dg.id,
                            phanHoi: phanHoiMap[dg.id] ?? "",
                          });
                          setThongBao({ ok: res.ok, msg: res.thongBao });
                        });
                      }}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                    >
                      Gửi phản hồi
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {laChuTrungTam ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Yêu cầu dữ liệu cá nhân / xóa dữ liệu (F5) ({danhSachYeuCau.length})
          </h2>
          {danhSachYeuCau.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có yêu cầu nào.</p>
          ) : (
            <div className="space-y-2">
              {danhSachYeuCau.map((yc) => (
                <div
                  key={yc.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {yc.khach_hang_ten} ({yc.khach_hang_ma}) —{" "}
                      {yc.loai_yeu_cau === "xoa_du_lieu" ? "Xóa dữ liệu" : "Xuất dữ liệu"}
                    </p>
                    <p className="text-xs text-slate-600">
                      {yc.ly_do || "Không nêu lý do"} · {dinhDangNgayGioVN(yc.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {yc.trang_thai}
                    </span>
                    {yc.trang_thai === "cho_xu_ly" || yc.trang_thai === "dang_xu_ly" ? (
                      <>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await xuLyYeuCauDuLieuAction({
                                yeuCauId: yc.id,
                                trangThai: "da_hoan_thanh",
                                ghiChu: "Đã ẩn danh dữ liệu định danh theo quy định",
                              });
                              setThongBao({ ok: res.ok, msg: res.thongBao });
                            });
                          }}
                          className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          Hoàn tất
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await xuLyYeuCauDuLieuAction({
                                yeuCauId: yc.id,
                                trangThai: "tu_choi",
                                ghiChu: "Chưa đủ điều kiện xử lý",
                              });
                              setThongBao({ ok: res.ok, msg: res.thongBao });
                            });
                          }}
                          className="rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          Từ chối
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

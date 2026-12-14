"use client";

import { useState, useTransition } from "react";
import { dinhDangNgayVN, dinhDangPhut, dinhDangTienVnd } from "@/lib/dat-san/types";
import {
  huyChuoiLichLapLaiAction,
  taoLichLapLaiAction,
  type KetQuaLichLapLai,
} from "@/lib/lich-lap-lai/actions";

export interface SanOptionLich {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
  readonly dem_ve_sinh_phut: number;
}

export interface KhachOptionLich {
  readonly id: string;
  readonly ma_khach: string;
  readonly ho_ten: string;
  readonly so_dien_thoai: string | null;
  readonly la_khach_co_dinh: boolean;
}

export interface ChuoiLichItem {
  readonly id: string;
  readonly ma_chuoi: string;
  readonly san_id: string;
  readonly khach_hang_id: string;
  readonly ngay_bat_dau: string;
  readonly tu_phut: number;
  readonly den_phut: number;
  readonly so_tuan: number;
  readonly trang_thai: string;
  readonly ghi_chu: string | null;
}

export function LichLapLaiPanel({
  cacSan,
  cacKhach,
  danhSachChuoi,
  ngayMacDinh,
}: {
  readonly cacSan: readonly SanOptionLich[];
  readonly cacKhach: readonly KhachOptionLich[];
  readonly danhSachChuoi: readonly ChuoiLichItem[];
  readonly ngayMacDinh: string;
}) {
  const [sanId, setSanId] = useState(cacSan[0]?.id ?? "");
  const [khachHangId, setKhachHangId] = useState(cacKhach[0]?.id ?? "");
  const [ngayBatDau, setNgayBatDau] = useState(ngayMacDinh);
  const [tuPhut, setTuPhut] = useState(1020); // 17:00
  const [denPhut, setDenPhut] = useState(1140); // 19:00
  const [soTuan, setSoTuan] = useState(8);
  const [boQuaTrung, setBoQuaTrung] = useState(false);
  const [ghiChu, setGhiChu] = useState("");
  const [ketQua, setKetQua] = useState<KetQuaLichLapLai | null>(null);
  const [isPending, startTransition] = useTransition();

  const sanMap = new Map(cacSan.map((s) => [s.id, s]));
  const khachMap = new Map(cacKhach.map((k) => [k.id, k]));

  function handleTaoChuoi(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await taoLichLapLaiAction({
        sanId,
        khachHangId,
        ngayBatDau,
        tuPhut,
        denPhut,
        soTuan,
        boQuaTrung,
        ghiChu,
      });
      setKetQua(res);
    });
  }

  function handleHuyChuoi(id: string) {
    startTransition(async () => {
      const res = await huyChuoiLichLapLaiAction(id, "Hủy từ màn hình quản lý lịch lặp lại");
      setKetQua({ ok: res.ok, thongBao: res.thongBao });
    });
  }

  const mocPhutOptions: number[] = [];
  for (let p = 360; p <= 1320; p += 30) {
    mocPhutOptions.push(p);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">Tạo chuỗi lịch lặp lại hằng tuần</h2>
        <p className="mt-1 text-sm text-slate-600">
          Dùng chung cơ chế kiểm tra xung đột, giờ mở cửa và đệm vệ sinh ở tầng CSDL. Nếu có tuần
          trùng, hệ thống liệt kê rõ từng tuần bị trùng.
        </p>

        {ketQua ? (
          <div
            role={ketQua.ok ? "status" : "alert"}
            className={`mt-4 rounded-xl border p-4 text-sm ${
              ketQua.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <p className="font-semibold">{ketQua.thongBao}</p>
            {ketQua.tuanTrung && ketQua.tuanTrung.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {ketQua.tuanTrung.map((t) => (
                  <li key={`${t.tuan}-${t.ngay}`}>
                    Tuần {t.tuan} ({dinhDangNgayVN(t.ngay)}): {t.ly_do}
                  </li>
                ))}
              </ul>
            ) : null}
            {ketQua.cacTuanDaTao && ketQua.cacTuanDaTao.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {ketQua.cacTuanDaTao.map((t) => (
                  <li key={t.luot_dat_id}>
                    Tuần {t.tuan} ({dinhDangNgayVN(t.ngay)}): {t.ma_dat} —{" "}
                    {dinhDangTienVnd(t.tien_san)}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={handleTaoChuoi} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="ll-san" className="block text-xs font-medium text-slate-700">
              Sân
            </label>
            <select
              id="ll-san"
              value={sanId}
              onChange={(e) => setSanId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {cacSan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} - {s.ten_san}
                  {s.dem_ve_sinh_phut > 0 ? ` (Đệm ${s.dem_ve_sinh_phut}p)` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ll-khach" className="block text-xs font-medium text-slate-700">
              Khách hàng cố định
            </label>
            <select
              id="ll-khach"
              value={khachHangId}
              onChange={(e) => setKhachHangId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {cacKhach.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.ma_khach} - {k.ho_ten}
                  {k.so_dien_thoai ? ` (${k.so_dien_thoai})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ll-ngay" className="block text-xs font-medium text-slate-700">
              Ngày bắt đầu
            </label>
            <input
              id="ll-ngay"
              type="date"
              value={ngayBatDau}
              onChange={(e) => setNgayBatDau(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ll-so-tuan" className="block text-xs font-medium text-slate-700">
              Số tuần lặp lại (2–13)
            </label>
            <input
              id="ll-so-tuan"
              type="number"
              min={2}
              max={13}
              value={soTuan}
              onChange={(e) => setSoTuan(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ll-tu-phut" className="block text-xs font-medium text-slate-700">
              Giờ bắt đầu
            </label>
            <select
              id="ll-tu-phut"
              value={tuPhut}
              onChange={(e) => setTuPhut(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {mocPhutOptions.slice(0, -1).map((p) => (
                <option key={p} value={p}>
                  {dinhDangPhut(p)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ll-den-phut" className="block text-xs font-medium text-slate-700">
              Giờ kết thúc
            </label>
            <select
              id="ll-den-phut"
              value={denPhut}
              onChange={(e) => setDenPhut(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {mocPhutOptions.slice(1).map((p) => (
                <option key={p} value={p}>
                  {dinhDangPhut(p)}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ll-ghi-chu" className="block text-xs font-medium text-slate-700">
              Ghi chú (tùy chọn)
            </label>
            <input
              id="ll-ghi-chu"
              type="text"
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Ví dụ: Nhóm cầu lông thứ 3 hằng tuần"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2">
            <input
              id="ll-bo-qua-trung"
              type="checkbox"
              checked={boQuaTrung}
              onChange={(e) => setBoQuaTrung(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            <label htmlFor="ll-bo-qua-trung" className="text-sm text-slate-700">
              Bỏ qua các tuần bị trùng và vẫn tạo các tuần còn trống
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Đang xử lý..." : "Tạo chuỗi lịch lặp lại"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Danh sách chuỗi lịch lặp lại ({danhSachChuoi.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã chuỗi</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Sân & Khung giờ</th>
                <th className="px-4 py-3">Số tuần</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {danhSachChuoi.map((chuoi) => {
                const san = sanMap.get(chuoi.san_id);
                const khach = khachMap.get(chuoi.khach_hang_id);
                return (
                  <tr key={chuoi.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                      {chuoi.ma_chuoi}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {khach ? `${khach.ho_ten} (${khach.ma_khach})` : chuoi.khach_hang_id}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <p className="font-medium">{san ? `${san.ma_san} - ${san.ten_san}` : "-"}</p>
                      <p className="text-xs text-slate-500">
                        Từ {dinhDangNgayVN(chuoi.ngay_bat_dau)} · {dinhDangPhut(chuoi.tu_phut)}–
                        {dinhDangPhut(chuoi.den_phut)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{chuoi.so_tuan} tuần</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          chuoi.trang_thai === "dang_hoat_dong"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {chuoi.trang_thai === "dang_hoat_dong" ? "Đang hoạt động" : "Đã hủy"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {chuoi.trang_thai === "dang_hoat_dong" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleHuyChuoi(chuoi.id)}
                          className="rounded-lg border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                        >
                          Hủy chuỗi tương lai
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {danhSachChuoi.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Chưa có chuỗi lịch lặp lại nào.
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

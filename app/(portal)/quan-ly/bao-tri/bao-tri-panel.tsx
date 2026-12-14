"use client";

import { useState, useTransition } from "react";
import {
  capNhatTrangThaiBaoTriAction,
  taoLichBaoTriAction,
  type KetQuaBaoTri,
} from "@/lib/bao-tri/actions";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";

export interface SanBaoTriOption {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
}

export interface NhanVienBaoTriOption {
  readonly id: string;
  readonly ho_ten: string;
  readonly vai_tro: string;
}

export interface LichBaoTriItem {
  readonly id: string;
  readonly ma_bao_tri: string;
  readonly san_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly mo_ta: string;
  readonly nhan_vien_phu_trach_id: string | null;
  readonly dinh_ky_tuan: number;
  readonly chi_phi: number;
  readonly trang_thai: string;
}

const NHAN_TRANG_THAI: Record<string, string> = {
  len_lich: "Đã lên lịch",
  dang_thuc_hien: "Đang thực hiện",
  hoan_thanh: "Hoàn thành",
  da_huy: "Đã hủy",
};

export function BaoTriPanel({
  cacSan,
  cacNhanVien,
  danhSach,
  ngayMacDinh,
}: {
  readonly cacSan: readonly SanBaoTriOption[];
  readonly cacNhanVien: readonly NhanVienBaoTriOption[];
  readonly danhSach: readonly LichBaoTriItem[];
  readonly ngayMacDinh: string;
}) {
  const [sanId, setSanId] = useState(cacSan[0]?.id ?? "");
  const [ngay, setNgay] = useState(ngayMacDinh);
  const [gioBatDau, setGioBatDau] = useState("08:00");
  const [gioKetThuc, setGioKetThuc] = useState("10:00");
  const [moTa, setMoTa] = useState("");
  const [nhanVienId, setNhanVienId] = useState(cacNhanVien[0]?.id ?? "");
  const [soTuanLap, setSoTuanLap] = useState(1);
  const [chiPhi, setChiPhi] = useState(0);
  const [ketQua, setKetQua] = useState<KetQuaBaoTri | null>(null);
  const [isPending, startTransition] = useTransition();

  const sanMap = new Map(cacSan.map((s) => [s.id, s]));
  const nvMap = new Map(cacNhanVien.map((nv) => [nv.id, nv]));

  function handleTao(e: React.FormEvent) {
    e.preventDefault();
    const batDauIso = `${ngay}T${gioBatDau}:00+07:00`;
    const ketThucIso = `${ngay}T${gioKetThuc}:00+07:00`;

    startTransition(async () => {
      const res = await taoLichBaoTriAction({
        sanId,
        batDauIso,
        ketThucIso,
        moTa,
        nhanVienPhuTrachId: nhanVienId || undefined,
        soTuanLap,
        chiPhi,
      });
      setKetQua(res);
      if (res.ok) {
        setMoTa("");
      }
    });
  }

  function handleCapNhat(
    id: string,
    trangThai: "len_lich" | "dang_thuc_hien" | "hoan_thanh" | "da_huy",
  ) {
    startTransition(async () => {
      const res = await capNhatTrangThaiBaoTriAction(id, trangThai);
      setKetQua(res);
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">Tạo lịch bảo trì sân</h2>
        <p className="mt-1 text-sm text-slate-600">
          Lịch bảo trì ghi vào cùng cơ chế chiếm chỗ sân (chiem_cho_san), tự động chặn đặt mới và
          hiển thị trên lưới lịch trống.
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
            {ketQua.luotAnhHuong && ketQua.luotAnhHuong.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {ketQua.luotAnhHuong.map((item) => (
                  <li key={item.nguon_id}>
                    {item.ma_dat ? `Lượt đặt ${item.ma_dat}` : item.loai_nguon}:{" "}
                    {dinhDangNgayGioVN(item.bat_dau)} – {dinhDangNgayGioVN(item.ket_thuc)}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={handleTao} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="bt-san" className="block text-xs font-medium text-slate-700">
              Sân
            </label>
            <select
              id="bt-san"
              value={sanId}
              onChange={(e) => setSanId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {cacSan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} - {s.ten_san}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bt-ngay" className="block text-xs font-medium text-slate-700">
              Ngày bảo trì
            </label>
            <input
              id="bt-ngay"
              type="date"
              value={ngay}
              onChange={(e) => setNgay(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="bt-bd" className="block text-xs font-medium text-slate-700">
              Giờ bắt đầu
            </label>
            <input
              id="bt-bd"
              type="time"
              value={gioBatDau}
              onChange={(e) => setGioBatDau(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="bt-kt" className="block text-xs font-medium text-slate-700">
              Giờ kết thúc
            </label>
            <input
              id="bt-kt"
              type="time"
              value={gioKetThuc}
              onChange={(e) => setGioKetThuc(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="bt-mota" className="block text-xs font-medium text-slate-700">
              Mô tả bảo trì
            </label>
            <input
              id="bt-mota"
              type="text"
              value={moTa}
              onChange={(e) => setMoTa(e.target.value)}
              required
              placeholder="Ví dụ: Thay lưới và kiểm tra đèn sân"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="bt-nv" className="block text-xs font-medium text-slate-700">
              Nhân viên phụ trách
            </label>
            <select
              id="bt-nv"
              value={nhanVienId}
              onChange={(e) => setNhanVienId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {cacNhanVien.map((nv) => (
                <option key={nv.id} value={nv.id}>
                  {nv.ho_ten}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bt-lap" className="block text-xs font-medium text-slate-700">
              Số tuần lặp (1 = không lặp)
            </label>
            <input
              id="bt-lap"
              type="number"
              min={1}
              max={12}
              value={soTuanLap}
              onChange={(e) => setSoTuanLap(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="bt-chiphi" className="block text-xs font-medium text-slate-700">
              Chi phí dự kiến (VNĐ)
            </label>
            <input
              id="bt-chiphi"
              type="number"
              min={0}
              step={1000}
              value={chiPhi}
              onChange={(e) => setChiPhi(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex items-end justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Đang lưu..." : "Lên lịch bảo trì"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Danh sách lịch bảo trì ({danhSach.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã</th>
                <th className="px-4 py-3">Sân & Thời gian</th>
                <th className="px-4 py-3">Nội dung</th>
                <th className="px-4 py-3">Phụ trách</th>
                <th className="px-4 py-3">Chi phí</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {danhSach.map((item) => {
                const san = sanMap.get(item.san_id);
                const nv = item.nhan_vien_phu_trach_id
                  ? nvMap.get(item.nhan_vien_phu_trach_id)
                  : null;
                return (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                      {item.ma_bao_tri}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <p className="font-medium">{san ? `${san.ma_san} - ${san.ten_san}` : "-"}</p>
                      <p className="text-xs text-slate-500">
                        {dinhDangNgayGioVN(item.bat_dau)} – {dinhDangNgayGioVN(item.ket_thuc)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.mo_ta}</td>
                    <td className="px-4 py-3 text-slate-700">{nv?.ho_ten ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-700">{dinhDangTienVnd(item.chi_phi)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {NHAN_TRANG_THAI[item.trang_thai] ?? item.trang_thai}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {item.trang_thai === "len_lich" || item.trang_thai === "dang_thuc_hien" ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleCapNhat(item.id, "hoan_thanh")}
                            className="rounded-lg border border-emerald-300 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            Hoàn thành
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleCapNhat(item.id, "da_huy")}
                            className="rounded-lg border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Chưa có lịch bảo trì định kỳ nào.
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

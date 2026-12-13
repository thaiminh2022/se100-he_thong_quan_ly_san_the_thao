"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanTraDungCuAction } from "@/lib/hoa-don/actions";
import { lapPhieuKhoAction } from "@/lib/vat-tu/actions";

export interface HangHoaKhoRow {
  readonly id: string;
  readonly ma_hang: string;
  readonly ten_hang: string;
  readonly loai: "ban_dut" | "cho_thue";
  readonly don_vi: string;
  readonly ton_kho: number;
  readonly so_luong_kha_dung: number;
  readonly muc_canh_bao: number;
  readonly gia_ban: number;
  readonly gia_thue: number;
  readonly tien_coc_mac_dinh: number;
  readonly tinh_trang: "san_sang" | "dang_thue" | "hu_hong_mat";
}

export interface PhieuThueDangMoRow {
  readonly id: string;
  readonly ma_phieu_thue: string;
  readonly so_luong: number;
  readonly tien_coc_dung_cu: number;
  readonly thoi_diem_thue: string;
  readonly ma_dat: string;
  readonly ten_hang: string;
}

export interface PhieuKhoLichSuRow {
  readonly id: string;
  readonly ma_phieu: string;
  readonly loai_phieu: "nhap" | "xuat" | "cho_thue" | "tra" | "bao_hong";
  readonly ghi_chu: string | null;
  readonly created_at: string;
  readonly nhan_vien_ten: string;
  readonly chi_tiet: readonly {
    readonly ten_hang: string;
    readonly so_luong: number;
    readonly don_gia: number;
  }[];
}

interface VatTuManagerProps {
  readonly matHang: readonly HangHoaKhoRow[];
  readonly dangThue: readonly PhieuThueDangMoRow[];
  readonly lichSuPhieu: readonly PhieuKhoLichSuRow[];
}

const NHAN_LOAI_HANG: Record<string, string> = {
  ban_dut: "Bán đứt",
  cho_thue: "Cho thuê",
};

const NHAN_TINH_TRANG: Record<string, string> = {
  san_sang: "Sẵn sàng",
  dang_thue: "Đang thuê",
  hu_hong_mat: "Hư hỏng / Mất",
};

const NHAN_LOAI_PHIEU: Record<string, string> = {
  nhap: "Nhập kho",
  xuat: "Xuất kho",
  cho_thue: "Cho thuê",
  tra: "Nhận trả",
  bao_hong: "Báo hỏng",
};

export function VatTuManager({ matHang, dangThue, lichSuPhieu }: VatTuManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const [loaiPhieu, setLoaiPhieu] = useState<"nhap" | "xuat" | "bao_hong">("nhap");
  const [hangHoaId, setHangHoaId] = useState(matHang[0]?.id ?? "");
  const [soLuong, setSoLuong] = useState(1);
  const [donGia, setDonGia] = useState(0);
  const [ghiChu, setGhiChu] = useState("");

  function handleLapPhieu(e: React.FormEvent) {
    e.preventDefault();
    if (!hangHoaId) return;
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await lapPhieuKhoAction({
        loaiPhieu,
        hangHoaId,
        soLuong,
        donGia,
        ghiChu,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã lập phiếu ${kq.maPhieu} thành công.`);
      setGhiChu("");
      router.refresh();
    });
  }

  function handleNhanTra(phieuThueId: string, maDat: string, tinhTrangTra: "da_tra" | "hu_hong") {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await nhanTraDungCuAction({
        phieuThueId,
        maDat,
        tinhTrangTra,
        hoanCoc: tinhTrangTra === "da_tra",
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật trạng thái trả dụng cụ.");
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

      {/* Form lập phiếu nhập / xuất / báo hỏng (E3) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Lập phiếu biến động kho (Nhập / Xuất / Báo hỏng)
        </h2>
        <form
          onSubmit={handleLapPhieu}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div>
            <label htmlFor="loaiPhieu" className="block text-xs font-semibold text-slate-700">
              Loại phiếu
            </label>
            <select
              id="loaiPhieu"
              value={loaiPhieu}
              onChange={(e) => setLoaiPhieu(e.target.value as "nhap" | "xuat" | "bao_hong")}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="nhap">Phiếu nhập kho</option>
              <option value="xuat">Phiếu xuất kho</option>
              <option value="bao_hong">Phiếu báo hỏng/mất</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="hangHoaId" className="block text-xs font-semibold text-slate-700">
              Mặt hàng / Dụng cụ
            </label>
            <select
              id="hangHoaId"
              value={hangHoaId}
              onChange={(e) => setHangHoaId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {matHang.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.ma_hang} – {m.ten_hang} (tồn {m.ton_kho}, khả dụng {m.so_luong_kha_dung})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="soLuongKho" className="block text-xs font-semibold text-slate-700">
              Số lượng
            </label>
            <input
              id="soLuongKho"
              type="number"
              min={1}
              value={soLuong}
              onChange={(e) => setSoLuong(Number(e.target.value))}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="donGiaKho" className="block text-xs font-semibold text-slate-700">
              Đơn giá (VNĐ)
            </label>
            <input
              id="donGiaKho"
              type="number"
              min={0}
              step={1000}
              value={donGia}
              onChange={(e) => setDonGia(Number(e.target.value))}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="ghiChuKho" className="block text-xs font-semibold text-slate-700">
              Ghi chú / Lý do biến động
            </label>
            <input
              id="ghiChuKho"
              type="text"
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Ví dụ: Nhập bổ sung nước suối đầu tuần"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isPending || matHang.length === 0}
              className="w-full rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Đang lưu..." : "Ghi nhận phiếu kho"}
            </button>
          </div>
        </form>
      </section>

      {/* Bảng tồn kho hiện tại */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Tồn kho hàng hóa &amp; dụng cụ</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã hàng</th>
                <th className="px-4 py-3">Tên hàng hóa / dụng cụ</th>
                <th className="px-4 py-3">Loại</th>
                <th className="px-4 py-3 text-right">Tồn kho</th>
                <th className="px-4 py-3 text-right">Khả dụng</th>
                <th className="px-4 py-3 text-right">Đơn giá</th>
                <th className="px-4 py-3">Tình trạng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {matHang.map((item) => {
                const sapHet = item.so_luong_kha_dung <= item.muc_canh_bao;
                const gia = item.loai === "ban_dut" ? item.gia_ban : item.gia_thue;

                return (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-800">{item.ma_hang}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.ten_hang}{" "}
                      <span className="text-xs font-normal text-slate-500">({item.don_vi})</span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {NHAN_LOAI_HANG[item.loai] ?? item.loai}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">{item.ton_kho}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          sapHet ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {item.so_luong_kha_dung}
                        {sapHet ? " (Thấp)" : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">{dinhDangTienVnd(gia)}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {NHAN_TINH_TRANG[item.tinh_trang] ?? item.tinh_trang}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dụng cụ đang cho thuê */}
      {dangThue.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Dụng cụ đang cho thuê (E2)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã phiếu thuê</th>
                  <th className="px-4 py-3">Lượt đặt</th>
                  <th className="px-4 py-3">Dụng cụ</th>
                  <th className="px-4 py-3 text-right">SL</th>
                  <th className="px-4 py-3 text-right">Cọc riêng</th>
                  <th className="px-4 py-3 text-right">Nhận trả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {dangThue.map((pt) => (
                  <tr key={pt.id}>
                    <td className="px-4 py-3 font-mono text-xs">{pt.ma_phieu_thue}</td>
                    <td className="px-4 py-3 font-mono text-xs">{pt.ma_dat}</td>
                    <td className="px-4 py-3 font-medium">{pt.ten_hang}</td>
                    <td className="px-4 py-3 text-right">{pt.so_luong}</td>
                    <td className="px-4 py-3 text-right">{dinhDangTienVnd(pt.tien_coc_dung_cu)}</td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleNhanTra(pt.id, pt.ma_dat, "da_tra")}
                        className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Nhận trả
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleNhanTra(pt.id, pt.ma_dat, "hu_hong")}
                        className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Hư hỏng
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Lịch sử phiếu biến động kho */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Nhật ký phiếu biến động kho gần nhất
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã phiếu</th>
                <th className="px-4 py-3">Loại</th>
                <th className="px-4 py-3">Chi tiết hàng hóa</th>
                <th className="px-4 py-3">Người lập</th>
                <th className="px-4 py-3">Thời điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {lichSuPhieu.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                    {p.ma_phieu}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800">
                    {NHAN_LOAI_PHIEU[p.loai_phieu] ?? p.loai_phieu}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {p.chi_tiet.map((ct, idx) => (
                      <span key={idx} className="block">
                        {ct.ten_hang} × {ct.so_luong} ({dinhDangTienVnd(ct.don_gia)})
                      </span>
                    ))}
                    {p.ghi_chu ? <span className="text-slate-500">{p.ghi_chu}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{p.nhan_vien_ten}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {dinhDangNgayGioVN(p.created_at)}
                  </td>
                </tr>
              ))}
              {lichSuPhieu.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Chưa có phiếu biến động kho nào.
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

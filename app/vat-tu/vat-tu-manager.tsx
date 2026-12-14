"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DenBuDungCu, type MucDoHuHong } from "@/domain/den-bu-dung-cu";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanTraDungCuAction } from "@/lib/hoa-don/actions";
import {
  capNhatYeuCauBoSungAction,
  lapPhieuKhoAction,
  taoYeuCauBoSungKhoAction,
  xuLyHuHongDungCuAction,
} from "@/lib/vat-tu/actions";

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
  readonly gia_tri_mua_moi: number;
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
  readonly gia_thue: number;
  readonly tien_coc_mac_dinh: number;
  readonly gia_tri_mua_moi: number;
}

export interface YeuCauBoSungRow {
  readonly id: string;
  readonly ma_yeu_cau: string;
  readonly so_luong_de_xuat: number;
  readonly trang_thai: string;
  readonly ghi_chu: string | null;
  readonly created_at: string;
  readonly ten_hang: string;
}

export interface PhieuBaoHongRow {
  readonly id: string;
  readonly ma_phieu: string;
  readonly so_luong: number;
  readonly tinh_trang: string;
  readonly muc_do_hu_hong: string;
  readonly muc_den_de_xuat: number;
  readonly muc_den_xac_nhan: number;
  readonly ly_do: string;
  readonly created_at: string;
  readonly ten_hang: string;
  readonly ma_dat: string;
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
  readonly yeuCauBoSung: readonly YeuCauBoSungRow[];
  readonly phieuBaoHong: readonly PhieuBaoHongRow[];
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

export function VatTuManager({
  matHang,
  dangThue,
  lichSuPhieu,
  yeuCauBoSung,
  phieuBaoHong,
}: VatTuManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const [loaiPhieu, setLoaiPhieu] = useState<"nhap" | "xuat" | "bao_hong">("nhap");
  const [hangHoaId, setHangHoaId] = useState(matHang[0]?.id ?? "");
  const [soLuong, setSoLuong] = useState(1);
  const [donGia, setDonGia] = useState(0);
  const [ghiChu, setGhiChu] = useState("");

  // State yêu cầu bổ sung kho (E4)
  const matHangThap = matHang.filter((m) => m.so_luong_kha_dung <= m.muc_canh_bao);
  const [bsHangHoaId, setBsHangHoaId] = useState(matHangThap[0]?.id ?? matHang[0]?.id ?? "");
  const [bsSoLuong, setBsSoLuong] = useState(10);
  const [bsGhiChu, setBsGhiChu] = useState("");

  // State xử lý hư hỏng/mất dụng cụ (E5 / T9)
  const [huHongTarget, setHuHongTarget] = useState<PhieuThueDangMoRow | null>(null);
  const [mucDoHuHong, setMucDoHuHong] = useState<MucDoHuHong>("nang");
  const [mucDenXacNhan, setMucDenXacNhan] = useState(0);
  const [xacNhanDenBu, setXacNhanDenBu] = useState(false);
  const [lyDoHuHong, setLyDoHuHong] = useState("");
  const [bangChungHuHong, setBangChungHuHong] = useState("");
  const denBuCalc = new DenBuDungCu();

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

      {huHongTarget ? (
        <section className="rounded-xl border-2 border-rose-300 bg-rose-50 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-rose-900">
              Xử lý dụng cụ hư hỏng / mất (E5, T9): {huHongTarget.ma_phieu_thue} ·{" "}
              {huHongTarget.ten_hang}
            </h2>
            <button
              type="button"
              onClick={() => setHuHongTarget(null)}
              className="text-xs font-semibold text-rose-800 underline cursor-pointer"
            >
              Đóng
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Mức độ hư hỏng</label>
              <select
                value={mucDoHuHong}
                onChange={(e) => {
                  const md = e.target.value as MucDoHuHong;
                  setMucDoHuHong(md);
                  setMucDenXacNhan(
                    denBuCalc.deXuatMucDen({
                      giaTriMuaMoi: huHongTarget.gia_tri_mua_moi,
                      tienCocMacDinh: huHongTarget.tien_coc_mac_dinh,
                      giaThue: huHongTarget.gia_thue,
                      soLuong: huHongTarget.so_luong,
                      mucDo: md,
                    }),
                  );
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="nhe">Hư hỏng nhẹ (30% khấu hao)</option>
                <option value="nang">Hư hỏng nặng (70% khấu hao)</option>
                <option value="mat">Mất dụng cụ (100% khấu hao)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Mức đền bù đề xuất / xác nhận (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={mucDenXacNhan}
                onChange={(e) => setMucDenXacNhan(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Chứng cứ / Ghi nhận hiện trường
              </label>
              <input
                type="text"
                value={bangChungHuHong}
                onChange={(e) => setBangChungHuHong(e.target.value)}
                placeholder="Ảnh biên bản / mô tả vết hỏng"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Lý do hư hỏng / mất
            </label>
            <input
              type="text"
              value={lyDoHuHong}
              onChange={(e) => setLyDoHuHong(e.target.value)}
              placeholder="Ví dụ: Gãy khung vợt trong lúc sử dụng"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-rose-900 cursor-pointer">
            <input
              type="checkbox"
              checked={xacNhanDenBu}
              onChange={(e) => setXacNhanDenBu(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Nhân viên xác nhận mức đền bù này để trừ tồn kho, lập phiếu báo hỏng và cộng vào hóa đơn
            lượt {huHongTarget.ma_dat}
          </label>
          <button
            type="button"
            disabled={isPending || !xacNhanDenBu || !lyDoHuHong.trim()}
            onClick={() => {
              setLoi(null);
              setThongBao(null);
              startTransition(async () => {
                const res = await xuLyHuHongDungCuAction({
                  phieuThueId: huHongTarget.id,
                  tinhTrang: mucDoHuHong === "mat" ? "mat" : "hu_hong",
                  mucDoHuHong,
                  mucDenXacNhan,
                  xacNhanDenBu,
                  lyDo: lyDoHuHong,
                  bangChung: bangChungHuHong,
                });
                if (!res.ok) {
                  setLoi(res.thongBao);
                  return;
                }
                setThongBao(res.thongBao);
                setHuHongTarget(null);
                router.refresh();
              });
            }}
            className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "Đang xử lý..." : "Xác nhận lập phiếu báo hỏng & cộng hóa đơn"}
          </button>
        </section>
      ) : null}

      {/* Cảnh báo tồn tối thiểu & Yêu cầu bổ sung kho (E4) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Cảnh báo tồn tối thiểu &amp; Yêu cầu bổ sung kho (E4)
          </h2>
          {matHangThap.length > 0 ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              {matHangThap.length} mặt hàng chạm ngưỡng tối thiểu
            </span>
          ) : null}
        </div>

        {matHangThap.length > 0 ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <strong>Cảnh báo tồn thấp:</strong>{" "}
            {matHangThap
              .map(
                (m) =>
                  `${m.ma_hang} - ${m.ten_hang} (còn ${m.so_luong_kha_dung}/${m.muc_canh_bao})`,
              )
              .join("; ")}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-4">
          <select
            value={bsHangHoaId}
            onChange={(e) => setBsHangHoaId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {matHang.map((m) => (
              <option key={m.id} value={m.id}>
                {m.ma_hang} - {m.ten_hang}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            value={bsSoLuong}
            onChange={(e) => setBsSoLuong(Number(e.target.value))}
            placeholder="Số lượng đề xuất"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={bsGhiChu}
            onChange={(e) => setBsGhiChu(e.target.value)}
            placeholder="Ghi chú đề xuất"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={isPending || !bsHangHoaId}
            onClick={() => {
              setLoi(null);
              setThongBao(null);
              startTransition(async () => {
                const res = await taoYeuCauBoSungKhoAction({
                  hangHoaId: bsHangHoaId,
                  soLuongDeXuat: bsSoLuong,
                  ghiChu: bsGhiChu,
                });
                if (!res.ok) {
                  setLoi(res.thongBao);
                  return;
                }
                setThongBao(res.thongBao);
                setBsGhiChu("");
                router.refresh();
              });
            }}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
          >
            Lập yêu cầu bổ sung
          </button>
        </div>

        {yeuCauBoSung.length > 0 ? (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 text-xs">
            {yeuCauBoSung.map((yc) => (
              <li key={yc.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <span>
                  <strong className="font-mono">{yc.ma_yeu_cau}</strong> · {yc.ten_hang} ×{" "}
                  {yc.so_luong_de_xuat} ({yc.trang_thai})
                </span>
                {yc.trang_thai === "cho_duyet" ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        const res = await capNhatYeuCauBoSungAction({
                          yeuCauId: yc.id,
                          trangThai: "da_duyet",
                        });
                        if (res.ok) setThongBao(res.thongBao);
                        else setLoi(res.thongBao);
                        router.refresh();
                      });
                    }}
                    className="rounded bg-emerald-700 px-2.5 py-1 font-semibold text-white cursor-pointer"
                  >
                    Duyệt yêu cầu
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* Phiếu báo hỏng tài sản (E5) */}
      {phieuBaoHong.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Phiếu báo hỏng tài sản (E5)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Mã phiếu</th>
                  <th className="px-4 py-2.5">Dụng cụ / Lượt đặt</th>
                  <th className="px-4 py-2.5">Mức độ</th>
                  <th className="px-4 py-2.5 text-right">Đề xuất</th>
                  <th className="px-4 py-2.5 text-right">Xác nhận đền</th>
                  <th className="px-4 py-2.5">Lý do</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {phieuBaoHong.map((bh) => (
                  <tr key={bh.id}>
                    <td className="px-4 py-2.5 font-mono font-semibold">{bh.ma_phieu}</td>
                    <td className="px-4 py-2.5">
                      {bh.ten_hang} × {bh.so_luong} ({bh.ma_dat})
                    </td>
                    <td className="px-4 py-2.5">
                      {bh.tinh_trang} ({bh.muc_do_hu_hong})
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {dinhDangTienVnd(bh.muc_den_de_xuat)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-rose-700">
                      {dinhDangTienVnd(bh.muc_den_xac_nhan)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{bh.ly_do}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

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
                        onClick={() => {
                          setHuHongTarget(pt);
                          setMucDoHuHong("nang");
                          const deXuat = denBuCalc.deXuatMucDen({
                            giaTriMuaMoi: pt.gia_tri_mua_moi,
                            tienCocMacDinh: pt.tien_coc_mac_dinh,
                            giaThue: pt.gia_thue,
                            soLuong: pt.so_luong,
                            mucDo: "nang",
                          });
                          setMucDenXacNhan(deXuat);
                          setXacNhanDenBu(false);
                          setLyDoHuHong("");
                          setBangChungHuHong("");
                        }}
                        className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Hư hỏng / Mất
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

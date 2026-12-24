"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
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

const NHAN_TINH_TRANG: Record<string, { readonly label: string; readonly tone: BadgeTone }> = {
  san_sang: { label: "Sẵn sàng", tone: "emerald" },
  dang_thue: { label: "Đang thuê", tone: "cobalt" },
  hu_hong_mat: { label: "Hư hỏng / Mất", tone: "crimson" },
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

  function handleNhanTra(phieuThueId: string, maDat: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await nhanTraDungCuAction({
        phieuThueId,
        maDat,
        hoanCoc: true,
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
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
        >
          {loi}
        </div>
      ) : null}
      {thongBao ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)]">
          {thongBao}
        </div>
      ) : null}

      {/* Form lập phiếu nhập / xuất / báo hỏng (E3) */}
      <Panel className="overflow-hidden">
        <PanelHeader title="Lập phiếu biến động kho (Nhập / Xuất / Báo hỏng)" />
        <form
          onSubmit={handleLapPhieu}
          className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div>
            <label
              htmlFor="loaiPhieu"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Loại phiếu
            </label>
            <select
              id="loaiPhieu"
              value={loaiPhieu}
              onChange={(e) => setLoaiPhieu(e.target.value as "nhap" | "xuat" | "bao_hong")}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              <option value="nhap">Phiếu nhập kho</option>
              <option value="xuat">Phiếu xuất kho</option>
              <option value="bao_hong">Phiếu báo hỏng/mất</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="hangHoaId"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Mặt hàng / Dụng cụ
            </label>
            <select
              id="hangHoaId"
              value={hangHoaId}
              onChange={(e) => setHangHoaId(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {matHang.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.ma_hang} – {m.ten_hang} (tồn {m.ton_kho}, khả dụng {m.so_luong_kha_dung})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="soLuongKho"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Số lượng
            </label>
            <input
              id="soLuongKho"
              type="number"
              min={1}
              value={soLuong}
              onChange={(e) => setSoLuong(Number(e.target.value))}
              required
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="donGiaKho"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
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
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <label
              htmlFor="ghiChuKho"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Ghi chú / Lý do biến động
            </label>
            <input
              id="ghiChuKho"
              type="text"
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Ví dụ: Nhập bổ sung nước suối đầu tuần"
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isPending || matHang.length === 0}
              className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
            >
              {isPending ? "Đang lưu..." : "Ghi nhận phiếu kho"}
            </button>
          </div>
        </form>
      </Panel>

      {/* Bảng tồn kho hiện tại */}
      <Panel className="overflow-hidden">
        <PanelHeader title="Tồn kho hàng hóa & dụng cụ" />
        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã hàng
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Tên hàng hóa / dụng cụ
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Loại
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Tồn kho
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Khả dụng
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Đơn giá
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Tình trạng
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {matHang.map((item) => {
                const sapHet = item.so_luong_kha_dung <= item.muc_canh_bao;
                const gia = item.loai === "ban_dut" ? item.gia_ban : item.gia_thue;
                const tt = NHAN_TINH_TRANG[item.tinh_trang] ?? {
                  label: item.tinh_trang,
                  tone: "neutral" as BadgeTone,
                };

                return (
                  <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-primary)]">
                      {item.ma_hang}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                      {item.ten_hang}{" "}
                      <span className="text-xs font-normal text-[var(--ink-muted)]">
                        ({item.don_vi})
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                      {NHAN_LOAI_HANG[item.loai] ?? item.loai}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                      {item.ton_kho}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <StatusBadge tone={sapHet ? "amber" : "emerald"} shape="tag">
                        <span className="font-ledger">{item.so_luong_kha_dung}</span>
                        {sapHet ? " (Thấp)" : ""}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                      {dinhDangTienVnd(gia)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone={tt.tone} dot>
                        {tt.label}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {huHongTarget ? (
        <Panel className="border-2 border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--status-crimson)]">
              Xử lý dụng cụ hư hỏng / mất (E5, T9):{" "}
              <span className="font-ledger">{huHongTarget.ma_phieu_thue}</span> ·{" "}
              {huHongTarget.ten_hang}
            </h2>
            <button
              type="button"
              onClick={() => setHuHongTarget(null)}
              className="text-xs font-semibold text-[var(--status-crimson)] underline cursor-pointer"
            >
              Đóng
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Mức độ hư hỏng
              </label>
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
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option value="nhe">Hư hỏng nhẹ (30% khấu hao)</option>
                <option value="nang">Hư hỏng nặng (70% khấu hao)</option>
                <option value="mat">Mất dụng cụ (100% khấu hao)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Mức đền bù đề xuất / xác nhận (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={mucDenXacNhan}
                onChange={(e) => setMucDenXacNhan(Number(e.target.value))}
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Chứng cứ / Ghi nhận hiện trường
              </label>
              <input
                type="text"
                value={bangChungHuHong}
                onChange={(e) => setBangChungHuHong(e.target.value)}
                placeholder="Ảnh biên bản / mô tả vết hỏng"
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
              Lý do hư hỏng / mất
            </label>
            <input
              type="text"
              value={lyDoHuHong}
              onChange={(e) => setLyDoHuHong(e.target.value)}
              placeholder="Ví dụ: Gãy khung vợt trong lúc sử dụng"
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--status-crimson)] cursor-pointer">
            <input
              type="checkbox"
              checked={xacNhanDenBu}
              onChange={(e) => setXacNhanDenBu(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-control)]"
            />
            Nhân viên xác nhận mức đền bù này để trừ tồn kho, lập phiếu báo hỏng và cộng vào hóa đơn
            lượt <span className="font-ledger">{huHongTarget.ma_dat}</span>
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
            className={buttonClasses({ variant: "danger", size: "md" })}
          >
            {isPending ? "Đang xử lý..." : "Xác nhận lập phiếu báo hỏng & cộng hóa đơn"}
          </button>
        </Panel>
      ) : null}

      {/* Cảnh báo tồn tối thiểu & Yêu cầu bổ sung kho (E4) */}
      <Panel className="overflow-hidden">
        <PanelHeader
          title="Cảnh báo tồn tối thiểu & Yêu cầu bổ sung kho (E4)"
          action={
            matHangThap.length > 0 ? (
              <StatusBadge tone="amber" dot>
                {matHangThap.length} mặt hàng chạm ngưỡng tối thiểu
              </StatusBadge>
            ) : null
          }
        />
        <div className="space-y-4 p-5">
          {matHangThap.length > 0 ? (
            <div className="rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-3 text-xs text-[var(--status-amber)]">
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
              aria-label="Mặt hàng cần bổ sung"
              value={bsHangHoaId}
              onChange={(e) => setBsHangHoaId(e.target.value)}
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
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
              aria-label="Số lượng bổ sung"
              value={bsSoLuong}
              onChange={(e) => setBsSoLuong(Number(e.target.value))}
              placeholder="Số lượng đề xuất"
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
            <input
              type="text"
              aria-label="Ghi chú bổ sung"
              value={bsGhiChu}
              onChange={(e) => setBsGhiChu(e.target.value)}
              placeholder="Ghi chú đề xuất"
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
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
              className={buttonClasses({ variant: "forest", size: "md" })}
            >
              Lập yêu cầu bổ sung
            </button>
          </div>

          {yeuCauBoSung.length > 0 ? (
            <ul className="divide-y divide-[var(--border-hairline)] text-xs">
              {yeuCauBoSung.map((yc) => (
                <li key={yc.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <span>
                    <strong className="font-ledger text-[var(--ink-primary)]">
                      {yc.ma_yeu_cau}
                    </strong>{" "}
                    · {yc.ten_hang} × <span className="font-ledger">{yc.so_luong_de_xuat}</span> (
                    {yc.trang_thai})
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
                      className={buttonClasses({ variant: "accent", size: "sm" })}
                    >
                      Duyệt yêu cầu
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Panel>

      {/* Phiếu báo hỏng tài sản (E5) */}
      {phieuBaoHong.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader title="Phiếu báo hỏng tài sản (E5)" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-xs">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5">
                    Mã phiếu
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Dụng cụ / Lượt đặt
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Mức độ
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Đề xuất
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Xác nhận đền
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Lý do
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {phieuBaoHong.map((bh) => (
                  <tr key={bh.id}>
                    <td className="px-4 py-2.5 font-ledger font-semibold text-[var(--ink-primary)]">
                      {bh.ma_phieu}
                    </td>
                    <td className="px-4 py-2.5">
                      {bh.ten_hang} × <span className="font-ledger">{bh.so_luong}</span> (
                      <span className="font-ledger">{bh.ma_dat}</span>)
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                      {bh.tinh_trang} ({bh.muc_do_hu_hong})
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger">
                      {dinhDangTienVnd(bh.muc_den_de_xuat)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--status-crimson)]">
                      {dinhDangTienVnd(bh.muc_den_xac_nhan)}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">{bh.ly_do}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {/* Dụng cụ đang cho thuê */}
      {dangThue.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader title="Dụng cụ đang cho thuê (E2)" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5">
                    Mã phiếu thuê
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Lượt đặt
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Dụng cụ
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    SL
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Cọc riêng
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Nhận trả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                {dangThue.map((pt) => (
                  <tr key={pt.id}>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-primary)]">
                      {pt.ma_phieu_thue}
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)]">
                      {pt.ma_dat}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                      {pt.ten_hang}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger">{pt.so_luong}</td>
                    <td className="px-4 py-2.5 text-right font-ledger">
                      {dinhDangTienVnd(pt.tien_coc_dung_cu)}
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleNhanTra(pt.id, pt.ma_dat)}
                        className={buttonClasses({ variant: "accent", size: "sm" })}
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
                        className={buttonClasses({ variant: "danger", size: "sm" })}
                      >
                        Hư hỏng / Mất
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {/* Lịch sử phiếu biến động kho */}
      <Panel className="overflow-hidden">
        <PanelHeader title="Nhật ký phiếu biến động kho gần nhất" />
        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã phiếu
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Loại
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Chi tiết hàng hóa
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Người lập
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thời điểm
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {lichSuPhieu.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                    {p.ma_phieu}
                  </td>
                  <td className="px-4 py-2.5 text-xs font-medium text-[var(--ink-secondary)]">
                    {NHAN_LOAI_PHIEU[p.loai_phieu] ?? p.loai_phieu}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                    {p.chi_tiet.map((ct, idx) => (
                      <span key={idx} className="block">
                        {ct.ten_hang} × <span className="font-ledger">{ct.so_luong}</span> (
                        <span className="font-ledger">{dinhDangTienVnd(ct.don_gia)}</span>)
                      </span>
                    ))}
                    {p.ghi_chu ? (
                      <span className="text-[var(--ink-muted)]">{p.ghi_chu}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                    {p.nhan_vien_ten}
                  </td>
                  <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-muted)] whitespace-nowrap">
                    {dinhDangNgayGioVN(p.created_at)}
                  </td>
                </tr>
              ))}
              {lichSuPhieu.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[var(--ink-muted)]">
                    Chưa có phiếu biến động kho nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

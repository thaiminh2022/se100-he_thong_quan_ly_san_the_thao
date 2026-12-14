"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { HoaDon } from "@/domain/hoa-don";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import {
  NHAN_TRANG_THAI_LUOT_DAT,
  NHAN_TRANG_THAI_THANH_TOAN,
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  dinhDangNgayGioVN,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import {
  apDungGiamGiaAction,
  apDungVoucherAction,
  banHangGanLuotDatAction,
  choThueDungCuAction,
  dongBoGiaoDichAction,
  nhanTraDungCuAction,
  thuTienTaiQuayAction,
  tichDiemLuotDatAction,
} from "@/lib/hoa-don/actions";

export interface ChiTietHoaDonRow {
  readonly id: string;
  readonly loai: "fb" | "thue_dung_cu" | "phi_phat_sinh" | "giam_gia";
  readonly ten_muc: string;
  readonly so_luong: number;
  readonly don_gia: number;
  readonly thanh_tien: number | null;
  readonly ma_giam_gia: string | null;
  readonly created_at: string;
}

export interface PhieuThueRow {
  readonly id: string;
  readonly ma_phieu_thue: string;
  readonly ten_hang: string;
  readonly so_luong: number;
  readonly don_gia_thue: number;
  readonly tien_coc_dung_cu: number;
  readonly trang_thai: "dang_thue" | "da_tra" | "hu_hong" | "mat";
  readonly da_hoan_coc_dung_cu: boolean;
}

export interface GiaoDichRow {
  readonly id: string;
  readonly ma_giao_dich: string;
  readonly loai: "thu" | "hoan" | "dieu_chinh";
  readonly phuong_thuc: string;
  readonly ma_tham_chieu: string | null;
  readonly so_tien: number;
  readonly trang_thai: "thanh_cong" | "cho_xu_ly" | "that_bai";
  readonly tien_khach_dua: number | null;
  readonly tien_tra_lai: number | null;
  readonly created_at: string;
}

export interface HangHoaOption {
  readonly id: string;
  readonly ma_hang: string;
  readonly ten_hang: string;
  readonly loai: "ban_dut" | "cho_thue";
  readonly don_vi: string;
  readonly so_luong_kha_dung: number;
  readonly gia_ban: number;
  readonly gia_thue: number;
  readonly tien_coc_mac_dinh: number;
}

interface HoaDonPanelProps {
  readonly vaiTro: VaiTroNhanVien;
  readonly caDangMo: { readonly id: string; readonly ma_ca: string } | null;
  readonly luotDat: {
    readonly id: string;
    readonly ma_dat: string;
    readonly bat_dau: string;
    readonly ket_thuc: string;
    readonly tien_san: number;
    readonly tien_coc_yeu_cau: number;
    readonly trang_thai: TrangThaiLuotDat;
    readonly trang_thai_thanh_toan: TrangThaiThanhToan;
    readonly san_ten: string;
    readonly khach_hang_ten: string;
    readonly khach_hang_sdt: string | null;
  };
  readonly chiTiet: readonly ChiTietHoaDonRow[];
  readonly phieuThue: readonly PhieuThueRow[];
  readonly giaoDich: readonly GiaoDichRow[];
  readonly danhMucHang: readonly HangHoaOption[];
}

const NHAN_PHUONG_THUC: Record<string, string> = {
  cong_online_gia_lap: "Cổng online (giả lập)",
  tien_mat: "Tiền mặt",
  pos_gia_lap: "POS (giả lập)",
  qr_tinh_gia_lap: "QR tĩnh (giả lập)",
};

export function HoaDonPanel({
  vaiTro,
  caDangMo,
  luotDat,
  chiTiet,
  phieuThue,
  giaoDich,
  danhMucHang,
}: HoaDonPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const hoaDon = useMemo(() => {
    const cocDungCu = phieuThue
      .filter((p) => p.trang_thai === "dang_thue" || !p.da_hoan_coc_dung_cu)
      .reduce((sum, p) => sum + p.tien_coc_dung_cu, 0);

    return new HoaDon({
      tienSan: luotDat.tien_san,
      cocDungCu,
      cacDichVu: chiTiet
        .filter((c) => c.loai === "fb" || c.loai === "thue_dung_cu")
        .map((c) => ({
          ten: c.ten_muc,
          loai: c.loai === "fb" ? "fb" : "thue_dung_cu",
          soLuong: c.so_luong,
          donGia: c.don_gia,
        })),
      cacPhiPhatSinh: chiTiet
        .filter((c) => c.loai === "phi_phat_sinh")
        .map((c) => ({
          moTa: c.ten_muc,
          soTien: c.so_luong * c.don_gia,
        })),
      cacGiamGia: chiTiet
        .filter((c) => c.loai === "giam_gia")
        .map((c) => ({
          ma: c.ma_giam_gia ?? undefined,
          loai: "so_tien" as const,
          soTien: c.so_luong * c.don_gia,
        })),
      cacGiaoDich: giaoDich
        .filter((g) => g.loai === "thu" || g.loai === "hoan")
        .map((g) => ({
          loai: g.loai === "hoan" ? "hoan" : "thu",
          trangThai: g.trang_thai,
          soTien: g.so_tien,
        })),
    });
  }, [luotDat.tien_san, chiTiet, phieuThue, giaoDich]);

  // State thu tiền tại quầy
  const [soTienThu, setSoTienThu] = useState(() => Math.max(0, hoaDon.conPhaiThu));
  const [phuongThuc, setPhuongThuc] = useState<"tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap">(
    "tien_mat",
  );
  const [tienKhachDua, setTienKhachDua] = useState(() => Math.max(0, hoaDon.conPhaiThu));
  const [maThamChieu, setMaThamChieu] = useState("");

  // State bán F&B
  const hangBanDut = danhMucHang.filter((h) => h.loai === "ban_dut" && h.so_luong_kha_dung > 0);
  const [fbId, setFbId] = useState(hangBanDut[0]?.id ?? "");
  const [fbSoLuong, setFbSoLuong] = useState(1);

  // State cho thuê dụng cụ
  const hangChoThue = danhMucHang.filter((h) => h.loai === "cho_thue" && h.so_luong_kha_dung > 0);
  const [thueId, setThueId] = useState(hangChoThue[0]?.id ?? "");
  const [thueSoLuong, setThueSoLuong] = useState(1);

  // State giảm giá & voucher
  const [tenGiamGia, setTenGiamGia] = useState("Giảm giá ưu đãi");
  const [maVoucherInput, setMaVoucherInput] = useState("");
  const [maGiamGia, setMaGiamGia] = useState("");
  const [soTienGiam, setSoTienGiam] = useState(0);

  const coTheThu = vaiTro === "chu_trung_tam" || vaiTro === "le_tan";
  const tienTraLai = phuongThuc === "tien_mat" ? Math.max(0, tienKhachDua - soTienThu) : 0;

  function handleThuTien(e: React.FormEvent) {
    e.preventDefault();
    setLoi(null);
    setThongBao(null);
    const idempotencyKey = `GD-QUAY-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    startTransition(async () => {
      const kq = await thuTienTaiQuayAction({
        luotDatId: luotDat.id,
        maDat: luotDat.ma_dat,
        soTien: soTienThu,
        phuongThuc,
        maThamChieu: phuongThuc === "tien_mat" ? undefined : maThamChieu,
        tienKhachDua: phuongThuc === "tien_mat" ? tienKhachDua : undefined,
        idempotencyKey,
      });

      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã thu ${dinhDangTienVnd(soTienThu)} thành công.`);
      setMaThamChieu("");
      router.refresh();
    });
  }

  function handleBanFb(e: React.FormEvent) {
    e.preventDefault();
    if (!fbId) return;
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await banHangGanLuotDatAction({
        luotDatId: luotDat.id,
        maDat: luotDat.ma_dat,
        hangHoaId: fbId,
        soLuong: fbSoLuong,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã thêm F&B/phụ kiện vào hóa đơn và trừ tồn kho.");
      router.refresh();
    });
  }

  function handleChoThue(e: React.FormEvent) {
    e.preventDefault();
    if (!thueId) return;
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await choThueDungCuAction({
        luotDatId: luotDat.id,
        maDat: luotDat.ma_dat,
        hangHoaId: thueId,
        soLuong: thueSoLuong,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã lập phiếu cho thuê dụng cụ và cộng phí thuê vào hóa đơn.");
      router.refresh();
    });
  }

  function handleNhanTra(phieuThueId: string, tinhTrangTra: "da_tra" | "hu_hong" | "mat") {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await nhanTraDungCuAction({
        phieuThueId,
        maDat: luotDat.ma_dat,
        tinhTrangTra,
        hoanCoc: tinhTrangTra === "da_tra",
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật nhận trả dụng cụ.");
      router.refresh();
    });
  }

  function handleGiamGia(e: React.FormEvent) {
    e.preventDefault();
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await apDungGiamGiaAction({
        luotDatId: luotDat.id,
        maDat: luotDat.ma_dat,
        tenMuc: tenGiamGia,
        soTien: soTienGiam,
        maGiamGia,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã áp dụng giảm giá vào hóa đơn.");
      setSoTienGiam(0);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {!caDangMo && coTheThu ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 print:hidden">
          <p>
            <strong>Chưa mở ca làm:</strong> Bạn cần mở ca trước khi thu tiền tại quầy (G1).
          </p>
          <Link
            href="/le-tan/ca-lam"
            className="rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Mở ca ngay →
          </Link>
        </div>
      ) : null}

      {loi ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 print:hidden"
        >
          {loi}
        </div>
      ) : null}

      {thongBao ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden">
          {thongBao}
        </div>
      ) : null}

      {/* Phiếu thanh toán nội bộ (D3, D7) */}
      <section
        data-testid="phieu-thanh-toan-noi-bo"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs print:border-0 print:shadow-none space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              Thanh toán thử nghiệm
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Phiếu thanh toán nội bộ · {luotDat.ma_dat}
            </h2>
            <p className="text-xs text-slate-600">
              Sân: {luotDat.san_ten} · {dinhDangNgayGioVN(luotDat.bat_dau)} –{" "}
              {dinhDangNgayGioVN(luotDat.ket_thuc)}
            </p>
            <p className="text-xs text-slate-600">
              Khách: {luotDat.khach_hang_ten}
              {luotDat.khach_hang_sdt ? ` (${luotDat.khach_hang_sdt})` : ""}
            </p>
          </div>

          <div className="text-right space-y-1">
            <p className="text-xs text-slate-500">
              Lượt đặt: <strong>{NHAN_TRANG_THAI_LUOT_DAT[luotDat.trang_thai]}</strong>
            </p>
            <p className="text-xs text-slate-500">
              Thanh toán:{" "}
              <strong>{NHAN_TRANG_THAI_THANH_TOAN[luotDat.trang_thai_thanh_toan]}</strong>
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 print:hidden cursor-pointer"
            >
              In phiếu nội bộ
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2 text-left">Khoản mục</th>
                <th className="px-3 py-2 text-right">SL</th>
                <th className="px-3 py-2 text-right">Đơn giá</th>
                <th className="px-3 py-2 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-3 py-2 font-medium text-slate-900">Tiền thuê sân</td>
                <td className="px-3 py-2 text-right">1</td>
                <td className="px-3 py-2 text-right">{dinhDangTienVnd(luotDat.tien_san)}</td>
                <td className="px-3 py-2 text-right font-semibold">
                  {dinhDangTienVnd(luotDat.tien_san)}
                </td>
              </tr>
              {chiTiet.map((ct) => {
                const thanhTien = ct.thanh_tien ?? ct.so_luong * ct.don_gia;
                const laGiam = ct.loai === "giam_gia";
                return (
                  <tr key={ct.id}>
                    <td className="px-3 py-2 text-slate-800">
                      {ct.ten_muc}
                      {ct.ma_giam_gia ? ` (${ct.ma_giam_gia})` : ""}
                    </td>
                    <td className="px-3 py-2 text-right">{ct.so_luong}</td>
                    <td className="px-3 py-2 text-right">{dinhDangTienVnd(ct.don_gia)}</td>
                    <td
                      className={`px-3 py-2 text-right font-semibold ${
                        laGiam ? "text-emerald-700" : ""
                      }`}
                    >
                      {laGiam ? `-${dinhDangTienVnd(thanhTien)}` : dinhDangTienVnd(thanhTien)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2">
          <div className="space-y-1 text-xs text-slate-600">
            <p>
              Cọc dụng cụ theo dõi riêng (không tính vào doanh thu thuê):{" "}
              <strong className="text-slate-900">{dinhDangTienVnd(hoaDon.cocDungCu)}</strong>
            </p>
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
              Lưu ý pháp lý (D7): Chứng từ này là <strong>phiếu thanh toán nội bộ</strong>, không
              phải hóa đơn điện tử hợp pháp.
            </p>
          </div>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Tổng phải trả</dt>
              <dd className="font-bold text-slate-900">{dinhDangTienVnd(hoaDon.tongPhaiTra)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Đã thu thành công</dt>
              <dd className="font-medium text-emerald-700">
                {dinhDangTienVnd(hoaDon.tongThuThanhCong)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Đã hoàn thành công</dt>
              <dd className="font-medium text-slate-700">
                {dinhDangTienVnd(hoaDon.tongHoanThanhCong)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base">
              <dt className="font-bold text-slate-900">
                {hoaDon.conPhaiThu < 0 ? "Tiền cần hoàn lại" : "Còn phải thu"}
              </dt>
              <dd
                data-testid="con-phai-thu"
                className={`font-bold ${
                  hoaDon.conPhaiThu > 0
                    ? "text-amber-700"
                    : hoaDon.conPhaiThu < 0
                      ? "text-rose-700"
                      : "text-emerald-700"
                }`}
              >
                {dinhDangTienVnd(hoaDon.conPhaiThu < 0 ? hoaDon.tienCanHoan : hoaDon.conPhaiThu)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Thu tiền tại quầy (D2) */}
      {coTheThu ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 print:hidden">
          <h3 className="text-base font-bold text-slate-900">
            Thu tiền tại quầy (D2 · Ca {caDangMo?.ma_ca ?? "chưa mở"})
          </h3>
          <form onSubmit={handleThuTien} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="phuongThuc" className="block text-xs font-semibold text-slate-700">
                Phương thức thu
              </label>
              <select
                id="phuongThuc"
                value={phuongThuc}
                onChange={(e) =>
                  setPhuongThuc(e.target.value as "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap")
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="tien_mat">Tiền mặt</option>
                <option value="pos_gia_lap">POS (giả lập)</option>
                <option value="qr_tinh_gia_lap">QR tĩnh (giả lập)</option>
              </select>
            </div>

            <div>
              <label htmlFor="soTienThu" className="block text-xs font-semibold text-slate-700">
                Số tiền thu (VNĐ)
              </label>
              <input
                id="soTienThu"
                type="number"
                min={1000}
                step={1000}
                value={soTienThu}
                onChange={(e) => setSoTienThu(Number(e.target.value))}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {phuongThuc === "tien_mat" ? (
              <>
                <div>
                  <label
                    htmlFor="tienKhachDua"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Tiền khách đưa (VNĐ)
                  </label>
                  <input
                    id="tienKhachDua"
                    type="number"
                    min={0}
                    step={1000}
                    value={tienKhachDua}
                    onChange={(e) => setTienKhachDua(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end">
                  <div className="w-full rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    Tiền trả lại khách: <strong>{dinhDangTienVnd(tienTraLai)}</strong>
                  </div>
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label htmlFor="maThamChieu" className="block text-xs font-semibold text-slate-700">
                  Mã tham chiếu giao dịch POS / QR (bắt buộc)
                </label>
                <input
                  id="maThamChieu"
                  type="text"
                  value={maThamChieu}
                  onChange={(e) => setMaThamChieu(e.target.value)}
                  required
                  placeholder="Ví dụ: POS-998811 hoặc VCB-123456"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={isPending || !caDangMo || soTienThu <= 0}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Đang ghi nhận..." : "Xác nhận thu tiền"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Bán F&B, Thuê dụng cụ, Giảm giá */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 print:hidden">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Bán nước / F&amp;B (E1)</h3>
          <form onSubmit={handleBanFb} className="space-y-3">
            <select
              value={fbId}
              onChange={(e) => setFbId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {hangBanDut.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.ten_hang} ({dinhDangTienVnd(h.gia_ban)} · còn {h.so_luong_kha_dung})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={fbSoLuong}
              onChange={(e) => setFbSoLuong(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={isPending || hangBanDut.length === 0}
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              Thêm vào hóa đơn
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Cho thuê dụng cụ (E2)</h3>
          <form onSubmit={handleChoThue} className="space-y-3">
            <select
              value={thueId}
              onChange={(e) => setThueId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {hangChoThue.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.ten_hang} (thuê {dinhDangTienVnd(h.gia_thue)} · còn {h.so_luong_kha_dung})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={thueSoLuong}
              onChange={(e) => setThueSoLuong(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={isPending || hangChoThue.length === 0}
              className="w-full rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 cursor-pointer"
            >
              Lập phiếu thuê
            </button>
          </form>
        </section>

        {coTheThu ? (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Áp dụng giảm giá (D3)</h3>
            <form onSubmit={handleGiamGia} className="space-y-3">
              <input
                type="text"
                value={tenGiamGia}
                onChange={(e) => setTenGiamGia(e.target.value)}
                placeholder="Tên khoản giảm"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={maGiamGia}
                  onChange={(e) => setMaGiamGia(e.target.value)}
                  placeholder="Mã (nếu có)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={soTienGiam}
                  onChange={(e) => setSoTienGiam(Number(e.target.value))}
                  placeholder="Số tiền"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={isPending || soTienGiam <= 0}
                className="w-full rounded-lg border border-emerald-600 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 cursor-pointer"
              >
                Áp dụng giảm giá
              </button>
            </form>

            <div className="mt-4 border-t border-slate-200 pt-3 space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Áp dụng mã Voucher đã duyệt (F2)
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={maVoucherInput}
                  onChange={(e) => setMaVoucherInput(e.target.value)}
                  placeholder="Nhập mã voucher..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase"
                />
                <button
                  type="button"
                  disabled={isPending || !maVoucherInput.trim()}
                  onClick={() => {
                    setLoi(null);
                    setThongBao(null);
                    startTransition(async () => {
                      const kq = await apDungVoucherAction({
                        luotDatId: luotDat.id,
                        maDat: luotDat.ma_dat,
                        maVoucher: maVoucherInput,
                      });
                      if (!kq.ok) {
                        setLoi(kq.thongBao);
                        return;
                      }
                      setThongBao("Đã áp dụng voucher hợp lệ vào hóa đơn.");
                      setMaVoucherInput("");
                      router.refresh();
                    });
                  }}
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                >
                  Áp dụng
                </button>
              </div>
            </div>

            {luotDat.trang_thai === "hoan_thanh" ? (
              <div className="mt-3 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setLoi(null);
                    setThongBao(null);
                    startTransition(async () => {
                      const kq = await tichDiemLuotDatAction({
                        luotDatId: luotDat.id,
                        maDat: luotDat.ma_dat,
                      });
                      if (!kq.ok) {
                        setLoi(kq.thongBao);
                        return;
                      }
                      const duLieu = kq.duLieu as { so_diem_cong?: number; thong_bao?: string };
                      setThongBao(
                        duLieu.thong_bao ??
                          `Đã tích ${duLieu.so_diem_cong ?? 0} điểm thưởng cho khách hàng.`,
                      );
                      router.refresh();
                    });
                  }}
                  className="w-full rounded-lg border border-sky-600 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50 cursor-pointer"
                >
                  Chốt tích điểm hội viên (F2)
                </button>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Phiếu thuê dụng cụ gắn lượt đặt */}
      {phieuThue.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print:hidden">
          <div className="border-b border-slate-200 px-5 py-3">
            <h3 className="text-sm font-bold text-slate-900">Phiếu thuê dụng cụ</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Mã phiếu &amp; Dụng cụ</th>
                  <th className="px-4 py-2 text-right">SL</th>
                  <th className="px-4 py-2 text-right">Cọc riêng</th>
                  <th className="px-4 py-2">Trạng thái</th>
                  <th className="px-4 py-2 text-right">Nhận trả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {phieuThue.map((pt) => (
                  <tr key={pt.id}>
                    <td className="px-4 py-2">
                      <span className="font-mono text-xs font-semibold">{pt.ma_phieu_thue}</span> ·{" "}
                      {pt.ten_hang}
                    </td>
                    <td className="px-4 py-2 text-right">{pt.so_luong}</td>
                    <td className="px-4 py-2 text-right">{dinhDangTienVnd(pt.tien_coc_dung_cu)}</td>
                    <td className="px-4 py-2 text-xs">{pt.trang_thai}</td>
                    <td className="px-4 py-2 text-right space-x-1">
                      {pt.trang_thai === "dang_thue" ? (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleNhanTra(pt.id, "da_tra")}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Trả đủ
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleNhanTra(pt.id, "hu_hong")}
                            className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                          >
                            Hư hỏng/Mất
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-500">Đã xử lý</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Lịch sử giao dịch */}
      {giaoDich.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print:hidden">
          <div className="border-b border-slate-200 px-5 py-3">
            <h3 className="text-sm font-bold text-slate-900">Giao dịch thanh toán bất biến</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Mã GD</th>
                  <th className="px-4 py-2 text-left">Loại</th>
                  <th className="px-4 py-2 text-left">Phương thức</th>
                  <th className="px-4 py-2 text-left">Trạng thái</th>
                  <th className="px-4 py-2 text-left">Mã tham chiếu</th>
                  <th className="px-4 py-2 text-right">Số tiền</th>
                  <th className="px-4 py-2 text-left">Thời điểm</th>
                  <th className="px-4 py-2 text-right">Đồng bộ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {giaoDich.map((gd) => (
                  <tr key={gd.id}>
                    <td className="px-4 py-2 font-mono text-xs">{gd.ma_giao_dich}</td>
                    <td className="px-4 py-2 text-xs">{gd.loai}</td>
                    <td className="px-4 py-2 text-xs">
                      {NHAN_PHUONG_THUC[gd.phuong_thuc] ?? gd.phuong_thuc}
                    </td>
                    <td className="px-4 py-2 text-xs">{gd.trang_thai}</td>
                    <td className="px-4 py-2 font-mono text-xs">{gd.ma_tham_chieu ?? "—"}</td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {dinhDangTienVnd(gd.so_tien)}
                    </td>
                    <td className="px-4 py-2 text-xs text-slate-500">
                      {dinhDangNgayGioVN(gd.created_at)}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {gd.trang_thai === "cho_xu_ly" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setLoi(null);
                            setThongBao(null);
                            startTransition(async () => {
                              const kq = await dongBoGiaoDichAction({
                                maGiaoDich: gd.ma_giao_dich,
                                maDat: luotDat.ma_dat,
                              });
                              if (!kq.ok) {
                                setLoi(kq.thongBao);
                                return;
                              }
                              setThongBao(`Đã đồng bộ giao dịch ${gd.ma_giao_dich}.`);
                              router.refresh();
                            });
                          }}
                          className="rounded bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                        >
                          Đồng bộ giao dịch
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

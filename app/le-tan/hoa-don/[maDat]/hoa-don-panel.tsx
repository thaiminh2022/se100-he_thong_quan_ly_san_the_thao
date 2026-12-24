"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { HoaDon } from "@/domain/hoa-don";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import {
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  dinhDangNgayGioVN,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import {
  nhanLoaiGiaoDich,
  nhanPhuongThucThanhToan,
  nhanTrangThaiGiaoDich,
  nhanTrangThaiLuotDat,
  nhanTrangThaiThanhToan,
} from "@/lib/ui/status-labels";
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

  // Sổ thanh toán chỉ thêm: đồng bộ ghi dòng "<mã>-SYNC" mới, dòng gốc vẫn "cho_xu_ly".
  const maGiaoDichDaDongBo = useMemo(
    () =>
      new Set(
        giaoDich
          .filter((gd) => gd.ma_giao_dich.endsWith("-SYNC"))
          .map((gd) => gd.ma_giao_dich.slice(0, -"-SYNC".length)),
      ),
    [giaoDich],
  );

  // State thu tiền tại quầy
  const soDu = Math.max(0, hoaDon.conPhaiThu);
  const [soDuTruoc, setSoDuTruoc] = useState(soDu);
  const [soTienThu, setSoTienThu] = useState(soDu);
  const [phuongThuc, setPhuongThuc] = useState<"tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap">(
    "tien_mat",
  );
  const [tienKhachDua, setTienKhachDua] = useState(soDu);
  const [maThamChieu, setMaThamChieu] = useState("");

  if (soDu !== soDuTruoc) {
    setSoDuTruoc(soDu);
    setSoTienThu(soDu);
    setTienKhachDua(soDu);
  }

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

  function handleNhanTra(phieuThueId: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await nhanTraDungCuAction({
        phieuThueId,
        maDat: luotDat.ma_dat,
        hoanCoc: true,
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-4 text-sm text-[var(--status-amber)] print:hidden">
          <p>
            <strong>Chưa mở ca làm:</strong> Bạn cần mở ca trước khi thu tiền tại quầy (G1).
          </p>
          <Link href="/le-tan/ca-lam" className={buttonClasses({ variant: "forest", size: "sm" })}>
            Mở ca ngay →
          </Link>
        </div>
      ) : null}

      {loi ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)] print:hidden"
        >
          {loi}
        </div>
      ) : null}

      {thongBao ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)] print:hidden">
          {thongBao}
        </div>
      ) : null}

      {/* Phiếu thanh toán nội bộ (D3, D7) */}
      <section
        data-testid="phieu-thanh-toan-noi-bo"
        className="rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 print:border-0 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <StatusBadge tone="amber">Thanh toán thử nghiệm</StatusBadge>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--ink-primary)]">
              Phiếu thanh toán nội bộ · <span className="font-ledger">{luotDat.ma_dat}</span>
            </h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              Sân: {luotDat.san_ten} ·{" "}
              <span className="font-ledger">
                {dinhDangNgayGioVN(luotDat.bat_dau)} – {dinhDangNgayGioVN(luotDat.ket_thuc)}
              </span>
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Khách: {luotDat.khach_hang_ten}
              {luotDat.khach_hang_sdt ? ` (${luotDat.khach_hang_sdt})` : ""}
            </p>
          </div>

          <div className="text-right space-y-1.5">
            <div className="flex items-center justify-end gap-2 text-xs text-[var(--ink-muted)]">
              <span>Lượt đặt:</span>
              <StatusBadge tone={nhanTrangThaiLuotDat(luotDat.trang_thai).tone} dot>
                {nhanTrangThaiLuotDat(luotDat.trang_thai).label}
              </StatusBadge>
            </div>
            <div className="flex items-center justify-end gap-2 text-xs text-[var(--ink-muted)]">
              <span>Thanh toán:</span>
              <StatusBadge
                tone={nhanTrangThaiThanhToan(luotDat.trang_thai_thanh_toan).tone}
                shape="tag"
              >
                {nhanTrangThaiThanhToan(luotDat.trang_thai_thanh_toan).label}
              </StatusBadge>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className: "mt-1 print:hidden",
              })}
            >
              In phiếu nội bộ
            </button>
          </div>
        </div>

        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-3 py-2 text-left">
                  Khoản mục
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  SL
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Đơn giá
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Thành tiền
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              <tr>
                <td className="px-3 py-2 font-medium text-[var(--ink-primary)]">Tiền thuê sân</td>
                <td className="px-3 py-2 text-right font-ledger">1</td>
                <td className="px-3 py-2 text-right font-ledger">
                  {dinhDangTienVnd(luotDat.tien_san)}
                </td>
                <td className="px-3 py-2 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                  {dinhDangTienVnd(luotDat.tien_san)}
                </td>
              </tr>
              {chiTiet.map((ct) => {
                const thanhTien = ct.thanh_tien ?? ct.so_luong * ct.don_gia;
                const laGiam = ct.loai === "giam_gia";
                return (
                  <tr key={ct.id}>
                    <td className="px-3 py-2 text-[var(--ink-primary)]">
                      {ct.ten_muc}
                      {ct.ma_giam_gia ? (
                        <span className="font-ledger text-xs text-[var(--ink-muted)]">
                          {" "}
                          ({ct.ma_giam_gia})
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 text-right font-ledger">{ct.so_luong}</td>
                    <td className="px-3 py-2 text-right font-ledger">
                      {dinhDangTienVnd(ct.don_gia)}
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-ledger font-semibold ${
                        laGiam ? "text-[var(--emerald-ink)]" : "text-[var(--ink-primary)]"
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

        <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 text-sm sm:grid-cols-2">
          <div className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
            <p>
              Cọc dụng cụ theo dõi riêng (không tính vào doanh thu thuê):{" "}
              <strong className="font-ledger text-[var(--ink-primary)]">
                {dinhDangTienVnd(hoaDon.cocDungCu)}
              </strong>
            </p>
            <p className="border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
              Lưu ý pháp lý (D7): Chứng từ này là <strong>phiếu thanh toán nội bộ</strong>, không
              phải hóa đơn điện tử hợp pháp.
            </p>
          </div>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Tổng phải trả</dt>
              <dd className="font-ledger font-bold text-[var(--ink-primary)]">
                {dinhDangTienVnd(hoaDon.tongPhaiTra)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Đã thu thành công</dt>
              <dd className="font-ledger font-medium text-[var(--emerald-ink)]">
                {dinhDangTienVnd(hoaDon.tongThuThanhCong)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Đã hoàn thành công</dt>
              <dd className="font-ledger font-medium text-[var(--ink-secondary)]">
                {dinhDangTienVnd(hoaDon.tongHoanThanhCong)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border-hairline)] pt-1.5 text-base">
              <dt className="font-bold text-[var(--ink-primary)]">
                {hoaDon.conPhaiThu < 0 ? "Tiền cần hoàn lại" : "Còn phải thu"}
              </dt>
              <dd
                data-testid="con-phai-thu"
                className={`font-ledger font-bold ${
                  hoaDon.conPhaiThu > 0
                    ? "text-[var(--status-amber)]"
                    : hoaDon.conPhaiThu < 0
                      ? "text-[var(--status-crimson)]"
                      : "text-[var(--emerald-ink)]"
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
        <Panel className="overflow-hidden print:hidden">
          <PanelHeader title={`Thu tiền tại quầy (D2 · Ca ${caDangMo?.ma_ca ?? "chưa mở"})`} />
          <form onSubmit={handleThuTien} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="phuongThuc"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Phương thức thu
              </label>
              <select
                id="phuongThuc"
                value={phuongThuc}
                onChange={(e) =>
                  setPhuongThuc(e.target.value as "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap")
                }
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option value="tien_mat">Tiền mặt</option>
                <option value="pos_gia_lap">POS (giả lập)</option>
                <option value="qr_tinh_gia_lap">QR tĩnh (giả lập)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="soTienThu"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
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
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            {phuongThuc === "tien_mat" ? (
              <>
                <div>
                  <label
                    htmlFor="tienKhachDua"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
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
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
                  />
                </div>
                <div className="flex items-end">
                  <div className="w-full border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--ink-secondary)]">
                    Tiền trả lại khách:{" "}
                    <strong className="font-ledger text-[var(--ink-primary)]">
                      {dinhDangTienVnd(tienTraLai)}
                    </strong>
                  </div>
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label
                  htmlFor="maThamChieu"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Mã tham chiếu giao dịch POS / QR (bắt buộc)
                </label>
                <input
                  id="maThamChieu"
                  type="text"
                  value={maThamChieu}
                  onChange={(e) => setMaThamChieu(e.target.value)}
                  required
                  placeholder="Ví dụ: POS-998811 hoặc VCB-123456"
                  className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                />
              </div>
            )}

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={isPending || !caDangMo || soTienThu <= 0}
                className={buttonClasses({ variant: "accent", size: "md" })}
              >
                {isPending ? "Đang ghi nhận..." : "Xác nhận thu tiền"}
              </button>
            </div>
          </form>
        </Panel>
      ) : null}

      {/* Bán F&B, Thuê dụng cụ, Giảm giá */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 print:hidden">
        <Panel className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">Bán nước / F&amp;B (E1)</h3>
          <form onSubmit={handleBanFb} className="space-y-3">
            <select
              aria-label="Mặt hàng"
              value={fbId}
              onChange={(e) => setFbId(e.target.value)}
              className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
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
              aria-label="Số lượng bán"
              value={fbSoLuong}
              onChange={(e) => setFbSoLuong(Number(e.target.value))}
              className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
            <button
              type="submit"
              disabled={isPending || hangBanDut.length === 0}
              className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
            >
              Thêm vào hóa đơn
            </button>
          </form>
        </Panel>

        <Panel className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">Cho thuê dụng cụ (E2)</h3>
          <form onSubmit={handleChoThue} className="space-y-3">
            <select
              aria-label="Dụng cụ"
              value={thueId}
              onChange={(e) => setThueId(e.target.value)}
              className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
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
              aria-label="Số lượng thuê"
              value={thueSoLuong}
              onChange={(e) => setThueSoLuong(Number(e.target.value))}
              className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
            />
            <button
              type="submit"
              disabled={isPending || hangChoThue.length === 0}
              className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
            >
              Lập phiếu thuê
            </button>
          </form>
        </Panel>

        {coTheThu ? (
          <Panel className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">Áp dụng giảm giá (D3)</h3>
            <form onSubmit={handleGiamGia} className="space-y-3">
              <input
                type="text"
                value={tenGiamGia}
                onChange={(e) => setTenGiamGia(e.target.value)}
                placeholder="Tên khoản giảm"
                className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={maGiamGia}
                  onChange={(e) => setMaGiamGia(e.target.value)}
                  placeholder="Mã (nếu có)"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                />
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={soTienGiam}
                  onChange={(e) => setSoTienGiam(Number(e.target.value))}
                  placeholder="Số tiền"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                />
              </div>
              <button
                type="submit"
                disabled={isPending || soTienGiam <= 0}
                className={buttonClasses({ variant: "secondary", size: "md", className: "w-full" })}
              >
                Áp dụng giảm giá
              </button>
            </form>

            <div className="mt-4 border-t border-[var(--border-hairline)] pt-3 space-y-2">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Áp dụng mã Voucher đã duyệt (F2)
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={maVoucherInput}
                  onChange={(e) => setMaVoucherInput(e.target.value)}
                  placeholder="Nhập mã voucher..."
                  className="flex-1 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-ledger uppercase text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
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
                  className={buttonClasses({ variant: "accent", size: "sm" })}
                >
                  Áp dụng
                </button>
              </div>
            </div>

            {luotDat.trang_thai === "hoan_thanh" ? (
              <div className="mt-3 border-t border-[var(--border-hairline)] pt-3">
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
                  className={buttonClasses({
                    variant: "secondary",
                    size: "sm",
                    className: "w-full",
                  })}
                >
                  Chốt tích điểm hội viên (F2)
                </button>
              </div>
            ) : null}
          </Panel>
        ) : null}
      </div>

      {/* Phiếu thuê dụng cụ gắn lượt đặt */}
      {phieuThue.length > 0 ? (
        <Panel className="overflow-hidden print:hidden">
          <PanelHeader title="Phiếu thuê dụng cụ" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2 text-left">
                    Mã phiếu &amp; Dụng cụ
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    SL
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Cọc riêng
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Nhận trả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {phieuThue.map((pt) => (
                  <tr key={pt.id}>
                    <td className="px-4 py-2">
                      <span className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                        {pt.ma_phieu_thue}
                      </span>{" "}
                      · {pt.ten_hang}
                    </td>
                    <td className="px-4 py-2 text-right font-ledger">{pt.so_luong}</td>
                    <td className="px-4 py-2 text-right font-ledger">
                      {dinhDangTienVnd(pt.tien_coc_dung_cu)}
                    </td>
                    <td className="px-4 py-2 text-xs text-[var(--ink-secondary)]">
                      {pt.trang_thai}
                    </td>
                    <td className="px-4 py-2 text-right space-x-1">
                      {pt.trang_thai === "dang_thue" ? (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleNhanTra(pt.id)}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Trả đủ
                          </button>
                          {/* E5: hư/mất phải qua đề xuất khấu hao + xác nhận tại /vat-tu */}
                          <span className="block text-xs text-[var(--ink-muted)]">
                            Hư hỏng/mất: báo Quản lý vật tư xử lý đền bù
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-[var(--ink-muted)]">Đã xử lý</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {/* Lịch sử giao dịch */}
      {giaoDich.length > 0 ? (
        <Panel className="overflow-hidden print:hidden">
          <PanelHeader title="Giao dịch thanh toán bất biến" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2 text-left">
                    Mã GD
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Loại
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Phương thức
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Mã tham chiếu
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Số tiền
                  </th>
                  <th scope="col" className="px-4 py-2 text-left">
                    Thời điểm
                  </th>
                  <th scope="col" className="px-4 py-2 text-right">
                    Đồng bộ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {giaoDich.map((gd) => {
                  const loaiGd = nhanLoaiGiaoDich(gd.loai);
                  const ttGd = nhanTrangThaiGiaoDich(gd.trang_thai);
                  return (
                    <tr key={gd.id}>
                      <td className="px-4 py-2 font-ledger text-xs text-[var(--ink-primary)]">
                        {gd.ma_giao_dich}
                      </td>
                      <td className="px-4 py-2 text-xs">
                        <StatusBadge tone={loaiGd.tone} shape="tag">
                          {loaiGd.label}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-2 text-xs text-[var(--ink-secondary)]">
                        {nhanPhuongThucThanhToan(gd.phuong_thuc)}
                      </td>
                      <td className="px-4 py-2 text-xs">
                        <StatusBadge tone={ttGd.tone} dot>
                          {ttGd.label}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-2 font-ledger text-xs text-[var(--ink-secondary)]">
                        {gd.ma_tham_chieu ?? "—"}
                      </td>
                      <td className="px-4 py-2 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                        {dinhDangTienVnd(gd.so_tien)}
                      </td>
                      <td className="px-4 py-2 font-ledger text-xs text-[var(--ink-muted)]">
                        {dinhDangNgayGioVN(gd.created_at)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {gd.trang_thai === "cho_xu_ly" &&
                        !maGiaoDichDaDongBo.has(gd.ma_giao_dich) ? (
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
                            className={buttonClasses({ variant: "secondary", size: "sm" })}
                          >
                            Đồng bộ giao dịch
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--ink-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

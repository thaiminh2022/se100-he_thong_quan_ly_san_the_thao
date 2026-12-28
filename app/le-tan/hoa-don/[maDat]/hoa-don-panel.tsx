"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, useMemo, useState, useTransition } from "react";
import { HuHongModalPanel } from "@/app/vat-tu/_components/hu-hong-modal-panel";
import { buttonClasses } from "@/components/ui/button";
import { ThongBaoCoLink } from "@/components/ui/toast";
import type { MucDoHuHong } from "@/domain/den-bu-dung-cu";
import { HoaDon } from "@/domain/hoa-don";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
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
import { xuLyHuHongDungCuAction } from "@/lib/vat-tu/actions";
import { DiscountVoucherLoyalty } from "./_components/discount-voucher-loyalty";
import { InvoiceReceipt } from "./_components/invoice-receipt";
import { PaymentCollectForm } from "./_components/payment-collect-form";
import { PosAndRentalForms } from "./_components/pos-and-rental-forms";
import { RentalAndLedgerTables } from "./_components/rental-and-ledger-tables";
import type {
  ChiTietHoaDonRow,
  GiaoDichRow,
  HangHoaOption,
  LuotDatHoaDonInfo,
  PhieuThueRow,
} from "./_components/types";

export type { ChiTietHoaDonRow, GiaoDichRow, HangHoaOption, PhieuThueRow };

type TabTacNghiep = "thu_tien" | "dich_vu" | "uu_dai";

interface HoaDonPanelProps {
  readonly vaiTro: VaiTroNhanVien;
  readonly caDangMo: { readonly id: string; readonly ma_ca: string } | null;
  readonly luotDat: LuotDatHoaDonInfo;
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
  const [huHongTarget, setHuHongTarget] = useState<PhieuThueRow | null>(null);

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

  const coTheThu = vaiTro === "chu_trung_tam" || vaiTro === "le_tan";
  const cacTab: readonly { readonly id: TabTacNghiep; readonly label: string }[] = coTheThu
    ? [
        { id: "thu_tien", label: "Thu tiền" },
        { id: "dich_vu", label: "F&B & Thuê" },
        { id: "uu_dai", label: "Giảm giá & Điểm" },
      ]
    : [{ id: "dich_vu", label: "F&B & Thuê" }];

  const [tab, setTab] = useState<TabTacNghiep>(
    coTheThu && hoaDon.conPhaiThu > 0 ? "thu_tien" : "dich_vu",
  );

  // Giữ state thu tiền tại panel cha để PR #74 luôn đồng bộ khi đổi tab.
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

  const hangBanDut = danhMucHang.filter((h) => h.loai === "ban_dut" && h.so_luong_kha_dung > 0);
  const [fbId, setFbId] = useState(hangBanDut[0]?.id ?? "");
  const [fbSoLuong, setFbSoLuong] = useState(1);

  const hangChoThue = danhMucHang.filter((h) => h.loai === "cho_thue" && h.so_luong_kha_dung > 0);
  const [thueId, setThueId] = useState(hangChoThue[0]?.id ?? "");
  const [thueSoLuong, setThueSoLuong] = useState(1);

  const [tenGiamGia, setTenGiamGia] = useState("Giảm giá ưu đãi");
  const [maVoucherInput, setMaVoucherInput] = useState("");
  const [maGiamGia, setMaGiamGia] = useState("");
  const [soTienGiam, setSoTienGiam] = useState(0);

  const tienTraLai = phuongThuc === "tien_mat" ? Math.max(0, tienKhachDua - soTienThu) : 0;

  function dieuHuongTab(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx = idx;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % cacTab.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + cacTab.length) % cacTab.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = cacTab.length - 1;
    else return;
    e.preventDefault();
    const target = cacTab[nextIdx]!;
    setTab(target.id);
    document.getElementById(`tab-hoa-don-${target.id}`)?.focus();
  }

  function handleThuTien(e: FormEvent) {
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

  function handleBanFb(e: FormEvent) {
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

  function handleChoThue(e: FormEvent) {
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

  function handleConfirmHuHong(payload: {
    readonly phieuThueId: string;
    readonly tinhTrang: "hu_hong" | "mat";
    readonly mucDoHuHong: MucDoHuHong;
    readonly mucDenXacNhan: number;
    readonly xacNhanDenBu: boolean;
    readonly lyDo: string;
    readonly bangChung: string;
    readonly anhDinhKem: readonly string[];
  }) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const res = await xuLyHuHongDungCuAction({
        ...payload,
        maDat: luotDat.ma_dat,
      });
      if (!res.ok) {
        setLoi(res.thongBao);
        return;
      }
      setThongBao(res.thongBao);
      setHuHongTarget(null);
      router.refresh();
    });
  }

  function handleGiamGia(e: FormEvent) {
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

  function handleApDungVoucher() {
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
  }

  function handleTichDiem() {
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
        duLieu.thong_bao ?? `Đã tích ${duLieu.so_diem_cong ?? 0} điểm thưởng cho khách hàng.`,
      );
      router.refresh();
    });
  }

  function handleDongBoGiaoDich(maGiaoDich: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await dongBoGiaoDichAction({
        maGiaoDich,
        maDat: luotDat.ma_dat,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã đồng bộ giao dịch ${maGiaoDich}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {!caDangMo && coTheThu ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-4 text-sm text-[var(--status-amber)] print:hidden">
          <p>
            <strong>Chưa mở ca làm:</strong> Bạn cần mở ca trước khi thu tiền tại quầy.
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
          <ThongBaoCoLink text={loi} />
        </div>
      ) : null}

      {thongBao ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-panel)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)] print:hidden"
        >
          {thongBao}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:sticky lg:top-20 lg:col-span-5 lg:self-start print:col-span-12">
          <InvoiceReceipt luotDat={luotDat} chiTiet={chiTiet} hoaDon={hoaDon} />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-7 print:hidden">
          {cacTab.length > 1 ? (
            <div
              role="tablist"
              aria-label="Thao tác hóa đơn tại quầy"
              className="flex flex-wrap gap-1 rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
            >
              {cacTab.map((item, idx) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`tab-hoa-don-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`panel-hoa-don-${item.id}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setTab(item.id)}
                    onKeyDown={(e) => dieuHuongTab(e, idx)}
                    className={`min-h-11 flex-1 rounded-[var(--radius-control)] px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors sm:min-h-9 ${
                      active
                        ? "bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          <div role="tabpanel" id={`panel-hoa-don-${tab}`} aria-labelledby={`tab-hoa-don-${tab}`}>
            {tab === "thu_tien" && coTheThu ? (
              <PaymentCollectForm
                caDangMoMa={caDangMo?.ma_ca ?? null}
                phuongThuc={phuongThuc}
                onPhuongThucChange={setPhuongThuc}
                soTienThu={soTienThu}
                onSoTienThuChange={setSoTienThu}
                tienKhachDua={tienKhachDua}
                onTienKhachDuaChange={setTienKhachDua}
                maThamChieu={maThamChieu}
                onMaThamChieuChange={setMaThamChieu}
                tienTraLai={tienTraLai}
                isPending={isPending}
                onSubmit={handleThuTien}
              />
            ) : null}

            {tab === "dich_vu" ? (
              <PosAndRentalForms
                hangBanDut={hangBanDut}
                hangChoThue={hangChoThue}
                fbId={fbId}
                onFbIdChange={setFbId}
                fbSoLuong={fbSoLuong}
                onFbSoLuongChange={setFbSoLuong}
                thueId={thueId}
                onThueIdChange={setThueId}
                thueSoLuong={thueSoLuong}
                onThueSoLuongChange={setThueSoLuong}
                isPending={isPending}
                onSubmitFb={handleBanFb}
                onSubmitThue={handleChoThue}
              />
            ) : null}

            {tab === "uu_dai" && coTheThu ? (
              <DiscountVoucherLoyalty
                tenGiamGia={tenGiamGia}
                onTenGiamGiaChange={setTenGiamGia}
                maGiamGia={maGiamGia}
                onMaGiamGiaChange={setMaGiamGia}
                soTienGiam={soTienGiam}
                onSoTienGiamChange={setSoTienGiam}
                maVoucherInput={maVoucherInput}
                onMaVoucherInputChange={setMaVoucherInput}
                coTheTichDiem={luotDat.trang_thai === "hoan_thanh"}
                isPending={isPending}
                onSubmitGiamGia={handleGiamGia}
                onApDungVoucher={handleApDungVoucher}
                onTichDiem={handleTichDiem}
              />
            ) : null}
          </div>
        </div>
      </div>

      {huHongTarget ? (
        <HuHongModalPanel
          key={huHongTarget.id}
          target={{
            id: huHongTarget.id,
            ma_phieu_thue: huHongTarget.ma_phieu_thue,
            so_luong: huHongTarget.so_luong,
            tien_coc_dung_cu: huHongTarget.tien_coc_dung_cu,
            thoi_diem_thue: luotDat.bat_dau,
            ma_dat: luotDat.ma_dat,
            ten_hang: huHongTarget.ten_hang,
            gia_thue: huHongTarget.gia_thue,
            tien_coc_mac_dinh: huHongTarget.tien_coc_mac_dinh,
            gia_tri_mua_moi: huHongTarget.gia_tri_mua_moi,
          }}
          isPending={isPending}
          onClose={() => setHuHongTarget(null)}
          onConfirm={handleConfirmHuHong}
        />
      ) : null}

      <RentalAndLedgerTables
        phieuThue={phieuThue}
        giaoDich={giaoDich}
        maGiaoDichDaDongBo={maGiaoDichDaDongBo}
        isPending={isPending}
        onNhanTra={handleNhanTra}
        onOpenHuHong={setHuHongTarget}
        onDongBoGiaoDich={handleDongBoGiaoDich}
      />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { KetQuaGiaoDichWebhook } from "@/lib/thanh-toan/webhook-processor";
import {
  nhanTrangThaiGiaoDich,
  nhanTrangThaiLuotDat,
  nhanTrangThaiThanhToan,
} from "@/lib/ui/status-labels";
import {
  batTatLoiCongAction,
  chuyenGiuChoTraQuayAction,
  moPhongThanhToanAction,
  moPhongThanhToanNhomAction,
  type KetQuaThanhToanGiaLap,
} from "./actions";

export interface GiaoDichGanDayItem {
  readonly id: string;
  readonly maGiaoDich: string;
  readonly soTien: number;
  readonly trangThai: KetQuaGiaoDichWebhook;
  readonly phuongThuc: string;
  readonly createdAtFormatted: string;
}

export interface ThongTinThanhToanGiaLap {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly tenSan: string;
  readonly maSan: string;
  readonly viTriSan: string;
  readonly batDauFormatted: string;
  readonly ketThucFormatted: string;
  readonly tienSan: number;
  readonly tienCocYeuCau: number;
  readonly tongDuKien: number;
  readonly hetHanGiuChoFormatted: string | null;
  readonly daHetHanGiuCho: boolean;
  readonly trangThai: string;
  readonly trangThaiThanhToan: string;
  readonly tenKhachHang: string;
  readonly giaoDichGanDay: readonly GiaoDichGanDayItem[];
  readonly congDangLoi: boolean;
  readonly laNhanVienQuay: boolean;
  readonly nhomThanhToan?: {
    readonly maNhomDat: string;
    readonly tongSoLuot: number;
    readonly soLuotChoCoc: number;
    readonly tongCocChoThanhToan: number;
    readonly tongDuKienChoThanhToan: number;
  } | null;
  readonly guestInfo?: {
    readonly token: string;
    readonly hoTen: string;
    readonly soDienThoai: string;
  } | null;
}

const DINH_DANG_VND = new Intl.NumberFormat("vi-VN");

function taoMaGiaoDichMoi(maDat: string): string {
  const randomSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const timeSuffix = Date.now().toString().slice(-6);
  return `GD-MOCK-${maDat.slice(-6)}-${timeSuffix}-${randomSuffix}`;
}

export function MockPaymentPanel({ thongTin }: { thongTin: ThongTinThanhToanGiaLap }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const guestInfo = thongTin.guestInfo ?? null;
  const laKhachVangLai = Boolean(guestInfo);
  const [mucThanhToan, setMucThanhToan] = useState<"coc" | "toan_bo">(
    laKhachVangLai ? "toan_bo" : "coc",
  );
  const [moGoiYDangKy, setMoGoiYDangKy] = useState(false);

  const giaoDichMoiNhat = thongTin.giaoDichGanDay[0];
  const [maGiaoDichGanNhat, setMaGiaoDichGanNhat] = useState<string>(
    giaoDichMoiNhat?.maGiaoDich ?? "",
  );
  const [ketQuaGanNhat, setKetQuaGanNhat] = useState<KetQuaGiaoDichWebhook>(
    giaoDichMoiNhat?.trangThai ?? "thanh_cong",
  );
  const [phanHoi, setPhanHoi] = useState<KetQuaThanhToanGiaLap | null>(null);

  const nhom = thongTin.nhomThanhToan;
  const laThanhToanNhom = Boolean(nhom && nhom.soLuotChoCoc > 0);
  const choThanhToan =
    laThanhToanNhom || thongTin.trangThai === "cho_coc" || thongTin.laNhanVienQuay;
  const badgeDat = nhanTrangThaiLuotDat(thongTin.trangThai);
  const badgeTT = nhanTrangThaiThanhToan(thongTin.trangThaiThanhToan);

  const tienCocHienThi = laThanhToanNhom ? nhom!.tongCocChoThanhToan : thongTin.tienCocYeuCau;
  const tongDuKienHienThi = laThanhToanNhom ? nhom!.tongDuKienChoThanhToan : thongTin.tongDuKien;

  const soTienSeThanhToan =
    mucThanhToan === "toan_bo"
      ? tongDuKienHienThi
      : tienCocHienThi > 0
        ? tienCocHienThi
        : tongDuKienHienThi;

  function guiMoPhong(ketQua: KetQuaGiaoDichWebhook, dungLaiMaCu: boolean) {
    if (laThanhToanNhom && nhom && !dungLaiMaCu) {
      startTransition(async () => {
        const res = await moPhongThanhToanNhomAction({
          maNhomDat: nhom.maNhomDat,
          ketQua,
          mucThanhToan: laKhachVangLai ? "toan_bo" : mucThanhToan,
          guestToken: guestInfo?.token,
        });
        setPhanHoi(res);
        if (res.ketQuaGiaoDich) {
          setKetQuaGanNhat(res.ketQuaGiaoDich);
        }
        if (res.ok && ketQua === "thanh_cong" && laKhachVangLai) {
          setMoGoiYDangKy(true);
        }
        router.refresh();
      });
      return;
    }

    const maGiaoDich =
      dungLaiMaCu && maGiaoDichGanNhat ? maGiaoDichGanNhat : taoMaGiaoDichMoi(thongTin.maDat);
    const ketQuaGui = dungLaiMaCu && maGiaoDichGanNhat ? ketQuaGanNhat : ketQua;

    startTransition(async () => {
      const res = await moPhongThanhToanAction({
        maDat: thongTin.maDat,
        maGiaoDich,
        ketQua: ketQuaGui,
        mucThanhToan: laKhachVangLai ? "toan_bo" : mucThanhToan,
        guestToken: guestInfo?.token,
      });

      setPhanHoi(res);
      if (res.maGiaoDich) {
        setMaGiaoDichGanNhat(res.maGiaoDich);
      }
      if (res.ketQuaGiaoDich) {
        setKetQuaGanNhat(res.ketQuaGiaoDich);
      }
      if (res.ok && ketQuaGui === "thanh_cong" && laKhachVangLai) {
        setMoGoiYDangKy(true);
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[var(--radius-panel)] border-2 border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge tone="amber" shape="tag">
              Thanh toán thử nghiệm
            </StatusBadge>
            <span className="text-sm font-medium text-[var(--ink-primary)]">
              Giao dịch mô phỏng, không thu tiền thật.
            </span>
          </div>
          <Link
            href={
              guestInfo
                ? `/dat-san/${encodeURIComponent(thongTin.maDat)}?token=${encodeURIComponent(guestInfo.token)}`
                : `/dat-san/${encodeURIComponent(thongTin.maDat)}`
            }
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            ← Về chi tiết lượt đặt
          </Link>
        </div>
      </div>

      <Panel className="space-y-5 p-6">
        {nhom ? (
          <div className="rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)]">
            <p className="font-semibold">
              Thanh toán gộp nhóm <span className="font-ledger">{nhom.maNhomDat}</span> (
              {nhom.soLuotChoCoc}/{nhom.tongSoLuot} khung giờ đang chờ cọc)
            </p>
            <p className="mt-0.5 text-xs">
              Một lần bấm sẽ xác nhận thanh toán thử nghiệm cho toàn bộ các khung giờ chưa cọc trong
              nhóm.
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Mã lượt đặt
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="font-ledger text-2xl font-bold text-[var(--ink-primary)]">
                {thongTin.maDat}
              </h1>
              <CopyButton value={thongTin.maDat} label="Sao chép mã" />
            </div>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Khách hàng:{" "}
              <span className="font-medium text-[var(--ink-primary)]">{thongTin.tenKhachHang}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={badgeDat.tone} dot>
              Lượt đặt: {badgeDat.label}
            </StatusBadge>
            <StatusBadge tone={badgeTT.tone} dot>
              Thanh toán: {badgeTT.label}
            </StatusBadge>
          </div>
        </div>

        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 border-b border-[var(--border-hairline)] pb-3">
            <dt className="text-xs font-medium text-[var(--ink-muted)]">Sân thể thao</dt>
            <dd className="mt-1 font-semibold text-[var(--ink-primary)]">
              <span className="font-ledger">{thongTin.maSan}</span> · {thongTin.tenSan}
            </dd>
            <dd className="text-xs text-[var(--ink-muted)]">{thongTin.viTriSan}</dd>
          </div>

          <div className="min-w-0 border-b border-[var(--border-hairline)] pb-3">
            <dt className="text-xs font-medium text-[var(--ink-muted)]">Giờ chơi</dt>
            <dd className="mt-1 font-ledger font-semibold text-[var(--ink-primary)]">
              {thongTin.batDauFormatted}
            </dd>
            <dd className="font-ledger text-xs text-[var(--ink-muted)]">
              Đến: {thongTin.ketThucFormatted}
            </dd>
          </div>

          <div className="min-w-0 border-b border-[var(--border-hairline)] pb-3">
            <dt className="text-xs font-medium text-[var(--ink-muted)]">Hạn giữ chỗ</dt>
            <dd
              className={`mt-1 font-ledger font-semibold ${
                thongTin.daHetHanGiuCho
                  ? "text-[var(--status-crimson)]"
                  : "text-[var(--ink-primary)]"
              }`}
            >
              {thongTin.hetHanGiuChoFormatted ?? "Không giới hạn"}
            </dd>
            {thongTin.daHetHanGiuCho && thongTin.trangThai === "cho_coc" ? (
              <dd className="text-xs font-medium text-[var(--status-crimson)]">
                Giữ chỗ đã quá hạn: thanh toán lúc này sẽ chuyển đơn sang Hết hạn & Chờ hoàn.
              </dd>
            ) : null}
          </div>

          <div className="min-w-0 border-b border-[var(--border-hairline)] pb-3">
            <dt className="text-xs font-medium text-[var(--ink-muted)]">
              {laThanhToanNhom ? "Tổng tiền sân cả nhóm" : "Tiền sân (tổng dự kiến)"}
            </dt>
            <dd className="mt-1 font-ledger text-lg font-bold text-[var(--ink-primary)]">
              {DINH_DANG_VND.format(tongDuKienHienThi)} đ
            </dd>
          </div>

          <div className="border-l-2 border-[var(--emerald-line)] bg-[var(--emerald-tint)] p-3.5 sm:col-span-2">
            <dt className="text-xs font-medium text-[var(--emerald-ink)]">
              {laKhachVangLai
                ? "Cần thanh toán 100% (khách vãng lai)"
                : laThanhToanNhom
                  ? "Tổng tiền cọc cả nhóm"
                  : "Tiền cọc tối thiểu"}
            </dt>
            <dd className="mt-1 font-ledger text-2xl font-bold text-[var(--emerald-ink)]">
              {DINH_DANG_VND.format(laKhachVangLai ? tongDuKienHienThi : tienCocHienThi)} đ
            </dd>
          </div>
        </dl>

        <div
          hidden={!choThanhToan}
          className="space-y-3 border-t border-[var(--border-hairline)] pt-4"
        >
          {laKhachVangLai ? (
            <p className="text-sm font-medium text-[var(--ink-secondary)]">
              Khách đặt trực tuyến không cần tài khoản thanh toán{" "}
              <strong className="font-ledger text-[var(--ink-primary)]">
                100% ({DINH_DANG_VND.format(tongDuKienHienThi)} đ)
              </strong>
              .
            </p>
          ) : (
            <>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Chọn số tiền mô phỏng giao dịch
              </p>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm sm:min-h-9">
                  <input
                    type="radio"
                    name="muc_thanh_toan"
                    checked={mucThanhToan === "coc"}
                    onChange={() => setMucThanhToan("coc")}
                  />
                  <span>
                    Đặt cọc tối thiểu:{" "}
                    <strong className="font-ledger">
                      {DINH_DANG_VND.format(tienCocHienThi)} đ
                    </strong>
                  </span>
                </label>

                {tongDuKienHienThi > tienCocHienThi ? (
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm sm:min-h-9">
                    <input
                      type="radio"
                      name="muc_thanh_toan"
                      checked={mucThanhToan === "toan_bo"}
                      onChange={() => setMucThanhToan("toan_bo")}
                    />
                    <span>
                      Thanh toán toàn bộ:{" "}
                      <strong className="font-ledger">
                        {DINH_DANG_VND.format(tongDuKienHienThi)} đ
                      </strong>
                    </span>
                  </label>
                ) : null}
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <p>
              Số tiền sẽ gửi qua webhook thử nghiệm:{" "}
              <strong className="font-ledger text-[var(--ink-primary)]">
                {DINH_DANG_VND.format(soTienSeThanhToan)} đ
              </strong>
            </p>
            <CopyButton
              value={String(soTienSeThanhToan)}
              label="Sao chép số tiền"
              ariaLabel={`Sao chép số tiền ${DINH_DANG_VND.format(soTienSeThanhToan)} đồng`}
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">
              Mô phỏng kết quả từ cổng thanh toán
            </h2>
            {thongTin.laNhanVienQuay ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    const res = await batTatLoiCongAction(!thongTin.congDangLoi);
                    setPhanHoi({ ok: res.ok, thongBao: res.thongBao });
                    router.refresh();
                  });
                }}
                className={buttonClasses({
                  variant: thongTin.congDangLoi ? "accent" : "danger",
                  size: "sm",
                })}
              >
                {thongTin.congDangLoi ? "Khôi phục cổng thanh toán" : "Bật mô phỏng cổng lỗi"}
              </button>
            ) : null}
          </div>

          {thongTin.congDangLoi ? (
            <div className="space-y-3 rounded-[var(--radius-panel)] border-2 border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4">
              <p className="text-sm font-semibold text-[var(--status-crimson)]">
                Cổng thanh toán online tạm thời gặp sự cố (phương thức online đã được ẩn).
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Bạn vẫn có thể giữ chỗ linh động (có thời hạn) để thanh toán tiền mặt tại quầy lễ
                tân mà không bị mất slot.
              </p>
              {thongTin.trangThai === "cho_coc" ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    startTransition(async () => {
                      const res = await chuyenGiuChoTraQuayAction({
                        luotDatId: thongTin.luotDatId,
                        maDat: thongTin.maDat,
                      });
                      setPhanHoi({ ok: res.ok, thongBao: res.thongBao });
                      router.refresh();
                    });
                  }}
                  className={buttonClasses({ variant: "forest" })}
                >
                  {isPending ? "Đang xử lý…" : "Giữ chỗ & trả tiền mặt tại quầy"}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-wrap gap-3 max-sm:[&>button]:whitespace-normal max-sm:[&>button]:max-w-full">
              {choThanhToan && (
                <>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => guiMoPhong("thanh_cong", false)}
                    className={buttonClasses({ variant: "forest" })}
                  >
                    {isPending ? "Đang xử lý…" : "Thanh toán thành công"}
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => guiMoPhong("that_bai", false)}
                    className={buttonClasses({
                      variant: "secondary",
                      className:
                        "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
                    })}
                  >
                    Thanh toán thất bại
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => guiMoPhong("cho_xu_ly", false)}
                    className={buttonClasses({
                      variant: "secondary",
                      className:
                        "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] text-[var(--status-amber)] hover:bg-[var(--status-amber-tint)]",
                    })}
                  >
                    Giao dịch treo
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={isPending || !maGiaoDichGanNhat}
                onClick={() => guiMoPhong(ketQuaGanNhat, true)}
                className={buttonClasses({ variant: "secondary" })}
              >
                Gửi lại webhook cùng mã
              </button>
            </div>
          )}

          <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
            <span className="font-medium">Mã giao dịch gần nhất: </span>
            <code
              className="break-all font-ledger font-semibold text-[var(--ink-primary)]"
              data-testid="ma-giao-dich"
            >
              {maGiaoDichGanNhat || "Chưa phát sinh (bấm một nút mô phỏng ở trên)"}
            </code>
          </div>
        </div>

        {phanHoi ? (
          <div
            role={phanHoi.ok ? "status" : "alert"}
            className={`rounded-[var(--radius-control)] border p-4 text-sm ${
              !phanHoi.ok
                ? "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
                : phanHoi.idempotentDuplicate
                  ? "border-[var(--status-cobalt-line)] bg-[var(--status-cobalt-tint)] text-[var(--status-cobalt)]"
                  : "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
            }`}
          >
            <p className="font-semibold wrap-anywhere">{phanHoi.thongBao}</p>
            {phanHoi.ok && phanHoi.trangThai && phanHoi.trangThaiThanhToan && (
              <p className="mt-1 text-xs">
                Lượt đặt: <strong>{nhanTrangThaiLuotDat(phanHoi.trangThai).label}</strong> · Thanh
                toán: <strong>{nhanTrangThaiThanhToan(phanHoi.trangThaiThanhToan).label}</strong>
              </p>
            )}
          </div>
        ) : null}
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader
          title={`Lịch sử giao dịch của lượt đặt (${thongTin.giaoDichGanDay.length})`}
          description="Bảng thanh toán là chỉ thêm (append-only). Gửi lặp cùng mã giao dịch sẽ không tạo thêm dòng mới."
        />

        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3">Mã giao dịch</th>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3 text-right">Số tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {thongTin.giaoDichGanDay.map((gd) => {
                const badge = nhanTrangThaiGiaoDich(gd.trangThai);
                return (
                  <tr key={gd.id}>
                    <td className="px-4 py-3 font-ledger text-xs text-[var(--ink-primary)]">
                      {gd.maGiaoDich}
                    </td>
                    <td className="px-4 py-3 font-ledger text-xs whitespace-nowrap text-[var(--ink-secondary)]">
                      {gd.createdAtFormatted}
                    </td>
                    <td className="px-4 py-3 text-right font-ledger font-semibold whitespace-nowrap text-[var(--ink-primary)]">
                      {DINH_DANG_VND.format(gd.soTien)} đ
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
              {thongTin.giaoDichGanDay.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-[var(--ink-muted)]">
                    Chưa có giao dịch nào cho lượt đặt này.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      {moGoiYDangKy && guestInfo ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMoGoiYDangKy(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="guest-signup-prompt-title"
            style={{ boxShadow: "var(--shadow-overlay)" }}
            className="w-full max-w-md rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
          >
            <StatusBadge tone="emerald" dot>
              Thanh toán thành công
            </StatusBadge>
            <h2
              id="guest-signup-prompt-title"
              className="mt-3 text-lg font-bold text-[var(--ink-primary)]"
            >
              Tạo tài khoản Fastfield để lưu lịch sử đơn?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-secondary)]">
              Lượt đặt <strong className="font-ledger">{thongTin.maDat}</strong> đã được xác nhận.
              Tạo tài khoản ngay (đã điền sẵn Họ tên &amp; SĐT) để tự động gắn đơn này vào lịch sử,
              dời/hủy chủ động và chỉ cần cọc 30% cho các lần đặt sau.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoGoiYDangKy(false)}
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Để sau
              </button>
              <Link
                href={`/dang-ky?hoTen=${encodeURIComponent(guestInfo.hoTen)}&sdt=${encodeURIComponent(guestInfo.soDienThoai)}&claimToken=${encodeURIComponent(guestInfo.token)}&redirectTo=${encodeURIComponent("/lich-su-dat-san")}`}
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                Tạo tài khoản ngay →
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

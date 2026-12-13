"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { KetQuaGiaoDichWebhook } from "@/lib/thanh-toan/webhook-processor";
import {
  batTatLoiCongAction,
  chuyenGiuChoTraQuayAction,
  moPhongThanhToanAction,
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
}

const DINH_DANG_VND = new Intl.NumberFormat("vi-VN");

const NHAN_TRANG_THAI_DAT: Record<string, { label: string; className: string }> = {
  cho_coc: { label: "Chờ cọc", className: "bg-amber-100 text-amber-800 border-amber-200" },
  da_xac_nhan: {
    label: "Đã xác nhận",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  dang_su_dung: { label: "Đang sử dụng", className: "bg-sky-100 text-sky-800 border-sky-200" },
  hoan_thanh: {
    label: "Hoàn thành",
    className: "bg-slate-100 text-slate-800 border-slate-200",
  },
  da_huy: { label: "Đã hủy", className: "bg-rose-100 text-rose-800 border-rose-200" },
  het_han: { label: "Hết hạn", className: "bg-rose-100 text-rose-800 border-rose-200" },
  vang_mat: { label: "Vắng mặt", className: "bg-rose-100 text-rose-800 border-rose-200" },
};

const NHAN_TRANG_THAI_TT: Record<string, { label: string; className: string }> = {
  chua_thu: { label: "Chưa thu", className: "bg-slate-100 text-slate-700 border-slate-200" },
  thu_mot_phan: {
    label: "Thu một phần",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  da_thu_du: {
    label: "Đã thu đủ",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  cho_hoan: { label: "Chờ hoàn", className: "bg-violet-100 text-violet-800 border-violet-200" },
  da_hoan: { label: "Đã hoàn", className: "bg-slate-100 text-slate-700 border-slate-200" },
};

const NHAN_KET_QUA_GD: Record<KetQuaGiaoDichWebhook, { label: string; className: string }> = {
  thanh_cong: { label: "Thành công", className: "bg-emerald-100 text-emerald-800" },
  cho_xu_ly: { label: "Chờ xử lý", className: "bg-amber-100 text-amber-800" },
  that_bai: { label: "Thất bại", className: "bg-rose-100 text-rose-800" },
};

function taoMaGiaoDichMoi(maDat: string): string {
  const randomSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const timeSuffix = Date.now().toString().slice(-6);
  return `GD-MOCK-${maDat.slice(-6)}-${timeSuffix}-${randomSuffix}`;
}

export function MockPaymentPanel({ thongTin }: { thongTin: ThongTinThanhToanGiaLap }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mucThanhToan, setMucThanhToan] = useState<"coc" | "toan_bo">("coc");

  const giaoDichMoiNhat = thongTin.giaoDichGanDay[0];
  const [maGiaoDichGanNhat, setMaGiaoDichGanNhat] = useState<string>(
    giaoDichMoiNhat?.maGiaoDich ?? "",
  );
  const [ketQuaGanNhat, setKetQuaGanNhat] = useState<KetQuaGiaoDichWebhook>(
    giaoDichMoiNhat?.trangThai ?? "thanh_cong",
  );
  const [phanHoi, setPhanHoi] = useState<KetQuaThanhToanGiaLap | null>(null);

  const badgeDat = NHAN_TRANG_THAI_DAT[thongTin.trangThai] ?? {
    label: thongTin.trangThai,
    className: "bg-slate-100 text-slate-700 border-slate-200",
  };
  const badgeTT = NHAN_TRANG_THAI_TT[thongTin.trangThaiThanhToan] ?? {
    label: thongTin.trangThaiThanhToan,
    className: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const soTienSeThanhToan =
    mucThanhToan === "toan_bo"
      ? thongTin.tongDuKien
      : thongTin.tienCocYeuCau > 0
        ? thongTin.tienCocYeuCau
        : thongTin.tongDuKien;

  function guiMoPhong(ketQua: KetQuaGiaoDichWebhook, dungLaiMaCu: boolean) {
    const maGiaoDich =
      dungLaiMaCu && maGiaoDichGanNhat ? maGiaoDichGanNhat : taoMaGiaoDichMoi(thongTin.maDat);
    const ketQuaGui = dungLaiMaCu && maGiaoDichGanNhat ? ketQuaGanNhat : ketQua;

    startTransition(async () => {
      const res = await moPhongThanhToanAction({
        maDat: thongTin.maDat,
        maGiaoDich,
        ketQua: ketQuaGui,
        mucThanhToan,
      });

      setPhanHoi(res);
      if (res.maGiaoDich) {
        setMaGiaoDichGanNhat(res.maGiaoDich);
      }
      if (res.ketQuaGiaoDich) {
        setKetQuaGanNhat(res.ketQuaGiaoDich);
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center rounded-full border border-amber-400 bg-amber-200 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-950">
              Thanh toán thử nghiệm
            </span>
            <span className="text-sm font-medium text-amber-900">
              Môi trường cổng thanh toán giả lập (ký HMAC-SHA256 phía máy chủ)
            </span>
          </div>
          <Link
            href={`/dat-san/${encodeURIComponent(thongTin.maDat)}`}
            className="text-sm font-semibold text-amber-950 underline hover:text-amber-800"
          >
            ← Về chi tiết lượt đặt
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Mã lượt đặt
            </p>
            <h1 className="mt-1 font-mono text-2xl font-bold text-slate-900">{thongTin.maDat}</h1>
            <p className="mt-1 text-sm text-slate-600">
              Khách hàng:{" "}
              <span className="font-medium text-slate-900">{thongTin.tenKhachHang}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badgeDat.className}`}
            >
              Lượt đặt: {badgeDat.label}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badgeTT.className}`}
            >
              Thanh toán: {badgeTT.label}
            </span>
          </div>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Sân thể thao</dt>
            <dd className="mt-1 font-semibold text-slate-900">
              {thongTin.maSan} · {thongTin.tenSan}
            </dd>
            <dd className="text-xs text-slate-500">{thongTin.viTriSan}</dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Khung giờ chơi (GMT+7)</dt>
            <dd className="mt-1 font-semibold text-slate-900">{thongTin.batDauFormatted}</dd>
            <dd className="text-xs text-slate-500">Đến: {thongTin.ketThucFormatted}</dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Hạn giữ chỗ (10 phút)</dt>
            <dd
              className={`mt-1 font-semibold ${
                thongTin.daHetHanGiuCho ? "text-rose-700" : "text-slate-900"
              }`}
            >
              {thongTin.hetHanGiuChoFormatted ?? "Không giới hạn"}
            </dd>
            {thongTin.daHetHanGiuCho && thongTin.trangThai === "cho_coc" ? (
              <dd className="text-xs font-medium text-rose-700">
                Giữ chỗ đã quá hạn: thanh toán lúc này sẽ chuyển đơn sang Hết hạn & Chờ hoàn.
              </dd>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Tiền sân (tổng dự kiến)</dt>
            <dd className="mt-1 text-lg font-bold text-slate-900">
              {DINH_DANG_VND.format(thongTin.tongDuKien)} đ
            </dd>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 sm:col-span-2">
            <dt className="text-xs font-medium text-emerald-800">
              Tiền cọc yêu cầu tối thiểu (30%)
            </dt>
            <dd className="mt-1 text-2xl font-bold text-emerald-700">
              {DINH_DANG_VND.format(thongTin.tienCocYeuCau)} đ
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <p className="text-sm font-semibold text-slate-900">Chọn số tiền mô phỏng giao dịch</p>
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="muc_thanh_toan"
                checked={mucThanhToan === "coc"}
                onChange={() => setMucThanhToan("coc")}
              />
              <span>
                Đặt cọc tối thiểu: <strong>{DINH_DANG_VND.format(thongTin.tienCocYeuCau)} đ</strong>
              </span>
            </label>

            {thongTin.tongDuKien > thongTin.tienCocYeuCau ? (
              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="muc_thanh_toan"
                  checked={mucThanhToan === "toan_bo"}
                  onChange={() => setMucThanhToan("toan_bo")}
                />
                <span>
                  Thanh toán toàn bộ: <strong>{DINH_DANG_VND.format(thongTin.tongDuKien)} đ</strong>
                </span>
              </label>
            ) : null}
          </div>

          <p className="text-xs text-slate-600">
            Số tiền sẽ gửi qua webhook thử nghiệm:{" "}
            <strong className="text-slate-900">{DINH_DANG_VND.format(soTienSeThanhToan)} đ</strong>
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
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
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  thongTin.congDangLoi
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    : "border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100"
                }`}
              >
                {thongTin.congDangLoi ? "Khôi phục cổng thanh toán" : "Bật mô phỏng cổng lỗi (T15)"}
              </button>
            ) : null}
          </div>

          {thongTin.congDangLoi ? (
            <div className="rounded-xl border-2 border-rose-300 bg-rose-50 p-4 space-y-3">
              <p className="text-sm font-semibold text-rose-900">
                Cổng thanh toán online tạm thời gặp sự cố (phương thức online đã được ẩn).
              </p>
              <p className="text-xs text-rose-800">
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
                  className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? "Đang xử lý..." : "Giữ chỗ & trả tiền mặt tại quầy"}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => guiMoPhong("thanh_cong", false)}
                className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Đang xử lý..." : "Thanh toán thành công"}
              </button>

              <button
                type="button"
                disabled={isPending}
                onClick={() => guiMoPhong("that_bai", false)}
                className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
              >
                Thanh toán thất bại
              </button>

              <button
                type="button"
                disabled={isPending}
                onClick={() => guiMoPhong("cho_xu_ly", false)}
                className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
              >
                Giao dịch treo
              </button>

              <button
                type="button"
                disabled={isPending || !maGiaoDichGanNhat}
                onClick={() => guiMoPhong(ketQuaGanNhat, true)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Gửi lại webhook cùng mã (kiểm tra T7)
              </button>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
            <span className="font-medium">Mã giao dịch gần nhất: </span>
            <code className="font-mono font-semibold text-slate-900" data-testid="ma-giao-dich">
              {maGiaoDichGanNhat || "Chưa phát sinh (bấm một nút mô phỏng ở trên)"}
            </code>
          </div>
        </div>

        {phanHoi ? (
          <div
            role={phanHoi.ok ? "status" : "alert"}
            className={`rounded-xl border p-4 text-sm ${
              !phanHoi.ok
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : phanHoi.idempotentDuplicate
                  ? "border-sky-200 bg-sky-50 text-sky-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
            }`}
          >
            <p className="font-semibold">{phanHoi.thongBao}</p>
            {phanHoi.ok ? (
              <p className="mt-1 text-xs">
                Trạng thái mới — Lượt đặt: <strong>{phanHoi.trangThai}</strong> · Thanh toán:{" "}
                <strong>{phanHoi.trangThaiThanhToan}</strong> · Lặp mã (idempotent):{" "}
                <strong>
                  {phanHoi.idempotentDuplicate ? "Có (không ghi tiền lần 2)" : "Không"}
                </strong>
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Lịch sử giao dịch của lượt đặt ({thongTin.giaoDichGanDay.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Bảng thanh toán là chỉ thêm (append-only). Gửi lặp cùng mã giao dịch sẽ không tạo thêm
            dòng mới.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã giao dịch</th>
                <th className="px-4 py-3">Thời gian (GMT+7)</th>
                <th className="px-4 py-3 text-right">Số tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {thongTin.giaoDichGanDay.map((gd) => {
                const badge = NHAN_KET_QUA_GD[gd.trangThai] ?? {
                  label: gd.trangThai,
                  className: "bg-slate-100 text-slate-700",
                };
                return (
                  <tr key={gd.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-900">{gd.maGiaoDich}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {gd.createdAtFormatted}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                      {DINH_DANG_VND.format(gd.soTien)} đ
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {thongTin.giaoDichGanDay.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    Chưa có giao dịch nào cho lượt đặt này.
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

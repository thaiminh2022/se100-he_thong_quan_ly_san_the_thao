"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { controlClasses } from "@/components/ui/field";
import { MetricStrip, Panel, PanelHeader, type MetricItem } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhapChiPhiVanHanhAction } from "@/lib/ke-toan/actions";
import {
  nhanMucDoSuCo,
  nhanTinhTrangDungCu,
  nhanTrangThaiLuotDat,
  nhanTrangThaiSuCo,
  nhanTrangThaiThanhToan,
} from "@/lib/ui/status-labels";

export interface CongNoKhachCoDinhData {
  readonly tong_con_no: number;
  readonly tong_cho_hoan: number;
  readonly danh_sach: readonly {
    readonly khach_hang_id: string;
    readonly ma_khach: string;
    readonly ho_ten: string;
    readonly so_dien_thoai: string | null;
    readonly tong_con_no: number;
    readonly tong_cho_hoan: number;
    readonly so_luot_chua_tat_toan: number;
    readonly cac_luot: readonly {
      readonly luot_dat_id: string;
      readonly ma_dat: string;
      readonly bat_dau: string;
      readonly trang_thai: string;
      readonly trang_thai_thanh_toan: string;
      readonly tong_phai_tra: number;
      readonly thuc_thu_rong: number;
      readonly con_no: number;
      readonly tien_cho_hoan: number;
    }[];
  }[];
}

export interface BaoCaoNangCaoData {
  readonly i4_huy_vang_mat: {
    readonly tong_luot_mau_so: number;
    readonly so_luot_hoan_thanh: number;
    readonly so_luot_huy: number;
    readonly so_luot_vang_mat: number;
    readonly ty_le_huy_pct: number;
    readonly ty_le_vang_mat_pct: number;
  };
  readonly i5_kho_dung_cu: {
    readonly hang_duoi_nguong: readonly {
      readonly id: string;
      readonly ma_hang: string;
      readonly ten_hang: string;
      readonly so_luong_kha_dung: number;
      readonly muc_canh_bao: number;
    }[];
    readonly dung_cu_cho_thue: readonly {
      readonly id: string;
      readonly ma_hang: string;
      readonly ten_hang: string;
      readonly ton_kho: number;
      readonly so_luong_kha_dung: number;
      readonly tinh_trang: string;
    }[];
    readonly bao_hong_trong_ky: readonly {
      readonly ma_phieu: string;
      readonly ten_hang: string;
      readonly so_luong: number;
      readonly tinh_trang: string;
      readonly muc_den_xac_nhan: number;
      readonly ly_do: string;
    }[];
  };
  readonly i6_chi_phi_loi_nhuan: {
    readonly doanh_thu_san: number;
    readonly doanh_thu_dich_vu: number;
    readonly giam_gia: number;
    readonly tong_doanh_thu: number;
    readonly chi_phi_bao_tri: number;
    readonly chi_phi_dien_nuoc: number;
    readonly chi_phi_khac: number;
    readonly tong_chi_phi: number;
    readonly loi_nhuan: number;
    readonly bien_loi_nhuan_pct: number;
  };
  readonly i7_su_co_danh_gia: {
    readonly tong_su_co: number;
    readonly theo_muc_do: readonly { readonly muc_do: string; readonly so_luong: number }[];
    readonly theo_trang_thai: readonly { readonly trang_thai: string; readonly so_luong: number }[];
    readonly tong_danh_gia: number;
    readonly diem_trung_binh: number;
    readonly cho_xu_ly: number;
    readonly da_phan_hoi: number;
  };
}

export interface KhachHangKhuyenMaiData {
  readonly tong_khach_trong_ky: number;
  readonly so_khach_moi: number;
  readonly so_khach_quen: number;
  readonly tong_giam_voucher: number;
  readonly tong_chi_tieu_hop_le: number;
  readonly theo_chien_dich: readonly {
    readonly voucher_id: string;
    readonly ma_voucher: string;
    readonly ten_chuong_trinh: string;
    readonly so_luot_dung: number;
    readonly tong_giam: number;
    readonly tong_chi_tieu_hop_le: number;
  }[];
}

const COMPACT_INPUT = controlClasses({ size: "sm", className: "mt-1" });

export function BaoCaoNangCaoPanel({
  tab = "chi-phi-kho",
  congNo,
  nangCao,
  khachHangKm,
  ngayMacDinh,
}: {
  readonly tab?: "doanh-thu" | "cong-no-ca" | "chi-phi-kho" | "so-cai";
  readonly congNo: CongNoKhachCoDinhData | null;
  readonly nangCao: BaoCaoNangCaoData | null;
  readonly khachHangKm?: KhachHangKhuyenMaiData | null;
  readonly ngayMacDinh: string;
}) {
  const router = useRouter();
  const [ngayChi, setNgayChi] = useState(ngayMacDinh);
  const [loaiChiPhi, setLoaiChiPhi] = useState<"bao_tri" | "dien_nuoc" | "khac">("dien_nuoc");
  const [soTien, setSoTien] = useState(500000);
  const [moTa, setMoTa] = useState("");
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const advancedMetrics: readonly MetricItem[] = nangCao
    ? [
        {
          label: "Tỷ lệ hủy sân",
          value: `${nangCao.i4_huy_vang_mat.ty_le_huy_pct}%`,
          detail: `${nangCao.i4_huy_vang_mat.so_luot_huy} / ${nangCao.i4_huy_vang_mat.tong_luot_mau_so} lượt`,
          accent: "crimson",
        },
        {
          label: "Tỷ lệ vắng mặt",
          value: `${nangCao.i4_huy_vang_mat.ty_le_vang_mat_pct}%`,
          detail: `${nangCao.i4_huy_vang_mat.so_luot_vang_mat} / ${nangCao.i4_huy_vang_mat.tong_luot_mau_so} lượt`,
          accent: "amber",
        },
        {
          label: "Lợi nhuận & Biên lợi nhuận",
          value: dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.loi_nhuan),
          detail: `Biên lợi nhuận: ${nangCao.i6_chi_phi_loi_nhuan.bien_loi_nhuan_pct}%`,
          accent: "emerald",
        },
        {
          label: "Sự cố & Đánh giá",
          value: `${nangCao.i7_su_co_danh_gia.tong_su_co} sự cố`,
          detail: `${nangCao.i7_su_co_danh_gia.tong_danh_gia} đánh giá · TB ${nangCao.i7_su_co_danh_gia.diem_trung_binh}/5`,
          accent: "default",
        },
      ]
    : [];

  const crmMetrics: readonly MetricItem[] = khachHangKm
    ? [
        {
          label: "Tổng khách trong kỳ",
          value: `${khachHangKm.tong_khach_trong_ky}`,
          detail: "Khách có lượt đặt hợp lệ",
          accent: "default",
        },
        {
          label: "Khách mới / Khách quen",
          value: `${khachHangKm.so_khach_moi} / ${khachHangKm.so_khach_quen}`,
          detail: "Phân loại theo lịch sử trước kỳ",
          accent: "emerald",
        },
        {
          label: "Tổng giảm giá voucher",
          value: dinhDangTienVnd(khachHangKm.tong_giam_voucher),
          detail: "Khuyến mãi đã áp dụng",
          accent: "crimson",
        },
        {
          label: "Chi tiêu qua voucher",
          value: dinhDangTienVnd(khachHangKm.tong_chi_tieu_hop_le),
          detail: "Doanh số gắn chiến dịch",
          accent: "default",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* F6: Công nợ khách cố định */}
      {tab === "cong-no-ca" ? (
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Công nợ khách cố định"
            description="Tính trực tiếp từ hóa đơn và giao dịch thanh toán bất biến, tách riêng nợ phải thu và tiền chờ hoàn."
            action={
              <div className="flex flex-wrap gap-2">
                <StatusBadge tone="neutral" shape="tag">
                  Toàn thời gian
                </StatusBadge>
                {congNo ? (
                  <>
                    <StatusBadge tone="crimson" shape="tag">
                      Tổng còn nợ: {dinhDangTienVnd(congNo.tong_con_no)}
                    </StatusBadge>
                    <StatusBadge tone="amber" shape="tag">
                      Tổng chờ hoàn: {dinhDangTienVnd(congNo.tong_cho_hoan)}
                    </StatusBadge>
                  </>
                ) : null}
                <a
                  href="/api/xuat-bao-cao/cong-no"
                  download
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Xuất CSV công nợ
                </a>
              </div>
            }
          />

          {!congNo || congNo.danh_sach.length === 0 ? (
            <div className="px-5 py-6 text-sm text-[var(--ink-muted)]">
              Hiện không có khách cố định nào còn dư nợ hoặc chờ hoàn tiền.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {congNo.danh_sach.map((kh) => (
                <div key={kh.khach_hang_id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      {kh.ho_ten}{" "}
                      <span className="font-ledger text-xs text-[var(--ink-muted)]">
                        ({kh.ma_khach})
                      </span>
                      {kh.so_dien_thoai ? (
                        <span className="font-ledger text-xs text-[var(--ink-muted)]">
                          {" "}
                          · {kh.so_dien_thoai}
                        </span>
                      ) : null}
                    </p>
                    <div className="flex flex-wrap gap-3 font-ledger text-xs font-semibold">
                      <span className="text-[var(--status-crimson)]">
                        Còn nợ: {dinhDangTienVnd(kh.tong_con_no)}
                      </span>
                      {kh.tong_cho_hoan > 0 ? (
                        <span className="text-[var(--status-amber)]">
                          Chờ hoàn: {dinhDangTienVnd(kh.tong_cho_hoan)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <ul className="mt-2.5 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)]">
                    {kh.cac_luot.map((l) => {
                      const ttDat = nhanTrangThaiLuotDat(l.trang_thai);
                      const ttTien = nhanTrangThaiThanhToan(l.trang_thai_thanh_toan);
                      return (
                        <li
                          key={l.luot_dat_id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="font-ledger text-[var(--ink-primary)]">
                              {l.ma_dat}
                            </strong>
                            <span>· {dinhDangNgayGioVN(l.bat_dau)}</span>
                            <StatusBadge tone={ttDat.tone} shape="tag">
                              {ttDat.label}
                            </StatusBadge>
                            <StatusBadge tone={ttTien.tone} shape="tag">
                              {ttTien.label}
                            </StatusBadge>
                          </div>
                          <span className="font-ledger">
                            Phải trả: {dinhDangTienVnd(l.tong_phai_tra)} · Đã thu:{" "}
                            {dinhDangTienVnd(l.thuc_thu_rong)} ·{" "}
                            <strong className="text-[var(--status-crimson)]">
                              {l.con_no > 0
                                ? `Nợ ${dinhDangTienVnd(l.con_no)}`
                                : `Chờ hoàn ${dinhDangTienVnd(l.tien_cho_hoan)}`}
                            </strong>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Panel>
      ) : null}

      {/* I4–I7 P1 & Nhập chi phí I6 */}
      {tab === "chi-phi-kho" && nangCao ? (
        <section className="space-y-6">
          <MetricStrip items={advancedMetrics} tone="surface" columns={4} />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* I6: Chi phí vận hành */}
            <Panel className="overflow-hidden">
              <PanelHeader title="Doanh thu vs Chi phí bảo trì, điện nước" />
              <div className="space-y-4 p-5">
                <dl className="divide-y divide-[var(--border-hairline)] text-sm">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--ink-secondary)]">Tổng doanh thu kỳ</dt>
                    <dd className="font-ledger font-semibold text-[var(--ink-primary)]">
                      {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.tong_doanh_thu)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--ink-secondary)]">Chi phí bảo trì</dt>
                    <dd className="font-ledger text-[var(--ink-secondary)]">
                      {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.chi_phi_bao_tri)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--ink-secondary)]">Chi phí điện nước</dt>
                    <dd className="font-ledger text-[var(--ink-secondary)]">
                      {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.chi_phi_dien_nuoc)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--ink-secondary)]">Chi phí khác</dt>
                    <dd className="font-ledger text-[var(--ink-secondary)]">
                      {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.chi_phi_khac)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[var(--ink-primary)]">Tổng chi phí</dt>
                    <dd className="font-ledger font-bold text-[var(--status-crimson)]">
                      {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.tong_chi_phi)}
                    </dd>
                  </div>
                </dl>

                {thongBao ? (
                  <p
                    role={thongBao.ok ? "status" : "alert"}
                    className={`rounded-[var(--radius-control)] border px-3 py-2 text-xs font-medium ${
                      thongBao.ok
                        ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                        : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
                    }`}
                  >
                    {thongBao.msg}
                  </p>
                ) : null}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    startTransition(async () => {
                      const res = await nhapChiPhiVanHanhAction({
                        ngayChi,
                        loaiChiPhi,
                        soTien,
                        moTa,
                      });
                      setThongBao({ ok: res.ok, msg: res.thongBao });
                      if (res.ok) {
                        setMoTa("");
                        router.refresh();
                      }
                    });
                  }}
                  className="grid gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2"
                >
                  <div>
                    <label
                      htmlFor="chi-phi-ngay"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Ngày chi
                    </label>
                    <input
                      id="chi-phi-ngay"
                      type="date"
                      value={ngayChi}
                      onChange={(e) => setNgayChi(e.target.value)}
                      required
                      className={`${COMPACT_INPUT} font-ledger`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="chi-phi-loai"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Nhóm chi phí
                    </label>
                    <select
                      id="chi-phi-loai"
                      value={loaiChiPhi}
                      onChange={(e) =>
                        setLoaiChiPhi(e.target.value as "bao_tri" | "dien_nuoc" | "khac")
                      }
                      className={COMPACT_INPUT}
                    >
                      <option value="dien_nuoc">Điện nước</option>
                      <option value="bao_tri">Bảo trì</option>
                      <option value="khac">Chi phí khác</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="chi-phi-so-tien"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Số tiền (VNĐ)
                    </label>
                    <input
                      id="chi-phi-so-tien"
                      type="number"
                      min={1000}
                      step={1000}
                      value={soTien}
                      onChange={(e) => setSoTien(Number(e.target.value))}
                      required
                      className={`${COMPACT_INPUT} font-ledger`}
                    />
                    <p className="mt-1 font-ledger text-xs font-semibold text-[var(--emerald-ink)]">
                      Hiển thị:{" "}
                      {Number.isFinite(soTien) && soTien > 0 ? dinhDangTienVnd(soTien) : "0 đ"}
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="chi-phi-mo-ta"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Mô tả chứng từ
                    </label>
                    <input
                      id="chi-phi-mo-ta"
                      type="text"
                      value={moTa}
                      onChange={(e) => setMoTa(e.target.value)}
                      placeholder="Mô tả chi phí…"
                      required
                      className={COMPACT_INPUT}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isPending}
                    className={buttonClasses({
                      variant: "forest",
                      size: "sm",
                      className: "sm:col-span-2 w-full",
                    })}
                  >
                    {isPending ? "Đang lưu…" : "Nhập chi phí vận hành"}
                  </button>
                </form>
              </div>
            </Panel>

            {/* I5: Tồn kho dưới ngưỡng & dụng cụ hư hỏng */}
            <Panel className="overflow-hidden">
              <PanelHeader title="Hàng dưới ngưỡng & Dụng cụ hư/mất" />
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge tone="amber" shape="tag">
                    Dưới ngưỡng: {nangCao.i5_kho_dung_cu.hang_duoi_nguong.length}
                  </StatusBadge>
                  <StatusBadge tone="neutral" shape="tag">
                    Dụng cụ cho thuê: {nangCao.i5_kho_dung_cu.dung_cu_cho_thue.length}
                  </StatusBadge>
                  <StatusBadge tone="crimson" shape="tag">
                    Phiếu báo hỏng trong kỳ: {nangCao.i5_kho_dung_cu.bao_hong_trong_ky.length}
                  </StatusBadge>
                </div>

                {nangCao.i5_kho_dung_cu.hang_duoi_nguong.length > 0 ? (
                  <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] text-xs text-[var(--status-amber)]">
                    {nangCao.i5_kho_dung_cu.hang_duoi_nguong.map((h) => (
                      <li key={h.id} className="flex items-center justify-between gap-2 py-2">
                        <span>
                          <strong className="font-ledger">{h.ma_hang}</strong> · {h.ten_hang}
                        </span>
                        <span className="font-ledger font-semibold whitespace-nowrap">
                          Còn {h.so_luong_kha_dung} / ngưỡng {h.muc_canh_bao}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--ink-muted)]">
                    Không có mặt hàng nào chạm ngưỡng cảnh báo tồn tối thiểu.
                  </p>
                )}

                {nangCao.i5_kho_dung_cu.dung_cu_cho_thue.length > 0 ? (
                  <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
                    <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Tình trạng dụng cụ cho thuê:
                    </p>
                    <div tabIndex={0} className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-xs">
                        <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                          <tr>
                            <th className="px-2.5 py-1.5">Mã</th>
                            <th className="px-2.5 py-1.5">Dụng cụ</th>
                            <th className="px-2.5 py-1.5 text-right">Khả dụng / Tổng</th>
                            <th className="px-2.5 py-1.5">Tình trạng</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-hairline)]">
                          {nangCao.i5_kho_dung_cu.dung_cu_cho_thue.map((dc) => (
                            <tr key={dc.id}>
                              <td className="px-2.5 py-1.5 font-ledger text-[var(--ink-primary)]">
                                {dc.ma_hang}
                              </td>
                              <td className="px-2.5 py-1.5 text-[var(--ink-primary)]">
                                {dc.ten_hang}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-ledger text-[var(--ink-secondary)]">
                                {dc.so_luong_kha_dung} / {dc.ton_kho}
                              </td>
                              <td className="px-2.5 py-1.5">
                                <StatusBadge
                                  tone={
                                    dc.tinh_trang === "hu_hong_mat"
                                      ? "crimson"
                                      : dc.tinh_trang === "dang_thue"
                                        ? "amber"
                                        : "emerald"
                                  }
                                  shape="tag"
                                >
                                  {nhanTinhTrangDungCu(dc.tinh_trang)}
                                </StatusBadge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}

                {nangCao.i5_kho_dung_cu.bao_hong_trong_ky.length > 0 ? (
                  <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] pt-1 text-xs text-[var(--status-crimson)]">
                    {nangCao.i5_kho_dung_cu.bao_hong_trong_ky.map((bh) => (
                      <li
                        key={bh.ma_phieu}
                        className="flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <span>
                          <strong className="font-ledger">{bh.ma_phieu}</strong>: {bh.ten_hang} ×{" "}
                          {bh.so_luong} ({nhanTinhTrangDungCu(bh.tinh_trang)})
                        </span>
                        <span className="font-ledger font-semibold">
                          Đền: {dinhDangTienVnd(bh.muc_den_xac_nhan)} ({bh.ly_do})
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </Panel>
          </div>

          {/* I7 (P1): Báo cáo chi tiết sự cố & khiếu nại / đánh giá */}
          <Panel className="overflow-hidden">
            <PanelHeader title="Báo cáo sự cố & Khiếu nại / Đánh giá" />
            <div className="grid gap-4 p-5 text-xs md:grid-cols-3">
              <div className="space-y-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="font-semibold text-[var(--ink-secondary)]">Sự cố theo mức độ</p>
                {nangCao.i7_su_co_danh_gia.theo_muc_do.length === 0 ? (
                  <p className="text-[var(--ink-muted)]">Chưa có sự cố trong kỳ.</p>
                ) : (
                  <ul className="space-y-1">
                    {nangCao.i7_su_co_danh_gia.theo_muc_do.map((item) => {
                      const md = nhanMucDoSuCo(item.muc_do);
                      return (
                        <li key={item.muc_do} className="flex items-center justify-between">
                          <StatusBadge tone={md.tone} shape="tag">
                            {md.label}
                          </StatusBadge>
                          <strong className="font-ledger text-[var(--ink-primary)]">
                            {item.so_luong}
                          </strong>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="font-semibold text-[var(--ink-secondary)]">Sự cố theo trạng thái</p>
                {nangCao.i7_su_co_danh_gia.theo_trang_thai.length === 0 ? (
                  <p className="text-[var(--ink-muted)]">Chưa có sự cố trong kỳ.</p>
                ) : (
                  <ul className="space-y-1">
                    {nangCao.i7_su_co_danh_gia.theo_trang_thai.map((item) => {
                      const tt = nhanTrangThaiSuCo(item.trang_thai);
                      return (
                        <li key={item.trang_thai} className="flex items-center justify-between">
                          <StatusBadge tone={tt.tone} shape="tag">
                            {tt.label}
                          </StatusBadge>
                          <strong className="font-ledger text-[var(--ink-primary)]">
                            {item.so_luong}
                          </strong>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="font-semibold text-[var(--ink-secondary)]">
                  Xử lý khiếu nại &amp; Đánh giá
                </p>
                <ul className="space-y-1 text-[var(--ink-secondary)]">
                  <li className="flex justify-between">
                    <span>Tổng phản hồi / đánh giá</span>
                    <strong className="font-ledger">
                      {nangCao.i7_su_co_danh_gia.tong_danh_gia}
                    </strong>
                  </li>
                  <li className="flex justify-between">
                    <span>Điểm trung bình</span>
                    <strong className="font-ledger">
                      {nangCao.i7_su_co_danh_gia.diem_trung_binh}★
                    </strong>
                  </li>
                  <li className="flex justify-between text-[var(--status-amber)]">
                    <span>Chờ xử lý</span>
                    <strong className="font-ledger">{nangCao.i7_su_co_danh_gia.cho_xu_ly}</strong>
                  </li>
                  <li className="flex justify-between text-[var(--emerald-ink)]">
                    <span>Đã phản hồi</span>
                    <strong className="font-ledger">{nangCao.i7_su_co_danh_gia.da_phan_hoi}</strong>
                  </li>
                </ul>
              </div>
            </div>
          </Panel>
        </section>
      ) : null}

      {/* I7 (P2): Phân tích khách quen / khách mới & hiệu quả khuyến mãi */}
      {tab === "doanh-thu" && khachHangKm ? (
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Phân tích khách quen / khách mới & Hiệu quả khuyến mãi"
            description="Khách quen là khách đã có lượt đặt hợp lệ trước ngày bắt đầu kỳ báo cáo."
          />
          <div className="space-y-5 p-5 [&>div:first-child]:rounded-none [&>div:first-child]:border-0">
            <MetricStrip items={crmMetrics} tone="surface" columns={4} />

            {khachHangKm.theo_chien_dich.length > 0 ? (
              <div
                tabIndex={0}
                className="overflow-x-auto border-t border-[var(--border-hairline)] pt-2"
              >
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-xs">
                  <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-4 py-2.5">Mã voucher</th>
                      <th className="px-4 py-2.5">Chiến dịch</th>
                      <th className="px-4 py-2.5 text-right">Lượt dùng</th>
                      <th className="px-4 py-2.5 text-right">Tổng giảm</th>
                      <th className="px-4 py-2.5 text-right">Chi tiêu hợp lệ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    {khachHangKm.theo_chien_dich.map((cd) => (
                      <tr key={cd.voucher_id} className="hover:bg-[var(--bg-canvas)]/70">
                        <td className="px-4 py-2.5 font-ledger font-bold text-[var(--ink-primary)]">
                          {cd.ma_voucher}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                          {cd.ten_chuong_trinh}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-secondary)]">
                          {cd.so_luot_dung}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--status-crimson)]">
                          {dinhDangTienVnd(cd.tong_giam)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                          {dinhDangTienVnd(cd.tong_chi_tieu_hop_le)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

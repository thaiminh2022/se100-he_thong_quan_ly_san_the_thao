"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhapChiPhiVanHanhAction } from "@/lib/ke-toan/actions";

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

export function BaoCaoNangCaoPanel({
  congNo,
  nangCao,
  khachHangKm,
  ngayMacDinh,
}: {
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

  return (
    <div className="space-y-6">
      {/* F6: Công nợ khách cố định */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Công nợ khách cố định (F6)</h2>
            <p className="text-xs text-slate-600">
              Tính trực tiếp từ hóa đơn và giao dịch thanh toán bất biến, tách riêng nợ phải thu và
              tiền chờ hoàn.
            </p>
          </div>
          {congNo ? (
            <div className="flex gap-3 text-xs">
              <span className="rounded-lg bg-rose-50 px-3 py-1.5 font-bold text-rose-800">
                Tổng còn nợ: {dinhDangTienVnd(congNo.tong_con_no)}
              </span>
              <span className="rounded-lg bg-amber-50 px-3 py-1.5 font-bold text-amber-800">
                Tổng chờ hoàn: {dinhDangTienVnd(congNo.tong_cho_hoan)}
              </span>
            </div>
          ) : null}
        </div>

        {!congNo || congNo.danh_sach.length === 0 ? (
          <p className="text-sm text-slate-500">
            Hiện không có khách cố định nào còn dư nợ hoặc chờ hoàn tiền.
          </p>
        ) : (
          <div className="space-y-3">
            {congNo.danh_sach.map((kh) => (
              <div key={kh.khach_hang_id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    {kh.ho_ten} ({kh.ma_khach}){kh.so_dien_thoai ? ` · ${kh.so_dien_thoai}` : ""}
                  </p>
                  <div className="flex gap-2 text-xs">
                    <span className="font-bold text-rose-700">
                      Còn nợ: {dinhDangTienVnd(kh.tong_con_no)}
                    </span>
                    {kh.tong_cho_hoan > 0 ? (
                      <span className="font-bold text-amber-700">
                        · Chờ hoàn: {dinhDangTienVnd(kh.tong_cho_hoan)}
                      </span>
                    ) : null}
                  </div>
                </div>
                <ul className="mt-2 divide-y divide-slate-100 text-xs text-slate-700">
                  {kh.cac_luot.map((l) => (
                    <li key={l.luot_dat_id} className="flex flex-wrap justify-between py-1.5">
                      <span>
                        <strong className="font-mono">{l.ma_dat}</strong> ·{" "}
                        {dinhDangNgayGioVN(l.bat_dau)} ({l.trang_thai})
                      </span>
                      <span>
                        Phải trả: {dinhDangTienVnd(l.tong_phai_tra)} · Đã thu:{" "}
                        {dinhDangTienVnd(l.thuc_thu_rong)} ·{" "}
                        <strong className="text-rose-700">
                          {l.con_no > 0
                            ? `Nợ ${dinhDangTienVnd(l.con_no)}`
                            : `Chờ hoàn ${dinhDangTienVnd(l.tien_cho_hoan)}`}
                        </strong>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* I4–I7 P1 & Nhập chi phí I6 */}
      {nangCao ? (
        <section className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold uppercase text-slate-500">I4 · Tỷ lệ hủy sân</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">
                {nangCao.i4_huy_vang_mat.ty_le_huy_pct}%
              </p>
              <p className="text-xs text-slate-500">
                {nangCao.i4_huy_vang_mat.so_luot_huy} / {nangCao.i4_huy_vang_mat.tong_luot_mau_so}{" "}
                lượt
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold uppercase text-slate-500">I4 · Tỷ lệ vắng mặt</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">
                {nangCao.i4_huy_vang_mat.ty_le_vang_mat_pct}%
              </p>
              <p className="text-xs text-slate-500">
                {nangCao.i4_huy_vang_mat.so_luot_vang_mat} /{" "}
                {nangCao.i4_huy_vang_mat.tong_luot_mau_so} lượt
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold uppercase text-slate-500">
                I6 · Lợi nhuận &amp; Biên
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.loi_nhuan)}
              </p>
              <p className="text-xs text-slate-500">
                Biên lợi nhuận: {nangCao.i6_chi_phi_loi_nhuan.bien_loi_nhuan_pct}%
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-semibold uppercase text-slate-500">
                I7 · Sự cố &amp; Đánh giá
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {nangCao.i7_su_co_danh_gia.tong_su_co} sự cố
              </p>
              <p className="text-xs text-slate-500">
                {nangCao.i7_su_co_danh_gia.tong_danh_gia} đánh giá · TB{" "}
                {nangCao.i7_su_co_danh_gia.diem_trung_binh}★
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* I6: Chi phí vận hành */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                I6 · Doanh thu vs Chi phí bảo trì, điện nước
              </h3>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-slate-600">Tổng doanh thu kỳ:</dt>
                <dd className="text-right font-semibold">
                  {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.tong_doanh_thu)}
                </dd>
                <dt className="text-slate-600">Chi phí bảo trì:</dt>
                <dd className="text-right">
                  {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.chi_phi_bao_tri)}
                </dd>
                <dt className="text-slate-600">Chi phí điện nước:</dt>
                <dd className="text-right">
                  {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.chi_phi_dien_nuoc)}
                </dd>
                <dt className="text-slate-600">Chi phí khác:</dt>
                <dd className="text-right">
                  {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.chi_phi_khac)}
                </dd>
                <dt className="font-semibold text-slate-900">Tổng chi phí:</dt>
                <dd className="text-right font-bold text-rose-700">
                  {dinhDangTienVnd(nangCao.i6_chi_phi_loi_nhuan.tong_chi_phi)}
                </dd>
              </dl>

              {thongBao ? (
                <p
                  className={`text-xs font-medium ${thongBao.ok ? "text-emerald-700" : "text-rose-700"}`}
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
                className="grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2"
              >
                <input
                  type="date"
                  value={ngayChi}
                  onChange={(e) => setNgayChi(e.target.value)}
                  required
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <select
                  value={loaiChiPhi}
                  onChange={(e) =>
                    setLoaiChiPhi(e.target.value as "bao_tri" | "dien_nuoc" | "khac")
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="dien_nuoc">Điện nước</option>
                  <option value="bao_tri">Bảo trì</option>
                  <option value="khac">Chi phí khác</option>
                </select>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={soTien}
                  onChange={(e) => setSoTien(Number(e.target.value))}
                  required
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={moTa}
                  onChange={(e) => setMoTa(e.target.value)}
                  placeholder="Mô tả chi phí..."
                  required
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="sm:col-span-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  {isPending ? "Đang lưu..." : "Nhập chi phí vận hành"}
                </button>
              </form>
            </div>

            {/* I5: Tồn kho dưới ngưỡng & dụng cụ hư hỏng */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                I5 · Hàng dưới ngưỡng &amp; Dụng cụ hư/mất
              </h3>
              <p className="text-xs text-slate-600">
                Mặt hàng dưới ngưỡng cảnh báo:{" "}
                <strong>{nangCao.i5_kho_dung_cu.hang_duoi_nguong.length}</strong> · Phiếu báo hỏng
                trong kỳ: <strong>{nangCao.i5_kho_dung_cu.bao_hong_trong_ky.length}</strong>
              </p>
              {nangCao.i5_kho_dung_cu.hang_duoi_nguong.length > 0 ? (
                <ul className="space-y-1 text-xs text-amber-900">
                  {nangCao.i5_kho_dung_cu.hang_duoi_nguong.map((h) => (
                    <li key={h.id}>
                      • {h.ma_hang} - {h.ten_hang}: còn {h.so_luong_kha_dung} (ngưỡng{" "}
                      {h.muc_canh_bao})
                    </li>
                  ))}
                </ul>
              ) : null}
              {nangCao.i5_kho_dung_cu.bao_hong_trong_ky.length > 0 ? (
                <ul className="space-y-1 text-xs text-rose-800 border-t border-slate-100 pt-2">
                  {nangCao.i5_kho_dung_cu.bao_hong_trong_ky.map((bh) => (
                    <li key={bh.ma_phieu}>
                      • {bh.ma_phieu}: {bh.ten_hang} × {bh.so_luong} ({bh.tinh_trang}) — Đền:{" "}
                      {dinhDangTienVnd(bh.muc_den_xac_nhan)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* I7 (P2): Phân tích khách quen / khách mới & hiệu quả khuyến mãi */}
      {khachHangKm ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              I7 (P2) · Phân tích khách quen / khách mới &amp; Hiệu quả khuyến mãi
            </h2>
            <p className="text-xs text-slate-600">
              Khách quen là khách đã có lượt đặt hợp lệ trước ngày bắt đầu kỳ báo cáo.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-4 text-sm">
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Tổng khách trong kỳ</p>
              <p className="text-xl font-bold text-slate-900">{khachHangKm.tong_khach_trong_ky}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Khách mới / Khách quen</p>
              <p className="text-xl font-bold text-emerald-700">
                {khachHangKm.so_khach_moi} / {khachHangKm.so_khach_quen}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Tổng giảm giá voucher</p>
              <p className="text-xl font-bold text-rose-700">
                {dinhDangTienVnd(khachHangKm.tong_giam_voucher)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Chi tiêu qua voucher</p>
              <p className="text-xl font-bold text-slate-900">
                {dinhDangTienVnd(khachHangKm.tong_chi_tieu_hop_le)}
              </p>
            </div>
          </div>
          {khachHangKm.theo_chien_dich.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2">Mã voucher</th>
                    <th className="px-4 py-2">Chiến dịch</th>
                    <th className="px-4 py-2 text-right">Lượt dùng</th>
                    <th className="px-4 py-2 text-right">Tổng giảm</th>
                    <th className="px-4 py-2 text-right">Chi tiêu hợp lệ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {khachHangKm.theo_chien_dich.map((cd) => (
                    <tr key={cd.voucher_id}>
                      <td className="px-4 py-2 font-mono font-bold">{cd.ma_voucher}</td>
                      <td className="px-4 py-2">{cd.ten_chuong_trinh}</td>
                      <td className="px-4 py-2 text-right">{cd.so_luot_dung}</td>
                      <td className="px-4 py-2 text-right">{dinhDangTienVnd(cd.tong_giam)}</td>
                      <td className="px-4 py-2 text-right">
                        {dinhDangTienVnd(cd.tong_chi_tieu_hop_le)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

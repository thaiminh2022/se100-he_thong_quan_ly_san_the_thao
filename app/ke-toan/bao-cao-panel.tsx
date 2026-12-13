import Link from "next/link";
import { dinhDangNgayGioVN, dinhDangTienVnd, NHAN_MON } from "@/lib/dat-san/types";

export interface BaoCaoTongHopData {
  readonly tu_ngay: string;
  readonly den_ngay: string;
  readonly loai_ky: string;
  readonly tong_quan: {
    readonly so_luot_hoan_thanh: number;
    readonly doanh_thu_san: number;
    readonly tong_gio_ban: number;
    readonly tong_gio_mo_tat_ca_san: number;
    readonly tong_gio_mo_san_hoat_dong: number;
    readonly ty_le_lap_day_tat_ca_san: number;
    readonly ty_le_lap_day_san_hoat_dong: number;
    readonly gio_thap_diem: number;
    readonly gio_cao_diem: number;
    readonly doanh_thu_thap_diem: number;
    readonly doanh_thu_cao_diem: number;
    readonly tong_thu: number;
    readonly tong_hoan: number;
    readonly thuc_thu_rong: number;
  };
  readonly theo_ky: readonly {
    readonly ky: string;
    readonly so_luot: number;
    readonly gio_ban: number;
    readonly doanh_thu_san: number;
  }[];
  readonly theo_mon: readonly {
    readonly loai_mon: string;
    readonly so_luot: number;
    readonly gio_ban: number;
    readonly doanh_thu_san: number;
  }[];
  readonly theo_san: readonly {
    readonly san_id: string;
    readonly ma_san: string;
    readonly ten_san: string;
    readonly loai_mon: string;
    readonly so_luot: number;
    readonly gio_ban: number;
    readonly doanh_thu_san: number;
  }[];
  readonly theo_phuong_thuc: readonly {
    readonly phuong_thuc: string;
    readonly tong_thu: number;
    readonly tong_hoan: number;
    readonly thuc_thu_rong: number;
  }[];
  readonly theo_nhan_vien: readonly {
    readonly ten_nhan_vien: string;
    readonly ma_nhan_vien: string;
    readonly tong_thu: number;
    readonly tong_hoan: number;
  }[];
  readonly doi_soat_ca: readonly {
    readonly id: string;
    readonly ma_ca: string;
    readonly nhan_vien_ten: string;
    readonly thoi_diem_mo: string;
    readonly thoi_diem_chot: string | null;
    readonly trang_thai: string;
    readonly tien_mat_dau_ca: number;
    readonly du_kien_tien_mat: number;
    readonly du_kien_pos: number;
    readonly du_kien_qr: number;
    readonly thuc_te_tien_mat: number | null;
    readonly thuc_te_pos: number | null;
    readonly thuc_te_qr: number | null;
    readonly chenh_lech_tien_mat: number;
    readonly chenh_lech_pos: number;
    readonly chenh_lech_qr: number;
    readonly ly_do_chenh_lech: string | null;
    readonly trang_thai_xu_ly: string;
  }[];
}

const NHAN_PHUONG_THUC: Record<string, string> = {
  cong_online_gia_lap: "Cổng online (giả lập)",
  tien_mat: "Tiền mặt",
  pos_gia_lap: "POS (giả lập)",
  qr_tinh_gia_lap: "QR tĩnh (giả lập)",
};

export function BaoCaoPanel({ baoCao }: { readonly baoCao: BaoCaoTongHopData }) {
  const tq = baoCao.tong_quan;

  return (
    <div className="space-y-6">
      {/* Bộ lọc kỳ báo cáo & preset T16 */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="tuNgay" className="block text-xs font-semibold text-slate-700">
              Từ ngày
            </label>
            <input
              id="tuNgay"
              name="tuNgay"
              type="date"
              defaultValue={baoCao.tu_ngay}
              className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="denNgay" className="block text-xs font-semibold text-slate-700">
              Đến ngày
            </label>
            <input
              id="denNgay"
              name="denNgay"
              type="date"
              defaultValue={baoCao.den_ngay}
              className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="loaiKy" className="block text-xs font-semibold text-slate-700">
              Nhóm theo
            </label>
            <select
              id="loaiKy"
              name="loaiKy"
              defaultValue={baoCao.loai_ky}
              className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              <option value="ngay">Ngày</option>
              <option value="tuan">Tuần</option>
              <option value="thang">Tháng</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Xem báo cáo
          </button>
        </form>

        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/ke-toan?tuNgay=2026-11-16&denNgay=2026-11-22&loaiKy=ngay"
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-100"
          >
            Tuần mẫu T16 (16–22/11/2026)
          </Link>
          <Link
            href="/ke-toan?tuNgay=2026-09-02&denNgay=2026-09-02&loaiKy=ngay"
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-100"
          >
            Ngày lễ T16 (02/09/2026)
          </Link>
          <Link
            href="/ke-toan?tuNgay=2026-01-01&denNgay=2026-12-31&loaiKy=thang"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Cả năm 2026
          </Link>
        </div>
      </section>

      {/* KPI tổng quan: Tách bạch Doanh thu sân (hoan_thanh) & Dòng tiền thu-hoàn */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Doanh thu tiền sân ({tq.so_luot_hoan_thanh} lượt hoàn thành)
          </p>
          <p data-testid="doanh-thu-san" className="mt-2 text-2xl font-bold text-slate-900">
            {dinhDangTienVnd(tq.doanh_thu_san)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Thấp điểm: {dinhDangTienVnd(tq.doanh_thu_thap_diem)} · Cao điểm:{" "}
            {dinhDangTienVnd(tq.doanh_thu_cao_diem)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Giờ bán &amp; Tỷ lệ lấp đầy (I2)
          </p>
          <p data-testid="ty-le-lap-day" className="mt-2 text-2xl font-bold text-sky-700">
            {tq.ty_le_lap_day_tat_ca_san}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {tq.tong_gio_ban}h / {tq.tong_gio_mo_tat_ca_san}h (tất cả sân) ·{" "}
            {tq.ty_le_lap_day_san_hoat_dong}% (sân hoạt động)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">Tổng thu / Hoàn thành công</p>
          <p data-testid="tong-thu-ky" className="mt-2 text-2xl font-bold text-emerald-700">
            {dinhDangTienVnd(tq.tong_thu)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Hoàn: {dinhDangTienVnd(tq.tong_hoan)}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">Thực thu ròng (Thu − Hoàn)</p>
          <p data-testid="thuc-thu-rong" className="mt-2 text-2xl font-bold text-slate-900">
            {dinhDangTienVnd(tq.thuc_thu_rong)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Giờ TĐ: {tq.gio_thap_diem}h · Giờ CĐ: {tq.gio_cao_diem}h
          </p>
        </div>
      </section>

      {/* Phân rã theo môn & phương thức */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-slate-900">Doanh thu theo môn thể thao</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Môn</th>
                  <th className="px-4 py-2 text-right">Số lượt</th>
                  <th className="px-4 py-2 text-right">Giờ bán</th>
                  <th className="px-4 py-2 text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {baoCao.theo_mon.map((m) => (
                  <tr key={m.loai_mon}>
                    <td className="px-4 py-2 font-medium">
                      {NHAN_MON[m.loai_mon as keyof typeof NHAN_MON] ?? m.loai_mon}
                    </td>
                    <td className="px-4 py-2 text-right">{m.so_luot}</td>
                    <td className="px-4 py-2 text-right">{m.gio_ban}h</td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {dinhDangTienVnd(m.doanh_thu_san)}
                    </td>
                  </tr>
                ))}
                {baoCao.theo_mon.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-4 text-center text-xs text-slate-500">
                      Không có lượt hoàn thành trong kỳ.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-slate-900">
              Dòng tiền theo phương thức thanh toán
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Phương thức</th>
                  <th className="px-4 py-2 text-right">Thu</th>
                  <th className="px-4 py-2 text-right">Hoàn</th>
                  <th className="px-4 py-2 text-right">Thực thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {baoCao.theo_phuong_thuc.map((p) => (
                  <tr key={p.phuong_thuc}>
                    <td className="px-4 py-2 font-medium">
                      {NHAN_PHUONG_THUC[p.phuong_thuc] ?? p.phuong_thuc}
                    </td>
                    <td className="px-4 py-2 text-right text-emerald-700">
                      {dinhDangTienVnd(p.tong_thu)}
                    </td>
                    <td className="px-4 py-2 text-right text-rose-700">
                      {dinhDangTienVnd(p.tong_hoan)}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {dinhDangTienVnd(p.thuc_thu_rong)}
                    </td>
                  </tr>
                ))}
                {baoCao.theo_phuong_thuc.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-4 text-center text-xs text-slate-500">
                      Không có giao dịch trong kỳ.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Theo kỳ & theo nhân viên */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-slate-900">
              Doanh thu theo kỳ ({baoCao.loai_ky})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Kỳ</th>
                  <th className="px-4 py-2 text-right">Lượt</th>
                  <th className="px-4 py-2 text-right">Giờ bán</th>
                  <th className="px-4 py-2 text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {baoCao.theo_ky.map((k) => (
                  <tr key={k.ky}>
                    <td className="px-4 py-2 font-mono text-xs">{k.ky}</td>
                    <td className="px-4 py-2 text-right">{k.so_luot}</td>
                    <td className="px-4 py-2 text-right">{k.gio_ban}h</td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {dinhDangTienVnd(k.doanh_thu_san)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-slate-900">Thu chi theo nhân viên (I3)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Nhân viên</th>
                  <th className="px-4 py-2 text-right">Tổng thu</th>
                  <th className="px-4 py-2 text-right">Tổng hoàn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {baoCao.theo_nhan_vien.map((nv) => (
                  <tr key={nv.ma_nhan_vien}>
                    <td className="px-4 py-2">
                      {nv.ten_nhan_vien}{" "}
                      <span className="font-mono text-xs text-slate-500">({nv.ma_nhan_vien})</span>
                    </td>
                    <td className="px-4 py-2 text-right font-semibold text-emerald-700">
                      {dinhDangTienVnd(nv.tong_thu)}
                    </td>
                    <td className="px-4 py-2 text-right text-rose-700">
                      {dinhDangTienVnd(nv.tong_hoan)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Đối soát ca làm */}
      {baoCao.doi_soat_ca.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-slate-900">Đối soát ca làm trong kỳ (I3)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Mã ca &amp; Nhân viên</th>
                  <th className="px-4 py-2 text-left">Mở ca</th>
                  <th className="px-4 py-2 text-right">Chênh lệch TM</th>
                  <th className="px-4 py-2 text-left">Trạng thái xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {baoCao.doi_soat_ca.map((ca) => (
                  <tr key={ca.id}>
                    <td className="px-4 py-2">
                      <span className="font-mono text-xs font-semibold">{ca.ma_ca}</span> ·{" "}
                      {ca.nhan_vien_ten}
                    </td>
                    <td className="px-4 py-2 text-xs text-slate-600">
                      {dinhDangNgayGioVN(ca.thoi_diem_mo)}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {dinhDangTienVnd(ca.chenh_lech_tien_mat)}
                    </td>
                    <td className="px-4 py-2 text-xs">{ca.trang_thai_xu_ly}</td>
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

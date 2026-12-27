import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { MetricStrip, Panel, PanelHeader, type MetricItem } from "@/components/ui/panel";
import {
  NHAN_MON,
  congNgayYYYYMMDD,
  dinhDangNgayGioVN,
  dinhDangTienVnd,
  layNgayHienTaiVN,
} from "@/lib/dat-san/types";
import { nhanPhuongThucThanhToan, nhanXuLyCa } from "@/lib/ui/status-labels";
import { BieuDoDoanhThu } from "./bieu-do-doanh-thu";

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

export function BaoCaoPanel({
  baoCao,
  tab = "doanh-thu",
}: {
  readonly baoCao: BaoCaoTongHopData;
  readonly tab?: "doanh-thu" | "cong-no-ca" | "chi-phi-kho" | "so-cai";
}) {
  const tq = baoCao.tong_quan;
  const tongDoanhThuMon = Math.max(
    1,
    baoCao.theo_mon.reduce((sum, m) => sum + m.doanh_thu_san, 0),
  );
  const maxDoanhThuKy = Math.max(1, ...baoCao.theo_ky.map((k) => k.doanh_thu_san));

  const homNay = layNgayHienTaiVN();
  const bayNgayTruoc = congNgayYYYYMMDD(homNay, -6);
  const dauThang = `${homNay.slice(0, 7)}-01`;

  const isHomNay = baoCao.tu_ngay === homNay && baoCao.den_ngay === homNay;
  const isBayNgay = baoCao.tu_ngay === bayNgayTruoc && baoCao.den_ngay === homNay;
  const isThangNay = baoCao.tu_ngay === dauThang && baoCao.den_ngay === homNay;
  const isT16Week = baoCao.tu_ngay === "2026-11-16" && baoCao.den_ngay === "2026-11-22";
  const isT16Holiday = baoCao.tu_ngay === "2026-09-02" && baoCao.den_ngay === "2026-09-02";
  const isFullYear = baoCao.tu_ngay === "2026-01-01" && baoCao.den_ngay === "2026-12-31";

  const tongLuotMon = baoCao.theo_mon.reduce((s, m) => s + m.so_luot, 0);
  const tongGioMon = baoCao.theo_mon.reduce((s, m) => s + m.gio_ban, 0);
  const tongThuPt = baoCao.theo_phuong_thuc.reduce((s, p) => s + p.tong_thu, 0);
  const tongHoanPt = baoCao.theo_phuong_thuc.reduce((s, p) => s + p.tong_hoan, 0);
  const tongRongPt = baoCao.theo_phuong_thuc.reduce((s, p) => s + p.thuc_thu_rong, 0);
  const tongLuotSan = baoCao.theo_san.reduce((s, r) => s + r.so_luot, 0);
  const tongGioSan = baoCao.theo_san.reduce((s, r) => s + r.gio_ban, 0);
  const tongDoanhThuSan = baoCao.theo_san.reduce((s, r) => s + r.doanh_thu_san, 0);
  const maxDoanhThuSan = Math.max(1, ...baoCao.theo_san.map((s) => s.doanh_thu_san));

  const summaryMetrics: readonly MetricItem[] = [
    {
      label: `Doanh thu tiền sân (${tq.so_luot_hoan_thanh} lượt hoàn thành)`,
      value: dinhDangTienVnd(tq.doanh_thu_san),
      detail: `Thấp điểm: ${dinhDangTienVnd(tq.doanh_thu_thap_diem)} · Cao điểm: ${dinhDangTienVnd(tq.doanh_thu_cao_diem)}`,
      accent: "default",
      testId: "doanh-thu-san",
    },
    {
      label: "Giờ bán & Tỷ lệ lấp đầy",
      value: `${tq.ty_le_lap_day_tat_ca_san}%`,
      detail: `${tq.tong_gio_ban}h / ${tq.tong_gio_mo_tat_ca_san}h (tất cả sân) · ${tq.ty_le_lap_day_san_hoat_dong}% (hoạt động)`,
      accent: "cobalt",
      testId: "ty-le-lap-day",
    },
    {
      label: "Tổng thu / Hoàn thành công",
      value: dinhDangTienVnd(tq.tong_thu),
      detail: `Hoàn: ${dinhDangTienVnd(tq.tong_hoan)}`,
      accent: "emerald",
      testId: "tong-thu-ky",
    },
    {
      label: "Thực thu ròng (Thu − Hoàn)",
      value: dinhDangTienVnd(tq.thuc_thu_rong),
      detail: `Giờ TĐ: ${tq.gio_thap_diem}h · Giờ CĐ: ${tq.gio_cao_diem}h`,
      accent: "default",
      testId: "thuc-thu-rong",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Bộ lọc kỳ báo cáo & preset T16 */}
      <Panel className="overflow-hidden">
        <div className="p-4 sm:p-5">
          <form method="get" className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="tab" value={tab} />
            <div>
              <FieldLabel htmlFor="tuNgay" className="sm:text-xs">
                Từ ngày
              </FieldLabel>
              <Input
                id="tuNgay"
                name="tuNgay"
                type="date"
                mono
                defaultValue={baoCao.tu_ngay}
                className="mt-1 w-auto"
              />
            </div>
            <div>
              <FieldLabel htmlFor="denNgay" className="sm:text-xs">
                Đến ngày
              </FieldLabel>
              <Input
                id="denNgay"
                name="denNgay"
                type="date"
                mono
                defaultValue={baoCao.den_ngay}
                className="mt-1 w-auto"
              />
            </div>
            <div>
              <FieldLabel htmlFor="loaiKy" className="sm:text-xs">
                Nhóm theo
              </FieldLabel>
              <Select
                id="loaiKy"
                name="loaiKy"
                defaultValue={baoCao.loai_ky}
                className="mt-1 w-auto"
              >
                <option value="ngay">Ngày</option>
                <option value="tuan">Tuần</option>
                <option value="thang">Tháng</option>
              </Select>
            </div>
            <button type="submit" className={buttonClasses({ variant: "forest", size: "md" })}>
              Xem báo cáo
            </button>
            <a
              href={`/api/xuat-bao-cao/doanh-thu?tuNgay=${encodeURIComponent(baoCao.tu_ngay)}&denNgay=${encodeURIComponent(baoCao.den_ngay)}&loaiKy=${encodeURIComponent(baoCao.loai_ky)}`}
              download
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              Xuất CSV
            </a>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 text-xs sm:px-5">
          <span className="font-semibold text-[var(--ink-muted)] mr-1">Chọn nhanh kỳ:</span>
          <Link
            href={`/ke-toan?tab=${tab}&tuNgay=${homNay}&denNgay=${homNay}&loaiKy=ngay`}
            className={`rounded-[var(--radius-control)] border px-3 py-1 font-semibold transition-colors ${
              isHomNay
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Hôm nay
          </Link>
          <Link
            href={`/ke-toan?tab=${tab}&tuNgay=${bayNgayTruoc}&denNgay=${homNay}&loaiKy=ngay`}
            className={`rounded-[var(--radius-control)] border px-3 py-1 font-semibold transition-colors ${
              isBayNgay
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            7 ngày qua
          </Link>
          <Link
            href={`/ke-toan?tab=${tab}&tuNgay=${dauThang}&denNgay=${homNay}&loaiKy=ngay`}
            className={`rounded-[var(--radius-control)] border px-3 py-1 font-semibold transition-colors ${
              isThangNay
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Tháng này
          </Link>
          <Link
            href={`/ke-toan?tab=${tab}&tuNgay=2026-11-16&denNgay=2026-11-22&loaiKy=ngay`}
            title="Tuần đối chiếu mẫu (16–22/11/2026)"
            className={`rounded-[var(--radius-control)] border px-3 py-1 font-semibold transition-colors ${
              isT16Week
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Tuần mẫu (16–22/11/2026)
          </Link>
          <Link
            href={`/ke-toan?tab=${tab}&tuNgay=2026-09-02&denNgay=2026-09-02&loaiKy=ngay`}
            title="Ngày lễ mẫu (02/09/2026)"
            className={`rounded-[var(--radius-control)] border px-3 py-1 font-semibold transition-colors ${
              isT16Holiday
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Ngày lễ (02/09/2026)
          </Link>
          <Link
            href={`/ke-toan?tab=${tab}&tuNgay=2026-01-01&denNgay=2026-12-31&loaiKy=thang`}
            className={`rounded-[var(--radius-control)] border px-3 py-1 font-semibold transition-colors ${
              isFullYear
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Cả năm 2026
          </Link>
          <StatusBadge tone="emerald" shape="tag" className="ml-auto">
            Theo kỳ chọn: {baoCao.tu_ngay} → {baoCao.den_ngay}
          </StatusBadge>
        </div>
      </Panel>

      {tab === "doanh-thu" ? (
        <>
          {/* KPI tổng quan: Tách bạch Doanh thu sân (hoan_thanh) & Dòng tiền thu-hoàn */}
          <MetricStrip items={summaryMetrics} tone="surface" columns={4} />

          {/* Phân rã theo môn & phương thức */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel className="overflow-hidden">
              <PanelHeader title="Doanh thu theo môn thể thao" />
              <BieuDoDoanhThu
                tieuDe="Biểu đồ doanh thu theo môn thể thao"
                tone="emerald"
                height={170}
                duLieu={baoCao.theo_mon.map((m) => ({
                  nhan: NHAN_MON[m.loai_mon as keyof typeof NHAN_MON] ?? m.loai_mon,
                  giaTri: m.doanh_thu_san,
                  phuDe: `${m.so_luot} lượt · ${m.gio_ban}h`,
                }))}
              />
              <div tabIndex={0} className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
                  <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 text-left">
                        Môn
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Số lượt
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Giờ bán
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Doanh thu
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {baoCao.theo_mon.map((m) => {
                      const pct = Math.min(
                        100,
                        Math.round((m.doanh_thu_san / tongDoanhThuMon) * 100),
                      );
                      return (
                        <tr key={m.loai_mon} className="hover:bg-[var(--bg-canvas)]/70">
                          <td className="px-4 py-2.5">
                            <div className="font-semibold text-[var(--ink-primary)]">
                              {NHAN_MON[m.loai_mon as keyof typeof NHAN_MON] ?? m.loai_mon}
                            </div>
                            <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                              <div
                                className="h-full bg-[var(--emerald-accent)]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)]">
                            {m.so_luot}
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)]">
                            {m.gio_ban}h
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                            {dinhDangTienVnd(m.doanh_thu_san)}
                          </td>
                        </tr>
                      );
                    })}
                    {baoCao.theo_mon.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                        >
                          Không có lượt hoàn thành trong kỳ.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                  {baoCao.theo_mon.length > 0 ? (
                    <tfoot className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold">
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--ink-secondary)]">Tổng cộng</td>
                        <td className="px-4 py-2.5 text-right font-ledger">{tongLuotMon}</td>
                        <td className="px-4 py-2.5 text-right font-ledger">{tongGioMon}h</td>
                        <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                          {dinhDangTienVnd(tongDoanhThuSan)}
                        </td>
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>
            </Panel>

            <Panel className="overflow-hidden">
              <PanelHeader title="Dòng tiền theo phương thức thanh toán" />
              <div tabIndex={0} className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
                  <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Phương thức</th>
                      <th className="px-4 py-2.5 text-right">Thu</th>
                      <th className="px-4 py-2.5 text-right">Hoàn</th>
                      <th className="px-4 py-2.5 text-right">Thực thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {baoCao.theo_phuong_thuc.map((p) => (
                      <tr key={p.phuong_thuc} className="hover:bg-[var(--bg-canvas)]/70">
                        <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                          {nhanPhuongThucThanhToan(p.phuong_thuc)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger text-xs font-semibold text-[var(--emerald-ink)]">
                          {dinhDangTienVnd(p.tong_thu)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--status-crimson)]">
                          {dinhDangTienVnd(p.tong_hoan)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                          {dinhDangTienVnd(p.thuc_thu_rong)}
                        </td>
                      </tr>
                    ))}
                    {baoCao.theo_phuong_thuc.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                        >
                          Không có giao dịch trong kỳ.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                  {baoCao.theo_phuong_thuc.length > 0 ? (
                    <tfoot className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold">
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--ink-secondary)]">Tổng cộng</td>
                        <td className="px-4 py-2.5 text-right font-ledger text-[var(--emerald-ink)]">
                          {dinhDangTienVnd(tongThuPt)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger text-[var(--status-crimson)]">
                          {dinhDangTienVnd(tongHoanPt)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                          {dinhDangTienVnd(tongRongPt)}
                        </td>
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>
            </Panel>
          </div>

          {/* Theo kỳ */}
          <div className="grid gap-6">
            <Panel className="overflow-hidden">
              <PanelHeader title={`Doanh thu theo kỳ (${baoCao.loai_ky})`} />
              <BieuDoDoanhThu
                tieuDe={`Biểu đồ doanh thu theo kỳ (${baoCao.loai_ky})`}
                tone="forest"
                height={200}
                duLieu={baoCao.theo_ky.map((k) => ({
                  nhan: k.ky,
                  giaTri: k.doanh_thu_san,
                  phuDe: `${k.so_luot} lượt · ${k.gio_ban}h`,
                }))}
              />
              <div tabIndex={0} className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
                  <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Kỳ</th>
                      <th className="px-4 py-2.5 text-right">Lượt</th>
                      <th className="px-4 py-2.5 text-right">Giờ bán</th>
                      <th className="px-4 py-2.5 text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {baoCao.theo_ky.map((k) => {
                      const pct = Math.min(
                        100,
                        Math.round((k.doanh_thu_san / maxDoanhThuKy) * 100),
                      );
                      return (
                        <tr key={k.ky} className="hover:bg-[var(--bg-canvas)]/70">
                          <td className="px-4 py-2.5">
                            <span className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                              {k.ky}
                            </span>
                            <div className="mt-1 h-1 w-24 overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                              <div
                                className="h-full bg-[var(--forest-primary)]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)]">
                            {k.so_luot}
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)]">
                            {k.gio_ban}h
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                            {dinhDangTienVnd(k.doanh_thu_san)}
                          </td>
                        </tr>
                      );
                    })}
                    {baoCao.theo_ky.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                        >
                          Chưa có dữ liệu kỳ báo cáo.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel className="overflow-hidden">
              <PanelHeader
                title="Doanh thu theo từng sân"
                description="Phân bổ lượt hoàn thành, số giờ bán và doanh thu theo từng mã sân trong kỳ."
              />
              <div tabIndex={0} className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
                  <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 text-left">
                        Mã &amp; Tên sân
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-left">
                        Bộ môn
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Số lượt
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Giờ bán
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Doanh thu
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {baoCao.theo_san.map((s) => {
                      const pct = Math.min(
                        100,
                        Math.round((s.doanh_thu_san / maxDoanhThuSan) * 100),
                      );
                      return (
                        <tr key={s.san_id} className="hover:bg-[var(--bg-canvas)]/70">
                          <td className="px-4 py-2.5">
                            <span className="font-ledger text-xs font-bold text-[var(--ink-primary)]">
                              {s.ma_san}
                            </span>{" "}
                            · <span className="text-[var(--ink-secondary)]">{s.ten_san}</span>
                            <div className="mt-1 h-1 w-24 overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                              <div
                                className="h-full bg-[var(--emerald-accent)]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                            {NHAN_MON[s.loai_mon as keyof typeof NHAN_MON] ?? s.loai_mon}
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)]">
                            {s.so_luot}
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)]">
                            {s.gio_ban}h
                          </td>
                          <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--ink-primary)]">
                            {dinhDangTienVnd(s.doanh_thu_san)}
                          </td>
                        </tr>
                      );
                    })}
                    {baoCao.theo_san.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                        >
                          Chưa có doanh thu theo từng sân trong kỳ đã chọn.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                  {baoCao.theo_san.length > 0 ? (
                    <tfoot className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold">
                      <tr>
                        <td colSpan={2} className="px-4 py-2.5 text-[var(--ink-secondary)]">
                          Tổng ({baoCao.theo_san.length} sân có phát sinh)
                        </td>
                        <td className="px-4 py-2.5 text-right font-ledger">{tongLuotSan}</td>
                        <td className="px-4 py-2.5 text-right font-ledger">{tongGioSan}h</td>
                        <td className="px-4 py-2.5 text-right font-ledger text-[var(--ink-primary)]">
                          {dinhDangTienVnd(tongDoanhThuSan)}
                        </td>
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>
            </Panel>
          </div>
        </>
      ) : null}

      {tab === "cong-no-ca" ? (
        <>
          <Panel className="overflow-hidden">
            <PanelHeader title="Thu chi theo nhân viên" />
            <div tabIndex={0} className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
                <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Nhân viên</th>
                    <th className="px-4 py-2.5 text-right">Tổng thu</th>
                    <th className="px-4 py-2.5 text-right">Tổng hoàn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {baoCao.theo_nhan_vien.map((nv) => (
                    <tr key={nv.ma_nhan_vien} className="hover:bg-[var(--bg-canvas)]/70">
                      <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                        {nv.ten_nhan_vien}{" "}
                        <span className="font-ledger text-xs text-[var(--ink-muted)]">
                          ({nv.ma_nhan_vien})
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--emerald-ink)]">
                        {dinhDangTienVnd(nv.tong_thu)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-ledger text-[var(--status-crimson)]">
                        {dinhDangTienVnd(nv.tong_hoan)}
                      </td>
                    </tr>
                  ))}
                  {baoCao.theo_nhan_vien.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                      >
                        Chưa có số liệu thu chi theo nhân viên.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Đối soát ca làm */}
          {baoCao.doi_soat_ca.length > 0 ? (
            <Panel className="overflow-hidden">
              <PanelHeader title="Đối soát ca làm trong kỳ" />
              <div tabIndex={0} className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-sm">
                  <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Mã ca &amp; Nhân viên</th>
                      <th className="px-4 py-2.5 text-left">Mở ca</th>
                      <th className="px-4 py-2.5 text-right">Chênh lệch TM</th>
                      <th className="px-4 py-2.5 text-left">Trạng thái xử lý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {baoCao.doi_soat_ca.map((ca) => (
                      <tr key={ca.id} className="hover:bg-[var(--bg-canvas)]/70">
                        <td className="px-4 py-2.5">
                          <span className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                            {ca.ma_ca}
                          </span>{" "}
                          · <span className="text-[var(--ink-secondary)]">{ca.nhan_vien_ten}</span>
                        </td>
                        <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-muted)]">
                          {dinhDangNgayGioVN(ca.thoi_diem_mo)}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right font-ledger font-semibold ${
                            ca.chenh_lech_tien_mat === 0
                              ? "text-[var(--emerald-ink)]"
                              : "text-[var(--status-crimson)]"
                          }`}
                        >
                          {dinhDangTienVnd(ca.chenh_lech_tien_mat)}
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          <StatusBadge tone={nhanXuLyCa(ca.trang_thai_xu_ly).tone}>
                            {nhanXuLyCa(ca.trang_thai_xu_ly).label}
                          </StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

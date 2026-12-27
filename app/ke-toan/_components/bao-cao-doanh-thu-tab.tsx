import { MetricStrip, Panel, PanelHeader, type MetricItem } from "@/components/ui/panel";
import { NHAN_MON, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanPhuongThucThanhToan } from "@/lib/ui/status-labels";
import { BieuDoDoanhThu } from "../bieu-do-doanh-thu";
import type { BaoCaoTongHopData } from "./types";

export function BaoCaoDoanhThuTab({ baoCao }: { readonly baoCao: BaoCaoTongHopData }) {
  const tq = baoCao.tong_quan;
  const tongDoanhThuMon = Math.max(
    1,
    baoCao.theo_mon.reduce((sum, m) => sum + m.doanh_thu_san, 0),
  );
  const maxDoanhThuKy = Math.max(1, ...baoCao.theo_ky.map((k) => k.doanh_thu_san));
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
    <>
      <MetricStrip items={summaryMetrics} tone="surface" columns={4} />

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
                  const pct = Math.min(100, Math.round((m.doanh_thu_san / tongDoanhThuMon) * 100));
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
                  const pct = Math.min(100, Math.round((k.doanh_thu_san / maxDoanhThuKy) * 100));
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
                  const pct = Math.min(100, Math.round((s.doanh_thu_san / maxDoanhThuSan) * 100));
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
  );
}

import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanTrangThaiLuotDat, nhanTrangThaiThanhToan } from "@/lib/ui/status-labels";
import type { ChiTietHoaDonRow, LuotDatHoaDonInfo, TongHopHoaDon } from "./types";

export function InvoiceReceipt({
  luotDat,
  chiTiet,
  hoaDon,
}: {
  readonly luotDat: LuotDatHoaDonInfo;
  readonly chiTiet: readonly ChiTietHoaDonRow[];
  readonly hoaDon: TongHopHoaDon;
}) {
  return (
    <section
      data-testid="phieu-thanh-toan-noi-bo"
      className="space-y-5 rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 print:border-0 print:p-0"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div className="min-w-0">
          <StatusBadge tone="amber">Thanh toán thử nghiệm</StatusBadge>
          <h1 className="mt-2 text-lg font-bold tracking-tight text-[var(--ink-primary)] sm:text-xl">
            Phiếu thanh toán nội bộ · <span className="font-ledger">{luotDat.ma_dat}</span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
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

        <div className="space-y-1.5 text-right">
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
              <th scope="col" className="px-2 py-2 text-right">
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
              <td className="px-2 py-2 text-right font-ledger">1</td>
              <td className="px-3 py-2 text-right font-ledger whitespace-nowrap">
                {dinhDangTienVnd(luotDat.tien_san)}
              </td>
              <td className="px-3 py-2 text-right font-ledger font-semibold text-[var(--ink-primary)] whitespace-nowrap">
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
                  <td className="px-2 py-2 text-right font-ledger">{ct.so_luong}</td>
                  <td className="px-3 py-2 text-right font-ledger whitespace-nowrap">
                    {dinhDangTienVnd(ct.don_gia)}
                  </td>
                  <td
                    className={`px-3 py-2 text-right font-ledger font-semibold whitespace-nowrap ${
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

      <div className="space-y-4 border-t border-[var(--border-hairline)] pt-4 text-sm">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-secondary)]">Tổng phải trả</dt>
            <dd className="font-ledger font-bold text-[var(--ink-primary)]">
              {dinhDangTienVnd(hoaDon.tongPhaiTra)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-secondary)]">Đã thu thành công</dt>
            <dd className="font-ledger font-medium text-[var(--emerald-ink)]">
              {dinhDangTienVnd(hoaDon.tongThuThanhCong)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-secondary)]">Đã hoàn thành công</dt>
            <dd className="font-ledger font-medium text-[var(--ink-secondary)]">
              {dinhDangTienVnd(hoaDon.tongHoanThanhCong)}
            </dd>
          </div>
          <div className="flex justify-between gap-2 border-t border-[var(--border-hairline)] pt-2 text-base">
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

        <div className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
          <p>
            Cọc dụng cụ theo dõi riêng (không tính vào doanh thu thuê):{" "}
            <strong className="font-ledger text-[var(--ink-primary)]">
              {dinhDangTienVnd(hoaDon.cocDungCu)}
            </strong>
          </p>
          <p className="border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
            Lưu ý pháp lý: Chứng từ này là <strong>phiếu thanh toán nội bộ</strong>, không phải hóa
            đơn điện tử hợp pháp.
          </p>
        </div>
      </div>
    </section>
  );
}

import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanTrangThaiLuotDat, nhanTrangThaiThanhToan } from "@/lib/ui/status-labels";
import type { CongNoKhachCoDinhData } from "./types";

export function CongNoKhachPanel({ congNo }: { readonly congNo: CongNoKhachCoDinhData | null }) {
  return (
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
  );
}

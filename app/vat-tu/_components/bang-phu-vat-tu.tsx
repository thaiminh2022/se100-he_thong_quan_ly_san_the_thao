import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ImageAttachmentGallery } from "@/components/ui/image-attachment-picker";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import {
  NHAN_LOAI_PHIEU,
  type PhieuBaoHongRow,
  type PhieuKhoLichSuRow,
  type PhieuThueDangMoRow,
} from "./types";

const NHAN_TINH_TRANG_BAO_HONG: Record<string, string> = {
  hu_hong: "Hư hỏng",
  mat: "Mất",
};

const NHAN_MUC_DO_BAO_HONG: Record<string, string> = {
  nhe: "Nhẹ",
  nang: "Nặng",
  mat: "Mất",
};

const NHAN_TRANG_THAI_BAO_HONG: Record<
  string,
  { readonly label: string; readonly tone: BadgeTone }
> = {
  cho_xac_nhan: { label: "Chờ xác nhận", tone: "amber" },
  da_xac_nhan: { label: "Đã xác nhận đền", tone: "cobalt" },
  da_dong: { label: "Đã đóng", tone: "emerald" },
};

interface BangPhuVatTuProps {
  readonly phieuBaoHong: readonly PhieuBaoHongRow[];
  readonly dangThue: readonly PhieuThueDangMoRow[];
  readonly lichSuPhieu: readonly PhieuKhoLichSuRow[];
  readonly isPending: boolean;
  readonly onNhanTra: (phieuThueId: string, maDat: string) => void;
  readonly onOpenHuHong: (target: PhieuThueDangMoRow) => void;
}

export function BangPhuVatTu({
  phieuBaoHong,
  dangThue,
  lichSuPhieu,
  isPending,
  onNhanTra,
  onOpenHuHong,
}: BangPhuVatTuProps) {
  return (
    <>
      {phieuBaoHong.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader title="Phiếu báo hỏng tài sản" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-xs">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5">
                    Mã phiếu
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Dụng cụ / Lượt đặt
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Mức độ
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Đề xuất
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Xác nhận đền
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Lý do
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {phieuBaoHong.map((bh) => {
                  const ttBh = NHAN_TRANG_THAI_BAO_HONG[bh.trang_thai] ?? {
                    label: bh.trang_thai,
                    tone: "neutral" as BadgeTone,
                  };
                  return (
                    <tr key={bh.id}>
                      <td className="px-4 py-2.5">
                        <p className="font-ledger font-semibold text-[var(--ink-primary)]">
                          {bh.ma_phieu}
                        </p>
                        <p className="font-ledger text-[11px] text-[var(--ink-muted)]">
                          {dinhDangNgayGioVN(bh.created_at)}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        {bh.ten_hang} × <span className="font-ledger">{bh.so_luong}</span> (
                        <span className="font-ledger">{bh.ma_dat}</span>)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                        {NHAN_TINH_TRANG_BAO_HONG[bh.tinh_trang] ?? bh.tinh_trang} (
                        {NHAN_MUC_DO_BAO_HONG[bh.muc_do_hu_hong] ?? bh.muc_do_hu_hong})
                      </td>
                      <td className="px-4 py-2.5 text-right font-ledger">
                        {dinhDangTienVnd(bh.muc_den_de_xuat)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-ledger font-semibold text-[var(--status-crimson)]">
                        {dinhDangTienVnd(bh.muc_den_xac_nhan)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <StatusBadge tone={ttBh.tone} dot>
                          {ttBh.label}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                        <p>{bh.ly_do}</p>
                        <ImageAttachmentGallery urls={bh.anh_dinh_kem} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {dangThue.length > 0 ? (
        <Panel className="overflow-hidden">
          <PanelHeader title="Dụng cụ đang cho thuê" />
          <div tabIndex={0} className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5">
                    Mã phiếu thuê
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Lượt đặt
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Dụng cụ
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    SL
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Cọc riêng
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Nhận trả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                {dangThue.map((pt) => (
                  <tr key={pt.id}>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-primary)]">
                      {pt.ma_phieu_thue}
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)]">
                      {pt.ma_dat}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                      {pt.ten_hang}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger">{pt.so_luong}</td>
                    <td className="px-4 py-2.5 text-right font-ledger">
                      {dinhDangTienVnd(pt.tien_coc_dung_cu)}
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onNhanTra(pt.id, pt.ma_dat)}
                        className={buttonClasses({ variant: "accent", size: "sm" })}
                      >
                        Nhận trả
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onOpenHuHong(pt)}
                        className={buttonClasses({ variant: "danger", size: "sm" })}
                      >
                        Hư hỏng / Mất
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      <Panel className="overflow-hidden">
        <PanelHeader title="Nhật ký phiếu biến động kho gần nhất" />
        <div tabIndex={0} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã phiếu
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Loại
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Chi tiết hàng hóa
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Người lập
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thời điểm
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {lichSuPhieu.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                    {p.ma_phieu}
                  </td>
                  <td className="px-4 py-2.5 text-xs font-medium text-[var(--ink-secondary)]">
                    {NHAN_LOAI_PHIEU[p.loai_phieu] ?? p.loai_phieu}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                    {p.chi_tiet.map((ct, idx) => (
                      <span key={idx} className="block">
                        {ct.ten_hang} × <span className="font-ledger">{ct.so_luong}</span> (
                        <span className="font-ledger">{dinhDangTienVnd(ct.don_gia)}</span>)
                      </span>
                    ))}
                    {p.ghi_chu ? (
                      <span className="text-[var(--ink-muted)]">{p.ghi_chu}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                    {p.nhan_vien_ten}
                  </td>
                  <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-muted)] whitespace-nowrap">
                    {dinhDangNgayGioVN(p.created_at)}
                  </td>
                </tr>
              ))}
              {lichSuPhieu.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[var(--ink-muted)]">
                    Chưa có phiếu biến động kho nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

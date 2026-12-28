"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldLabel, Select } from "@/components/ui/field";
import { ImageAttachmentGallery } from "@/components/ui/image-attachment-picker";
import { ListSearchBar, khopTuKhoa } from "@/components/ui/list-search-bar";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { NHAN_MUC_DO, NHAN_TRANG_THAI, type SuCoRow } from "./types";

interface TicketListTableProps {
  readonly danhSachTicket: readonly SuCoRow[];
  readonly laNhanVien: boolean;
  readonly laQuanLyQuay: boolean;
  readonly isPending: boolean;
  readonly onCapNhatTicket: (suCoId: string, trangThai: "dang_xu_ly" | "da_khac_phuc") => void;
  readonly onXacNhanTicket: (
    suCoId: string,
    mucDo: "thap" | "trung_binh" | "nghiem_trong",
    chanDatSan: boolean,
  ) => void;
}

export function TicketListTable({
  danhSachTicket,
  laNhanVien,
  laQuanLyQuay,
  isPending,
  onCapNhatTicket,
  onXacNhanTicket,
}: TicketListTableProps) {
  const [tuKhoa, setTuKhoa] = useState("");
  const [locTrangThai, setLocTrangThai] = useState("tat_ca");
  const [ticketDangPhanLoai, setTicketDangPhanLoai] = useState<SuCoRow | null>(null);
  const [ticketChoKhacPhuc, setTicketChoKhacPhuc] = useState<SuCoRow | null>(null);
  const [mucDoChon, setMucDoChon] = useState<"thap" | "trung_binh" | "nghiem_trong">("trung_binh");
  const [chanSanChon, setChanSanChon] = useState(true);

  const danhSachLoc = danhSachTicket.filter((sc) => {
    if (locTrangThai !== "tat_ca" && sc.trang_thai !== locTrangThai) return false;
    return khopTuKhoa(
      tuKhoa,
      sc.ma_ticket,
      sc.san?.ma_san,
      sc.san?.ten_san,
      sc.vi_tri_chi_tiet,
      sc.mo_ta,
      sc.nguoi_bao_ten,
    );
  });

  function moModalPhanLoai(sc: SuCoRow) {
    setTicketDangPhanLoai(sc);
    setMucDoChon(sc.muc_do ?? "trung_binh");
    setChanSanChon(true);
  }

  function xacNhanPhanLoai() {
    if (!ticketDangPhanLoai) return;
    onXacNhanTicket(ticketDangPhanLoai.id, mucDoChon, chanSanChon);
    setTicketDangPhanLoai(null);
  }

  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Danh sách ticket sự cố" />
      <ListSearchBar
        tuKhoa={tuKhoa}
        onChangeTuKhoa={setTuKhoa}
        placeholder="Tìm theo mã ticket, sân, vị trí, mô tả, người báo…"
        ariaLabel="Tìm ticket sự cố"
        boLoc={locTrangThai}
        onChangeBoLoc={setLocTrangThai}
        cacTuyChonLoc={[
          { value: "tat_ca", label: "Tất cả trạng thái" },
          { value: "moi", label: "Mới tiếp nhận" },
          { value: "dang_xu_ly", label: "Đang xử lý" },
          { value: "da_khac_phuc", label: "Đã khắc phục" },
        ]}
        soKetQua={danhSachLoc.length}
        tongSo={danhSachTicket.length}
      />
      <div tabIndex={0} className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Mã &amp; Sân
              </th>
              <th scope="col" className="px-4 py-2.5">
                Vị trí &amp; Mô tả
              </th>
              <th scope="col" className="px-4 py-2.5">
                Mức độ
              </th>
              <th scope="col" className="px-4 py-2.5">
                Trạng thái
              </th>
              <th scope="col" className="px-4 py-2.5">
                Người báo
              </th>
              {laNhanVien ? (
                <th scope="col" className="px-4 py-2.5 text-right">
                  Xử lý
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {danhSachLoc.map((sc) => {
              const md = NHAN_MUC_DO[sc.muc_do];
              const tt = NHAN_TRANG_THAI[sc.trang_thai];
              const choPhanLoai =
                sc.nguoi_bao_vai_tro === "khach_hang" &&
                sc.trang_thai === "moi" &&
                !sc.chan_dat_san;
              const choChanSan =
                sc.nguoi_bao_vai_tro === "khach_hang" &&
                !sc.chan_dat_san &&
                sc.trang_thai === "dang_xu_ly";
              return (
                <tr key={sc.id} className="transition-colors hover:bg-[var(--bg-subtle)]/40">
                  <td className="px-4 py-2.5">
                    <p className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                      {sc.ma_ticket}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {sc.san ? `${sc.san.ma_san} – ${sc.san.ten_san}` : sc.san_id}
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <p className="font-semibold text-[var(--ink-primary)]">{sc.vi_tri_chi_tiet}</p>
                    <p className="text-[var(--ink-secondary)]">{sc.mo_ta}</p>
                    <ImageAttachmentGallery urls={sc.anh_dinh_kem} />
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {choPhanLoai ? (
                      <StatusBadge tone="neutral" shape="tag">
                        Chờ phân loại
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone={md.tone} shape="tag">
                        {md.label}
                      </StatusBadge>
                    )}
                  </td>
                  <td className="space-y-1 px-4 py-2.5 text-xs">
                    <StatusBadge tone={tt.tone} dot>
                      {tt.label}
                    </StatusBadge>
                    {choPhanLoai ? (
                      <p className="text-[var(--status-amber)]">Chờ lễ tân phân loại mức độ</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                    <p>{sc.nguoi_bao_ten}</p>
                    <p className="font-ledger text-[var(--ink-muted)]">
                      {dinhDangNgayGioVN(sc.created_at)}
                    </p>
                  </td>
                  {laNhanVien ? (
                    <td className="space-x-1 whitespace-nowrap px-4 py-2.5 text-right">
                      {sc.trang_thai === "moi" && !choPhanLoai ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => onCapNhatTicket(sc.id, "dang_xu_ly")}
                          className={buttonClasses({ variant: "secondary", size: "sm" })}
                        >
                          Tiếp nhận
                        </button>
                      ) : null}
                      {laQuanLyQuay && choPhanLoai ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => moModalPhanLoai(sc)}
                          className={buttonClasses({ variant: "forest", size: "sm" })}
                        >
                          Phân loại &amp; xác nhận
                        </button>
                      ) : null}
                      {laQuanLyQuay && choChanSan ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => moModalPhanLoai(sc)}
                          className={buttonClasses({ variant: "danger", size: "sm" })}
                        >
                          Chặn sân
                        </button>
                      ) : null}
                      {laQuanLyQuay && sc.trang_thai !== "da_khac_phuc" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setTicketChoKhacPhuc(sc)}
                          className={buttonClasses({ variant: "accent", size: "sm" })}
                        >
                          Đã khắc phục
                        </button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              );
            })}
            {danhSachTicket.length === 0 ? (
              <tr>
                <td
                  colSpan={laNhanVien ? 6 : 5}
                  className="px-4 py-8 text-center text-[var(--ink-muted)]"
                >
                  Chưa có ticket sự cố nào.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {ticketDangPhanLoai ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isPending) {
              setTicketDangPhanLoai(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="phan-loai-su-co-title"
            style={{ boxShadow: "var(--shadow-overlay)" }}
            className="w-full max-w-md rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
          >
            <h2
              id="phan-loai-su-co-title"
              className="text-base font-bold text-[var(--ink-primary)]"
            >
              Phân loại &amp; xác nhận sự cố
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Ticket{" "}
              <strong className="font-ledger text-[var(--ink-primary)]">
                {ticketDangPhanLoai.ma_ticket}
              </strong>{" "}
              ·{" "}
              {ticketDangPhanLoai.san
                ? `${ticketDangPhanLoai.san.ma_san} – ${ticketDangPhanLoai.san.ten_san}`
                : ticketDangPhanLoai.san_id}
            </p>
            <p className="mt-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-primary)]">
                {ticketDangPhanLoai.vi_tri_chi_tiet}:
              </strong>{" "}
              {ticketDangPhanLoai.mo_ta}
            </p>
            <ImageAttachmentGallery urls={ticketDangPhanLoai.anh_dinh_kem} size="md" />

            <div className="mt-4 space-y-3">
              <div>
                <FieldLabel htmlFor="mucDoPhanLoai" className="sm:text-xs">
                  Đánh giá mức độ sự cố
                </FieldLabel>
                <Select
                  id="mucDoPhanLoai"
                  value={mucDoChon}
                  onChange={(e) =>
                    setMucDoChon(e.target.value as "thap" | "trung_binh" | "nghiem_trong")
                  }
                  className="mt-1"
                >
                  <option value="thap">Thấp (không ảnh hưởng ngay đến thi đấu)</option>
                  <option value="trung_binh">Trung bình (cần kiểm tra sớm)</option>
                  <option value="nghiem_trong">Nghiêm trọng (cần dừng sân ngay)</option>
                </Select>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={chanSanChon}
                  onChange={(e) => setChanSanChon(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[var(--border-control)] text-[var(--emerald-accent)]"
                />
                <span>
                  Chuyển sân sang <strong>Bảo trì</strong> và tạm chặn đặt lịch mới
                </span>
              </label>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setTicketDangPhanLoai(null)}
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={xacNhanPhanLoai}
                className={buttonClasses({
                  variant: chanSanChon ? "danger" : "forest",
                  size: "md",
                })}
              >
                {isPending
                  ? "Đang xử lý…"
                  : chanSanChon
                    ? "Xác nhận & chặn sân"
                    : "Xác nhận & chuyển xử lý"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(ticketChoKhacPhuc)}
        title="Xác nhận đã khắc phục sự cố"
        description={`Xác nhận ticket ${ticketChoKhacPhuc?.ma_ticket ?? ""} (${
          ticketChoKhacPhuc?.san
            ? `${ticketChoKhacPhuc.san.ma_san} – ${ticketChoKhacPhuc.san.ten_san}`
            : "sân"
        }) đã được khắc phục xong? Nếu sân không còn sự cố hay lịch bảo trì nào khác, sân sẽ tự mở lại cho phép đặt lịch.`}
        confirmLabel="Xác nhận đã khắc phục"
        cancelLabel="Quay lại"
        tone="primary"
        isPending={isPending}
        onConfirm={() => {
          if (ticketChoKhacPhuc) {
            onCapNhatTicket(ticketChoKhacPhuc.id, "da_khac_phuc");
          }
          setTicketChoKhacPhuc(null);
        }}
        onCancel={() => setTicketChoKhacPhuc(null)}
      />
    </Panel>
  );
}

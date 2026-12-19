"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN, type SanItem } from "@/lib/dat-san/types";
import {
  capNhatTicketSuCoAction,
  taoTicketSuCoAction,
  xacNhanTicketSuCoAction,
  xuLyLuotBiAnhHuongAction,
} from "@/lib/su-co/actions";

export interface SuCoRow {
  readonly id: string;
  readonly ma_ticket: string;
  readonly san_id: string;
  readonly vi_tri_chi_tiet: string;
  readonly muc_do: "thap" | "trung_binh" | "nghiem_trong";
  readonly chan_dat_san: boolean;
  readonly mo_ta: string;
  readonly trang_thai: "moi" | "dang_xu_ly" | "da_khac_phuc";
  readonly nguoi_bao_ten: string;
  readonly nguoi_bao_vai_tro: string;
  readonly chi_phi: number;
  readonly ket_qua_xu_ly: string | null;
  readonly created_at: string;
  readonly san?: { readonly ma_san: string; readonly ten_san: string } | null;
}

export interface LuotAnhHuongRow {
  readonly id: string;
  readonly ma_dat: string;
  readonly san_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly trang_thai: string;
  readonly san_ten: string;
  readonly khach_ten: string;
  readonly khach_email: string | null;
}

interface SuCoPanelProps {
  readonly laNhanVien: boolean;
  readonly laQuanLyQuay: boolean;
  readonly danhSachSan: readonly SanItem[];
  readonly danhSachTicket: readonly SuCoRow[];
  readonly luotAnhHuong: readonly LuotAnhHuongRow[];
}

const NHAN_MUC_DO: Record<SuCoRow["muc_do"], { readonly label: string; readonly tone: BadgeTone }> =
  {
    thap: { label: "Thấp", tone: "neutral" },
    trung_binh: { label: "Trung bình", tone: "amber" },
    nghiem_trong: { label: "Nghiêm trọng", tone: "crimson" },
  };

const NHAN_TRANG_THAI: Record<
  SuCoRow["trang_thai"],
  { readonly label: string; readonly tone: BadgeTone }
> = {
  moi: { label: "Mới báo", tone: "amber" },
  dang_xu_ly: { label: "Đang xử lý", tone: "cobalt" },
  da_khac_phuc: { label: "Đã khắc phục", tone: "emerald" },
};

export function SuCoPanel({
  laNhanVien,
  laQuanLyQuay,
  danhSachSan,
  danhSachTicket,
  luotAnhHuong,
}: SuCoPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const [sanId, setSanId] = useState(danhSachSan[0]?.id ?? "");
  const [viTriChiTiet, setViTriChiTiet] = useState("");
  const [mucDo, setMucDo] = useState<"thap" | "trung_binh" | "nghiem_trong">("trung_binh");
  const [moTa, setMoTa] = useState("");
  const [chanDatSan, setChanDatSan] = useState(true);

  const sanHoatDong = danhSachSan.filter((s) => s.trang_thai !== "bao_tri");
  const [sanDoiMap, setSanDoiMap] = useState<Record<string, string>>({});

  function handleTaoTicket(e: React.FormEvent) {
    e.preventDefault();
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await taoTicketSuCoAction({
        sanId,
        viTriChiTiet,
        mucDo,
        moTa,
        chanDatSan,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      const maTicket = String(kq.duLieu["ma_ticket"] ?? "");
      setThongBao(
        kq.duLieu["cho_xac_nhan"] === true
          ? `Đã gửi ticket ${maTicket}. Lễ tân sẽ kiểm tra và xác nhận trước khi sân chuyển sang Bảo trì.`
          : `Đã tạo ticket ${maTicket}. Số lượt tương lai bị ảnh hưởng: ${String(kq.duLieu["so_luot_anh_huong"] ?? 0)}.`,
      );
      setViTriChiTiet("");
      setMoTa("");
      router.refresh();
    });
  }

  function handleCapNhatTicket(suCoId: string, trangThai: "dang_xu_ly" | "da_khac_phuc") {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await capNhatTicketSuCoAction({
        suCoId,
        trangThai,
        ketQuaXuLy: trangThai === "da_khac_phuc" ? "Đã kiểm tra và khắc phục xong" : undefined,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật trạng thái ticket sự cố.");
      router.refresh();
    });
  }

  function handleXacNhanTicket(suCoId: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await xacNhanTicketSuCoAction(suCoId);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(
        `Đã xác nhận ticket, sân chuyển sang Bảo trì. Số lượt tương lai bị ảnh hưởng: ${String(kq.duLieu["so_luot_anh_huong"] ?? 0)}.`,
      );
      router.refresh();
    });
  }

  function handleXuLyAnhHuong(
    item: LuotAnhHuongRow,
    phuongAn: "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem",
  ) {
    setLoi(null);
    setThongBao(null);
    const sanMoiId = sanDoiMap[item.id] ?? sanHoatDong[0]?.id;

    if (phuongAn === "doi_san_gio" && !sanMoiId) {
      setLoi("Không có sân trống khác khả dụng để đổi.");
      return;
    }

    startTransition(async () => {
      const kq = await xuLyLuotBiAnhHuongAction({
        sanId: item.san_id,
        luotDatId: item.id,
        maDat: item.ma_dat,
        phuongAn,
        sanMoiId: phuongAn === "doi_san_gio" ? sanMoiId : undefined,
        batDauMoiIso: phuongAn === "doi_san_gio" ? item.bat_dau : undefined,
        ketThucMoiIso: phuongAn === "doi_san_gio" ? item.ket_thuc : undefined,
        khachEmail: item.khach_email,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã xử lý lượt ${item.ma_dat} (${phuongAn}).`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {loi ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
        >
          {loi}
        </div>
      ) : null}
      {thongBao ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)]">
          {thongBao}
        </div>
      ) : null}

      {/* Form báo sự cố (G2) */}
      <Panel className="overflow-hidden">
        <PanelHeader title="Báo cáo sự cố sân (G2)" />
        <form onSubmit={handleTaoTicket} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sanSuCo"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Sân gặp sự cố
            </label>
            <select
              id="sanSuCo"
              value={sanId}
              onChange={(e) => setSanId(e.target.value)}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {danhSachSan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} – {s.ten_san} ({s.trang_thai})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="mucDoSuCo"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Mức độ
            </label>
            <select
              id="mucDoSuCo"
              value={mucDo}
              onChange={(e) => setMucDo(e.target.value as "thap" | "trung_binh" | "nghiem_trong")}
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              <option value="thap">Thấp</option>
              <option value="trung_binh">Trung bình</option>
              <option value="nghiem_trong">Nghiêm trọng</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="viTriSuCo"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Vị trí chi tiết
            </label>
            <input
              id="viTriSuCo"
              type="text"
              value={viTriChiTiet}
              onChange={(e) => setViTriChiTiet(e.target.value)}
              required
              placeholder="Ví dụ: Lưới giữa sân / Đèn góc trái"
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <div className="flex items-end pb-2">
            {laNhanVien ? (
              <label className="inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={chanDatSan}
                  onChange={(e) => setChanDatSan(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border-control)] text-[var(--emerald-accent)]"
                />
                Chuyển sân sang Bảo trì &amp; chặn đặt mới
              </label>
            ) : (
              <p className="text-xs text-[var(--ink-secondary)]">
                Lễ tân sẽ kiểm tra và xác nhận trước khi sân chuyển sang Bảo trì.
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="moTaSuCo"
              className="block text-xs font-semibold text-[var(--ink-secondary)]"
            >
              Mô tả chi tiết sự cố
            </label>
            <textarea
              id="moTaSuCo"
              rows={2}
              value={moTa}
              onChange={(e) => setMoTa(e.target.value)}
              required
              placeholder="Mô tả tình trạng hư hỏng..."
              className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "danger", size: "md" })}
            >
              {isPending ? "Đang gửi..." : "Gửi ticket sự cố"}
            </button>
          </div>
        </form>
      </Panel>

      {/* Lượt đặt tương lai bị ảnh hưởng khi sân đang Bảo trì (G3, T10) */}
      {laQuanLyQuay && luotAnhHuong.length > 0 ? (
        <Panel className="overflow-hidden border-[var(--status-amber-line)]">
          <div className="border-b border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-6 py-3.5">
            <h2 className="text-base font-bold text-[var(--status-amber)]">
              Lượt đặt tương lai trên sân Bảo trì cần xử lý ({luotAnhHuong.length}) · G3, T10
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-2.5">
                    Mã đặt &amp; Sân
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Khách hàng
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Thời gian
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Đổi sang sân
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Phương án xử lý
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {luotAnhHuong.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-ledger text-xs font-bold text-[var(--ink-primary)]">
                        {item.ma_dat}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">{item.san_ten}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <p className="font-medium text-[var(--ink-primary)]">{item.khach_ten}</p>
                      <p className="text-[var(--ink-muted)]">
                        {item.khach_email ?? "Không có email"}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {dinhDangNgayGioVN(item.bat_dau)}
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={sanDoiMap[item.id] ?? sanHoatDong[0]?.id ?? ""}
                        onChange={(e) =>
                          setSanDoiMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-ledger text-[var(--ink-primary)]"
                      >
                        {sanHoatDong.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.ma_san}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleXuLyAnhHuong(item, "doi_san_gio")}
                        className={buttonClasses({ variant: "accent", size: "sm" })}
                      >
                        Đổi sân
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleXuLyAnhHuong(item, "huy_hoan_tien")}
                        className={buttonClasses({ variant: "danger", size: "sm" })}
                      >
                        Hủy &amp; Hoàn 100%
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleXuLyAnhHuong(item, "cong_vi_diem")}
                        className={buttonClasses({ variant: "forest", size: "sm" })}
                      >
                        Cộng điểm bù
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {/* Danh sách ticket sự cố */}
      <Panel className="overflow-hidden">
        <PanelHeader title="Danh sách ticket sự cố" />
        <div className="overflow-x-auto">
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
              {danhSachTicket.map((sc) => {
                const md = NHAN_MUC_DO[sc.muc_do];
                const tt = NHAN_TRANG_THAI[sc.trang_thai];
                const choXacNhan =
                  sc.nguoi_bao_vai_tro === "khach_hang" &&
                  !sc.chan_dat_san &&
                  sc.trang_thai !== "da_khac_phuc";
                return (
                  <tr key={sc.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                    <td className="px-4 py-2.5">
                      <p className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                        {sc.ma_ticket}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {sc.san ? `${sc.san.ma_san} – ${sc.san.ten_san}` : sc.san_id}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <p className="font-semibold text-[var(--ink-primary)]">
                        {sc.vi_tri_chi_tiet}
                      </p>
                      <p className="text-[var(--ink-secondary)]">{sc.mo_ta}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <StatusBadge tone={md.tone} shape="tag">
                        {md.label}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5 text-xs space-y-1">
                      <StatusBadge tone={tt.tone} dot>
                        {tt.label}
                      </StatusBadge>
                      {choXacNhan ? (
                        <p className="text-[var(--status-amber)]">Chờ xác nhận chặn sân</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                      <p>{sc.nguoi_bao_ten}</p>
                      <p className="font-ledger text-[var(--ink-muted)]">
                        {dinhDangNgayGioVN(sc.created_at)}
                      </p>
                    </td>
                    {laNhanVien ? (
                      <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                        {sc.trang_thai === "moi" ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleCapNhatTicket(sc.id, "dang_xu_ly")}
                            className={buttonClasses({ variant: "secondary", size: "sm" })}
                          >
                            Tiếp nhận
                          </button>
                        ) : null}
                        {laQuanLyQuay && choXacNhan ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleXacNhanTicket(sc.id)}
                            className={buttonClasses({ variant: "danger", size: "sm" })}
                          >
                            Xác nhận &amp; chặn sân
                          </button>
                        ) : null}
                        {laQuanLyQuay && sc.trang_thai !== "da_khac_phuc" ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleCapNhatTicket(sc.id, "da_khac_phuc")}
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
      </Panel>
    </div>
  );
}

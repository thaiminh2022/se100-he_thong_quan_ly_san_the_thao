"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PanelHeader } from "@/components/ui/panel";
import { doiLichDatSanAction, giaHanLuotDatAction, huyLuotDatAction } from "@/lib/dat-san/actions";
import {
  NHAN_MON,
  type SanItem,
  type TrangThaiLuotDat,
  dinhDangPhut,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";

interface BookingActionsPanelProps {
  readonly luotDatId: string;
  readonly maDat: string;
  readonly sanHienTaiId: string;
  readonly batDauIso: string;
  readonly ketThucIso: string;
  readonly trangThai: TrangThaiLuotDat;
  readonly gioHuyMienPhi: number;
  readonly tienCocYeuCau: number;
  readonly danhSachSan: readonly SanItem[];
}

type TabThaoTac = "doi_lich" | "gia_han" | "huy";

function layNgayVN(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function layPhutTrongNgayVN(iso: string): number {
  const d = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

function taoIsoVN(ngayYYYYMMDD: string, phut: number): string {
  const hh = String(Math.floor(phut / 60)).padStart(2, "0");
  const mm = String(phut % 60).padStart(2, "0");
  return `${ngayYYYYMMDD}T${hh}:${mm}:00+07:00`;
}

export function BookingActionsPanel({
  luotDatId,
  maDat,
  sanHienTaiId,
  batDauIso,
  ketThucIso,
  trangThai,
  gioHuyMienPhi,
  tienCocYeuCau,
  danhSachSan,
}: BookingActionsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const choDoiLich = trangThai === "cho_coc" || trangThai === "da_xac_nhan";
  const choGiaHan = trangThai === "da_xac_nhan" || trangThai === "dang_su_dung";
  const choHuy = trangThai === "cho_coc" || trangThai === "da_xac_nhan";

  const defaultTab: TabThaoTac = choDoiLich ? "doi_lich" : choGiaHan ? "gia_han" : "huy";
  const [tab, setTab] = useState<TabThaoTac>(defaultTab);

  // State dời lịch
  const [sanMoiId, setSanMoiId] = useState(sanHienTaiId);
  const [ngayMoi, setNgayMoi] = useState(() => layNgayVN(batDauIso));
  const [tuPhutMoi, setTuPhutMoi] = useState(() => layPhutTrongNgayVN(batDauIso));
  const [denPhutMoi, setDenPhutMoi] = useState(() => layPhutTrongNgayVN(ketThucIso));
  const [ghiChuDoi, setGhiChuDoi] = useState("");

  // State gia hạn
  const [themPhut, setThemPhut] = useState(30);
  const [ghiChuGiaHan, setGhiChuGiaHan] = useState("");

  // State hủy
  const [lyDoHuy, setLyDoHuy] = useState("");

  const [xacNhanAction, setXacNhanAction] = useState<"doi_lich" | "gia_han" | "huy" | null>(null);
  const [thongBaoLoi, setThongBaoLoi] = useState<string | null>(null);
  const [thongBaoThanhCong, setThongBaoThanhCong] = useState<string | null>(null);

  const mocGio = useMemo(() => {
    const arr: number[] = [];
    for (let p = 6 * 60; p <= 22 * 60; p += 30) {
      arr.push(p);
    }
    return arr;
  }, []);

  if (!choDoiLich && !choGiaHan && !choHuy) {
    return null;
  }

  function handleDoiLich(e: React.FormEvent) {
    e.preventDefault();
    setThongBaoLoi(null);
    setThongBaoThanhCong(null);

    if (tuPhutMoi >= denPhutMoi) {
      setThongBaoLoi("Giờ kết thúc mới phải lớn hơn giờ bắt đầu mới.");
      return;
    }

    setXacNhanAction("doi_lich");
  }

  function thucHienDoiLich() {
    const batDauMoiIso = taoIsoVN(ngayMoi, tuPhutMoi);
    const ketThucMoiIso = taoIsoVN(ngayMoi, denPhutMoi);

    startTransition(async () => {
      const kq = await doiLichDatSanAction({
        luotDatId,
        maDat,
        sanMoiId,
        batDauMoiIso,
        ketThucMoiIso,
        ghiChu: ghiChuDoi,
      });

      setXacNhanAction(null);
      if (!kq.ok) {
        setThongBaoLoi(kq.thongBao);
        return;
      }
      setThongBaoThanhCong("Đã dời lịch / đổi sân thành công.");
      router.refresh();
    });
  }

  function handleGiaHan(e: React.FormEvent) {
    e.preventDefault();
    setThongBaoLoi(null);
    setThongBaoThanhCong(null);
    setXacNhanAction("gia_han");
  }

  function thucHienGiaHan() {
    const ketThucMoiIso = new Date(
      new Date(ketThucIso).getTime() + themPhut * 60_000,
    ).toISOString();

    startTransition(async () => {
      const kq = await giaHanLuotDatAction({
        luotDatId,
        maDat,
        ketThucMoiIso,
        ghiChu: ghiChuGiaHan,
      });

      setXacNhanAction(null);
      if (!kq.ok) {
        setThongBaoLoi(kq.thongBao);
        return;
      }

      const tienThem =
        typeof kq.duLieu["tien_san_them"] === "number" ? kq.duLieu["tien_san_them"] : 0;
      setThongBaoThanhCong(
        `Đã gia hạn thêm ${themPhut} phút (tiền sân tăng thêm: ${dinhDangTienVnd(tienThem)}).`,
      );
      router.refresh();
    });
  }

  function handleHuy(e: React.FormEvent) {
    e.preventDefault();
    setThongBaoLoi(null);
    setThongBaoThanhCong(null);
    setXacNhanAction("huy");
  }

  function thucHienHuy() {
    startTransition(async () => {
      const kq = await huyLuotDatAction({
        luotDatId,
        maDat,
        lyDo: lyDoHuy,
      });

      setXacNhanAction(null);
      if (!kq.ok) {
        setThongBaoLoi(kq.thongBao);
        return;
      }

      const phiHuy = typeof kq.duLieu["phi_huy"] === "number" ? kq.duLieu["phi_huy"] : 0;
      const tienHoan = typeof kq.duLieu["tien_hoan"] === "number" ? kq.duLieu["tien_hoan"] : 0;
      const maYc =
        typeof kq.duLieu["ma_yeu_cau"] === "string" ? kq.duLieu["ma_yeu_cau"] : undefined;

      setThongBaoThanhCong(
        `Đã hủy lượt đặt. Phí hủy: ${dinhDangTienVnd(phiHuy)}. Tiền hoàn dự kiến: ${dinhDangTienVnd(tienHoan)}${maYc ? ` (Mã yêu cầu hoàn: ${maYc})` : ""}.`,
      );
      router.refresh();
    });
  }

  const sanMoiInfo = danhSachSan.find((s) => s.id === sanMoiId);

  return (
    <section
      data-testid="booking-actions-panel"
      className="overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      <PanelHeader
        title="Thao tác lượt đặt"
        action={
          <div className="flex flex-wrap gap-2 max-sm:[&>button]:min-h-11">
            {choDoiLich ? (
              <button
                type="button"
                onClick={() => {
                  setTab("doi_lich");
                  setThongBaoLoi(null);
                }}
                className={buttonClasses({
                  variant: tab === "doi_lich" ? "forest" : "secondary",
                  size: "sm",
                })}
              >
                Dời lịch / Đổi sân
              </button>
            ) : null}
            {choGiaHan ? (
              <button
                type="button"
                onClick={() => {
                  setTab("gia_han");
                  setThongBaoLoi(null);
                }}
                className={buttonClasses({
                  variant: tab === "gia_han" ? "forest" : "secondary",
                  size: "sm",
                })}
              >
                Gia hạn giờ chơi
              </button>
            ) : null}
            {choHuy ? (
              <button
                type="button"
                onClick={() => {
                  setTab("huy");
                  setThongBaoLoi(null);
                }}
                className={buttonClasses({
                  variant: tab === "huy" ? "danger" : "secondary",
                  size: "sm",
                  className:
                    tab !== "huy"
                      ? "border-[var(--status-crimson-line)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]"
                      : "",
                })}
              >
                Hủy lượt đặt
              </button>
            ) : null}
          </div>
        }
      />

      <div className="space-y-4 p-6">
        {thongBaoLoi ? (
          <div
            role="alert"
            className="rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
          >
            {thongBaoLoi}
          </div>
        ) : null}

        {thongBaoThanhCong ? (
          <div className="rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)]">
            {thongBaoThanhCong}
          </div>
        ) : null}

        {tab === "doi_lich" && choDoiLich ? (
          <form onSubmit={handleDoiLich} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sanMoiId"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Chọn sân mới
              </label>
              <select
                id="sanMoiId"
                value={sanMoiId}
                onChange={(e) => setSanMoiId(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {danhSachSan.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.ma_san} – {s.ten_san} ({NHAN_MON[s.loai_mon]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ngayMoi"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Ngày chơi mới
              </label>
              <input
                id="ngayMoi"
                type="date"
                value={ngayMoi}
                onChange={(e) => setNgayMoi(e.target.value)}
                required
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 font-ledger text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="tuPhutMoi"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Giờ bắt đầu mới
              </label>
              <select
                id="tuPhutMoi"
                value={tuPhutMoi}
                onChange={(e) => setTuPhutMoi(Number(e.target.value))}
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 font-ledger text-sm text-[var(--ink-primary)]"
              >
                {mocGio.slice(0, -1).map((p) => (
                  <option key={p} value={p}>
                    {dinhDangPhut(p)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="denPhutMoi"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Giờ kết thúc mới
              </label>
              <select
                id="denPhutMoi"
                value={denPhutMoi}
                onChange={(e) => setDenPhutMoi(Number(e.target.value))}
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 font-ledger text-sm text-[var(--ink-primary)]"
              >
                {mocGio.slice(1).map((p) => (
                  <option key={p} value={p}>
                    {dinhDangPhut(p)}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ghiChuDoi"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Ghi chú dời lịch (tùy chọn)
              </label>
              <input
                id="ghiChuDoi"
                type="text"
                value={ghiChuDoi}
                onChange={(e) => setGhiChuDoi(e.target.value)}
                placeholder="Ví dụ: Khách xin chuyển sang sân mát hơn"
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "forest" })}
              >
                {isPending ? "Đang xử lý…" : "Xác nhận dời lịch"}
              </button>
            </div>
          </form>
        ) : null}

        {tab === "gia_han" && choGiaHan ? (
          <form onSubmit={handleGiaHan} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="themPhut"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Thời gian gia hạn thêm
                </label>
                <select
                  id="themPhut"
                  value={themPhut}
                  onChange={(e) => setThemPhut(Number(e.target.value))}
                  className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                >
                  <option value={30}>+30 phút</option>
                  <option value={60}>+60 phút</option>
                  <option value={90}>+90 phút</option>
                  <option value={120}>+120 phút</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="ghiChuGiaHan"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Ghi chú (tùy chọn)
                </label>
                <input
                  id="ghiChuGiaHan"
                  type="text"
                  value={ghiChuGiaHan}
                  onChange={(e) => setGhiChuGiaHan(e.target.value)}
                  placeholder="Khách chơi thêm"
                  className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "forest" })}
              >
                {isPending ? "Đang kiểm tra trống…" : "Xác nhận gia hạn"}
              </button>
            </div>
          </form>
        ) : null}

        {tab === "huy" && choHuy ? (
          <form onSubmit={handleHuy} className="space-y-4">
            <div className="space-y-1 rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-3.5 text-xs text-[var(--status-amber)]">
              <p className="font-semibold">Chính sách hủy áp dụng cho lượt này:</p>
              <p>
                • Hủy trước ≥ <strong>{gioHuyMienPhi} giờ</strong>: hoàn 100% số tiền đã thu.
              </p>
              <p>
                • Hủy muộn (&lt; {gioHuyMienPhi} giờ): phí hủy bằng tiền cọc yêu cầu (
                <strong className="font-ledger">{dinhDangTienVnd(tienCocYeuCau)}</strong>); phần thu
                vượt cọc (nếu có) sẽ tạo yêu cầu hoàn tiền.
              </p>
            </div>

            <div>
              <label
                htmlFor="lyDoHuy"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Lý do hủy
              </label>
              <input
                id="lyDoHuy"
                type="text"
                value={lyDoHuy}
                onChange={(e) => setLyDoHuy(e.target.value)}
                placeholder="Ví dụ: Thay đổi kế hoạch cá nhân"
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "danger" })}
              >
                {isPending ? "Đang hủy…" : "Xác nhận hủy lượt đặt"}
              </button>
            </div>
          </form>
        ) : null}
      </div>

      <ConfirmDialog
        open={xacNhanAction === "doi_lich"}
        title="Xác nhận dời lịch / đổi sân"
        description={`Bạn chắc chắn muốn chuyển lượt đặt ${maDat} sang ${sanMoiInfo ? `${sanMoiInfo.ma_san} (${sanMoiInfo.ten_san})` : "sân mới"}, ngày ${ngayMoi}, khung giờ ${dinhDangPhut(tuPhutMoi)}–${dinhDangPhut(denPhutMoi)}?`}
        confirmLabel="Xác nhận dời lịch"
        cancelLabel="Quay lại"
        tone="primary"
        isPending={isPending}
        onConfirm={thucHienDoiLich}
        onCancel={() => setXacNhanAction(null)}
      />

      <ConfirmDialog
        open={xacNhanAction === "gia_han"}
        title="Xác nhận gia hạn giờ chơi"
        description={`Bạn muốn gia hạn thêm ${themPhut} phút cho lượt đặt ${maDat}? Tiền sân sẽ được tính bổ sung theo bảng giá khung giờ hiện hành.`}
        confirmLabel="Xác nhận gia hạn"
        cancelLabel="Quay lại"
        tone="primary"
        isPending={isPending}
        onConfirm={thucHienGiaHan}
        onCancel={() => setXacNhanAction(null)}
      />

      <ConfirmDialog
        open={xacNhanAction === "huy"}
        title="Xác nhận hủy lượt đặt"
        description={`Bạn chắc chắn muốn hủy lượt đặt ${maDat}? Thao tác này không thể hoàn tác. Nếu hủy trong vòng dưới ${gioHuyMienPhi} giờ trước giờ chơi, phí hủy bằng tiền cọc yêu cầu (${dinhDangTienVnd(tienCocYeuCau)}).`}
        confirmLabel="Hủy lượt đặt"
        cancelLabel="Giữ lại lượt đặt"
        tone="danger"
        isPending={isPending}
        onConfirm={thucHienHuy}
        onCancel={() => setXacNhanAction(null)}
      />
    </section>
  );
}

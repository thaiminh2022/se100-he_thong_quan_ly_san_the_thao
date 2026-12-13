"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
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

    startTransition(async () => {
      const kq = await huyLuotDatAction({
        luotDatId,
        maDat,
        lyDo: lyDoHuy,
      });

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

  return (
    <section
      data-testid="booking-actions-panel"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-slate-900">Thao tác lượt đặt (C4)</h2>
        <div className="flex flex-wrap gap-2">
          {choDoiLich ? (
            <button
              type="button"
              onClick={() => {
                setTab("doi_lich");
                setThongBaoLoi(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "doi_lich"
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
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
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "gia_han"
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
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
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "huy"
                  ? "bg-rose-600 text-white"
                  : "border border-rose-300 bg-white text-rose-700 hover:bg-rose-50"
              }`}
            >
              Hủy lượt đặt
            </button>
          ) : null}
        </div>
      </div>

      {thongBaoLoi ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {thongBaoLoi}
        </div>
      ) : null}

      {thongBaoThanhCong ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {thongBaoThanhCong}
        </div>
      ) : null}

      {tab === "doi_lich" && choDoiLich ? (
        <form onSubmit={handleDoiLich} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sanMoiId" className="block text-xs font-semibold text-slate-700">
              Chọn sân mới
            </label>
            <select
              id="sanMoiId"
              value={sanMoiId}
              onChange={(e) => setSanMoiId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {danhSachSan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} – {s.ten_san} ({NHAN_MON[s.loai_mon]})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ngayMoi" className="block text-xs font-semibold text-slate-700">
              Ngày chơi mới
            </label>
            <input
              id="ngayMoi"
              type="date"
              value={ngayMoi}
              onChange={(e) => setNgayMoi(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="tuPhutMoi" className="block text-xs font-semibold text-slate-700">
              Giờ bắt đầu mới
            </label>
            <select
              id="tuPhutMoi"
              value={tuPhutMoi}
              onChange={(e) => setTuPhutMoi(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {mocGio.slice(0, -1).map((p) => (
                <option key={p} value={p}>
                  {dinhDangPhut(p)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="denPhutMoi" className="block text-xs font-semibold text-slate-700">
              Giờ kết thúc mới
            </label>
            <select
              id="denPhutMoi"
              value={denPhutMoi}
              onChange={(e) => setDenPhutMoi(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {mocGio.slice(1).map((p) => (
                <option key={p} value={p}>
                  {dinhDangPhut(p)}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ghiChuDoi" className="block text-xs font-semibold text-slate-700">
              Ghi chú dời lịch (tùy chọn)
            </label>
            <input
              id="ghiChuDoi"
              type="text"
              value={ghiChuDoi}
              onChange={(e) => setGhiChuDoi(e.target.value)}
              placeholder="Ví dụ: Khách xin chuyển sang sân mát hơn"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Đang xử lý..." : "Xác nhận dời lịch"}
            </button>
          </div>
        </form>
      ) : null}

      {tab === "gia_han" && choGiaHan ? (
        <form onSubmit={handleGiaHan} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="themPhut" className="block text-xs font-semibold text-slate-700">
                Thời gian gia hạn thêm
              </label>
              <select
                id="themPhut"
                value={themPhut}
                onChange={(e) => setThemPhut(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value={30}>+30 phút</option>
                <option value={60}>+60 phút (1 giờ)</option>
                <option value={90}>+90 phút (1.5 giờ)</option>
                <option value={120}>+120 phút (2 giờ)</option>
              </select>
            </div>
            <div>
              <label htmlFor="ghiChuGiaHan" className="block text-xs font-semibold text-slate-700">
                Ghi chú (tùy chọn)
              </label>
              <input
                id="ghiChuGiaHan"
                type="text"
                value={ghiChuGiaHan}
                onChange={(e) => setGhiChuGiaHan(e.target.value)}
                placeholder="Khách chơi thêm"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Đang kiểm tra trống..." : "Xác nhận gia hạn"}
            </button>
          </div>
        </form>
      ) : null}

      {tab === "huy" && choHuy ? (
        <form onSubmit={handleHuy} className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Chính sách hủy áp dụng cho lượt này:</p>
            <p>
              • Hủy trước ≥ <strong>{gioHuyMienPhi} giờ</strong>: hoàn 100% số tiền đã thu.
            </p>
            <p>
              • Hủy muộn (&lt; {gioHuyMienPhi} giờ): phí hủy bằng tiền cọc yêu cầu (
              <strong>{dinhDangTienVnd(tienCocYeuCau)}</strong>); phần thu vượt cọc (nếu có) sẽ tạo
              yêu cầu hoàn tiền.
            </p>
          </div>

          <div>
            <label htmlFor="lyDoHuy" className="block text-xs font-semibold text-slate-700">
              Lý do hủy
            </label>
            <input
              id="lyDoHuy"
              type="text"
              value={lyDoHuy}
              onChange={(e) => setLyDoHuy(e.target.value)}
              placeholder="Ví dụ: Thay đổi kế hoạch cá nhân"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Đang hủy..." : "Xác nhận hủy lượt đặt"}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}

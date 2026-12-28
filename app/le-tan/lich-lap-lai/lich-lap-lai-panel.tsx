"use client";

import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListSearchBar, khopTuKhoa } from "@/components/ui/list-search-bar";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { ToastNotice, type ToastMessage } from "@/components/ui/toast";
import { dinhDangNgayVN, dinhDangPhut, dinhDangTienVnd } from "@/lib/dat-san/types";
import {
  huyChuoiLichLapLaiAction,
  taoLichLapLaiAction,
  type KetQuaLichLapLai,
} from "@/lib/lich-lap-lai/actions";

export interface SanOptionLich {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
  readonly dem_ve_sinh_phut: number;
}

export interface KhachOptionLich {
  readonly id: string;
  readonly ma_khach: string;
  readonly ho_ten: string;
  readonly so_dien_thoai: string | null;
  readonly la_khach_co_dinh: boolean;
}

export interface ChuoiLichItem {
  readonly id: string;
  readonly ma_chuoi: string;
  readonly san_id: string;
  readonly khach_hang_id: string;
  readonly ngay_bat_dau: string;
  readonly tu_phut: number;
  readonly den_phut: number;
  readonly so_tuan: number;
  readonly trang_thai: string;
  readonly ghi_chu: string | null;
}

export function LichLapLaiPanel({
  cacSan,
  cacKhach,
  danhSachChuoi,
  ngayMacDinh,
}: {
  readonly cacSan: readonly SanOptionLich[];
  readonly cacKhach: readonly KhachOptionLich[];
  readonly danhSachChuoi: readonly ChuoiLichItem[];
  readonly ngayMacDinh: string;
}) {
  const [sanId, setSanId] = useState(cacSan[0]?.id ?? "");
  const [khachHangId, setKhachHangId] = useState(cacKhach[0]?.id ?? "");
  const [ngayBatDau, setNgayBatDau] = useState(ngayMacDinh);
  const [tuPhut, setTuPhut] = useState(1020); // 17:00
  const [denPhut, setDenPhut] = useState(1140); // 19:00
  const [soTuan, setSoTuan] = useState(8);
  const [boQuaTrung, setBoQuaTrung] = useState(false);
  const [ghiChu, setGhiChu] = useState("");
  const [ketQua, setKetQua] = useState<KetQuaLichLapLai | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [chuoiCanHuy, setChuoiCanHuy] = useState<ChuoiLichItem | null>(null);
  const [tuKhoa, setTuKhoa] = useState("");
  const [locTrangThai, setLocTrangThai] = useState("tat_ca");
  const [isPending, startTransition] = useTransition();

  const sanMap = new Map(cacSan.map((s) => [s.id, s]));
  const khachMap = new Map(cacKhach.map((k) => [k.id, k]));

  const danhSachChuoiLoc = danhSachChuoi.filter((chuoi) => {
    if (locTrangThai !== "tat_ca" && chuoi.trang_thai !== locTrangThai) return false;
    const san = sanMap.get(chuoi.san_id);
    const khach = khachMap.get(chuoi.khach_hang_id);
    return khopTuKhoa(
      tuKhoa,
      chuoi.ma_chuoi,
      chuoi.ghi_chu,
      san?.ma_san,
      san?.ten_san,
      khach?.ho_ten,
      khach?.ma_khach,
      khach?.so_dien_thoai,
    );
  });

  function handleTaoChuoi(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await taoLichLapLaiAction({
        sanId,
        khachHangId,
        ngayBatDau,
        tuPhut,
        denPhut,
        soTuan,
        boQuaTrung,
        ghiChu,
      });
      setKetQua(
        (res.tuanTrung && res.tuanTrung.length > 0) ||
          (res.cacTuanDaTao && res.cacTuanDaTao.length > 0)
          ? res
          : null,
      );
      setToast({ ok: res.ok, msg: res.thongBao });
    });
  }

  function handleHuyChuoi(id: string) {
    setChuoiCanHuy(null);
    startTransition(async () => {
      const res = await huyChuoiLichLapLaiAction(id, "Hủy từ màn hình quản lý lịch lặp lại");
      setKetQua(null);
      setToast({ ok: res.ok, msg: res.thongBao });
    });
  }

  const mocPhutOptions: number[] = [];
  for (let p = 360; p <= 1320; p += 30) {
    mocPhutOptions.push(p);
  }

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelHeader
          title="Tạo chuỗi lịch lặp lại hằng tuần"
          description="Dùng chung cơ chế kiểm tra xung đột, giờ mở cửa và đệm vệ sinh ở tầng CSDL. Nếu có tuần trùng, hệ thống liệt kê rõ từng tuần bị trùng."
        />
        <div className="p-5">
          {ketQua ? (
            <div
              className={`mb-4 rounded-[var(--radius-panel)] border p-4 text-sm ${
                ketQua.ok
                  ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                  : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{ketQua.thongBao}</p>
                <button
                  type="button"
                  onClick={() => setKetQua(null)}
                  className="shrink-0 text-xs font-semibold underline cursor-pointer"
                >
                  Đóng
                </button>
              </div>
              {ketQua.tuanTrung && ketQua.tuanTrung.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {ketQua.tuanTrung.map((t) => (
                    <li key={`${t.tuan}-${t.ngay}`}>
                      Tuần {t.tuan} (<span className="font-ledger">{dinhDangNgayVN(t.ngay)}</span>):{" "}
                      {t.ly_do}
                    </li>
                  ))}
                </ul>
              ) : null}
              {ketQua.cacTuanDaTao && ketQua.cacTuanDaTao.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {ketQua.cacTuanDaTao.map((t) => (
                    <li key={t.luot_dat_id}>
                      Tuần {t.tuan} (<span className="font-ledger">{dinhDangNgayVN(t.ngay)}</span>):{" "}
                      <span className="font-ledger">{t.ma_dat}</span> —{" "}
                      <span className="font-ledger">{dinhDangTienVnd(t.tien_san)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleTaoChuoi} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="ll-san"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Sân
              </label>
              <select
                id="ll-san"
                value={sanId}
                onChange={(e) => setSanId(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {cacSan.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.ma_san} - {s.ten_san}
                    {s.dem_ve_sinh_phut > 0 ? ` (Đệm ${s.dem_ve_sinh_phut}p)` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ll-khach"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Khách hàng cố định
              </label>
              <select
                id="ll-khach"
                value={khachHangId}
                onChange={(e) => setKhachHangId(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {cacKhach.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.ma_khach} - {k.ho_ten}
                    {k.so_dien_thoai ? ` (${k.so_dien_thoai})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ll-ngay"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Ngày bắt đầu
              </label>
              <input
                id="ll-ngay"
                type="date"
                value={ngayBatDau}
                onChange={(e) => setNgayBatDau(e.target.value)}
                required
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="ll-so-tuan"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Số tuần lặp lại (2–13)
              </label>
              <input
                id="ll-so-tuan"
                type="number"
                min={2}
                max={13}
                value={soTuan}
                onChange={(e) => setSoTuan(Number(e.target.value))}
                required
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="ll-tu-phut"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Giờ bắt đầu
              </label>
              <select
                id="ll-tu-phut"
                value={tuPhut}
                onChange={(e) => setTuPhut(Number(e.target.value))}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              >
                {mocPhutOptions.slice(0, -1).map((p) => (
                  <option key={p} value={p}>
                    {dinhDangPhut(p)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ll-den-phut"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Giờ kết thúc
              </label>
              <select
                id="ll-den-phut"
                value={denPhut}
                onChange={(e) => setDenPhut(Number(e.target.value))}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              >
                {mocPhutOptions.slice(1).map((p) => (
                  <option key={p} value={p}>
                    {dinhDangPhut(p)}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ll-ghi-chu"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Ghi chú (tùy chọn)
              </label>
              <input
                id="ll-ghi-chu"
                type="text"
                value={ghiChu}
                onChange={(e) => setGhiChu(e.target.value)}
                placeholder="Ví dụ: Nhóm cầu lông thứ 3 hằng tuần"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2">
              <input
                id="ll-bo-qua-trung"
                type="checkbox"
                checked={boQuaTrung}
                onChange={(e) => setBoQuaTrung(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-control)] text-[var(--emerald-accent)]"
              />
              <label htmlFor="ll-bo-qua-trung" className="text-sm text-[var(--ink-secondary)]">
                Bỏ qua các tuần bị trùng và vẫn tạo các tuần còn trống
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                {isPending ? "Đang xử lý…" : "Tạo chuỗi lịch lặp lại"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title={`Danh sách chuỗi lịch lặp lại (${danhSachChuoi.length})`} />
        <ListSearchBar
          tuKhoa={tuKhoa}
          onChangeTuKhoa={setTuKhoa}
          placeholder="Tìm theo mã chuỗi, khách hàng, sân, ghi chú…"
          ariaLabel="Tìm chuỗi lịch lặp lại"
          boLoc={locTrangThai}
          onChangeBoLoc={setLocTrangThai}
          cacTuyChonLoc={[
            { value: "tat_ca", label: "Tất cả trạng thái" },
            { value: "dang_hoat_dong", label: "Đang hoạt động" },
            { value: "da_huy", label: "Đã hủy" },
          ]}
          soKetQua={danhSachChuoiLoc.length}
          tongSo={danhSachChuoi.length}
        />
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã chuỗi
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Khách hàng
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Sân & Khung giờ
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Số tuần
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {danhSachChuoiLoc.map((chuoi) => {
                const san = sanMap.get(chuoi.san_id);
                const khach = khachMap.get(chuoi.khach_hang_id);
                return (
                  <tr key={chuoi.id} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                    <td className="px-4 py-2.5 font-ledger font-semibold text-[var(--ink-primary)]">
                      {chuoi.ma_chuoi}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                      {khach ? `${khach.ho_ten} (${khach.ma_khach})` : chuoi.khach_hang_id}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                      <p className="font-medium text-[var(--ink-primary)]">
                        {san ? `${san.ma_san} - ${san.ten_san}` : "-"}
                      </p>
                      <p className="font-ledger text-xs text-[var(--ink-muted)]">
                        Từ {dinhDangNgayVN(chuoi.ngay_bat_dau)} · {dinhDangPhut(chuoi.tu_phut)}–
                        {dinhDangPhut(chuoi.den_phut)}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-[var(--ink-secondary)]">
                      {chuoi.so_tuan} tuần
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        tone={chuoi.trang_thai === "dang_hoat_dong" ? "emerald" : "neutral"}
                        dot={chuoi.trang_thai === "dang_hoat_dong"}
                      >
                        {chuoi.trang_thai === "dang_hoat_dong" ? "Đang hoạt động" : "Đã hủy"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5">
                      {chuoi.trang_thai === "dang_hoat_dong" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setChuoiCanHuy(chuoi)}
                          className={buttonClasses({
                            variant: "secondary",
                            size: "sm",
                            className:
                              "border-[var(--status-crimson-line)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
                          })}
                        >
                          Hủy chuỗi tương lai
                        </button>
                      ) : (
                        <span className="text-xs text-[var(--ink-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {danhSachChuoi.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[var(--ink-muted)]">
                    Chưa có chuỗi lịch lặp lại nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      <ToastNotice thongBao={toast} onClose={() => setToast(null)} />

      <ConfirmDialog
        open={Boolean(chuoiCanHuy)}
        title="Hủy chuỗi lịch lặp lại?"
        description={
          chuoiCanHuy
            ? `Toàn bộ các lượt đặt tương lai chưa diễn ra của chuỗi ${chuoiCanHuy.ma_chuoi} sẽ bị hủy và không thể hoàn tác.`
            : ""
        }
        confirmLabel="Xác nhận hủy chuỗi"
        tone="danger"
        isPending={isPending}
        onCancel={() => setChuoiCanHuy(null)}
        onConfirm={() => {
          if (chuoiCanHuy) handleHuyChuoi(chuoiCanHuy.id);
        }}
      />
    </div>
  );
}

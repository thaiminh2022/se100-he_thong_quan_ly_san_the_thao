"use client";

import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import {
  capNhatTrangThaiBaoTriAction,
  taoLichBaoTriAction,
  type KetQuaBaoTri,
} from "@/lib/bao-tri/actions";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";

export interface SanBaoTriOption {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
}

export interface NhanVienBaoTriOption {
  readonly id: string;
  readonly ho_ten: string;
  readonly vai_tro: string;
}

export interface LichBaoTriItem {
  readonly id: string;
  readonly ma_bao_tri: string;
  readonly san_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly mo_ta: string;
  readonly nhan_vien_phu_trach_id: string | null;
  readonly dinh_ky_tuan: number;
  readonly chi_phi: number;
  readonly trang_thai: string;
}

const NHAN_TRANG_THAI: Record<string, { readonly label: string; readonly tone: BadgeTone }> = {
  len_lich: { label: "Đã lên lịch", tone: "amber" },
  dang_thuc_hien: { label: "Đang thực hiện", tone: "cobalt" },
  hoan_thanh: { label: "Hoàn thành", tone: "emerald" },
  da_huy: { label: "Đã hủy", tone: "crimson" },
};

export function BaoTriPanel({
  cacSan,
  cacNhanVien,
  danhSach,
  ngayMacDinh,
}: {
  readonly cacSan: readonly SanBaoTriOption[];
  readonly cacNhanVien: readonly NhanVienBaoTriOption[];
  readonly danhSach: readonly LichBaoTriItem[];
  readonly ngayMacDinh: string;
}) {
  const [sanId, setSanId] = useState(cacSan[0]?.id ?? "");
  const [ngay, setNgay] = useState(ngayMacDinh);
  const [gioBatDau, setGioBatDau] = useState("08:00");
  const [gioKetThuc, setGioKetThuc] = useState("10:00");
  const [moTa, setMoTa] = useState("");
  const [nhanVienId, setNhanVienId] = useState(cacNhanVien[0]?.id ?? "");
  const [soTuanLap, setSoTuanLap] = useState(1);
  const [chiPhi, setChiPhi] = useState(0);
  const [ketQua, setKetQua] = useState<KetQuaBaoTri | null>(null);
  const [isPending, startTransition] = useTransition();

  const sanMap = new Map(cacSan.map((s) => [s.id, s]));
  const nvMap = new Map(cacNhanVien.map((nv) => [nv.id, nv]));

  function handleTao(e: React.FormEvent) {
    e.preventDefault();
    const batDauIso = `${ngay}T${gioBatDau}:00+07:00`;
    const ketThucIso = `${ngay}T${gioKetThuc}:00+07:00`;

    startTransition(async () => {
      const res = await taoLichBaoTriAction({
        sanId,
        batDauIso,
        ketThucIso,
        moTa,
        nhanVienPhuTrachId: nhanVienId || undefined,
        soTuanLap,
        chiPhi,
      });
      setKetQua(res);
      if (res.ok) {
        setMoTa("");
      }
    });
  }

  function handleCapNhat(
    id: string,
    trangThai: "len_lich" | "dang_thuc_hien" | "hoan_thanh" | "da_huy",
  ) {
    startTransition(async () => {
      const res = await capNhatTrangThaiBaoTriAction(id, trangThai);
      setKetQua(res);
    });
  }

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelHeader
          title="Tạo lịch bảo trì sân"
          description="Lịch bảo trì ghi vào cùng cơ chế chiếm chỗ sân (chiem_cho_san), tự động chặn đặt mới và hiển thị trên lưới lịch trống."
        />
        <div className="p-5">
          {ketQua ? (
            <div
              role={ketQua.ok ? "status" : "alert"}
              className={`mb-4 rounded-[var(--radius-control)] border p-4 text-sm ${
                ketQua.ok
                  ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                  : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
              }`}
            >
              <p className="font-semibold">{ketQua.thongBao}</p>
              {ketQua.luotAnhHuong && ketQua.luotAnhHuong.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {ketQua.luotAnhHuong.map((item) => (
                    <li key={item.nguon_id}>
                      {item.ma_dat ? `Lượt đặt ${item.ma_dat}` : item.loai_nguon}:{" "}
                      <span className="font-ledger">
                        {dinhDangNgayGioVN(item.bat_dau)} – {dinhDangNgayGioVN(item.ket_thuc)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleTao} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="bt-san"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Sân
              </label>
              <select
                id="bt-san"
                value={sanId}
                onChange={(e) => setSanId(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {cacSan.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.ma_san} - {s.ten_san}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bt-ngay"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Ngày bảo trì
              </label>
              <input
                id="bt-ngay"
                type="date"
                value={ngay}
                onChange={(e) => setNgay(e.target.value)}
                required
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="bt-bd"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Giờ bắt đầu
              </label>
              <input
                id="bt-bd"
                type="time"
                value={gioBatDau}
                onChange={(e) => setGioBatDau(e.target.value)}
                required
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="bt-kt"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Giờ kết thúc
              </label>
              <input
                id="bt-kt"
                type="time"
                value={gioKetThuc}
                onChange={(e) => setGioKetThuc(e.target.value)}
                required
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="bt-mota"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Mô tả bảo trì
              </label>
              <input
                id="bt-mota"
                type="text"
                value={moTa}
                onChange={(e) => setMoTa(e.target.value)}
                required
                placeholder="Ví dụ: Thay lưới và kiểm tra đèn sân"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="bt-nv"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Nhân viên phụ trách
              </label>
              <select
                id="bt-nv"
                value={nhanVienId}
                onChange={(e) => setNhanVienId(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {cacNhanVien.map((nv) => (
                  <option key={nv.id} value={nv.id}>
                    {nv.ho_ten}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bt-lap"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Số tuần lặp (1 = không lặp)
              </label>
              <input
                id="bt-lap"
                type="number"
                min={1}
                max={12}
                value={soTuanLap}
                onChange={(e) => setSoTuanLap(Number(e.target.value))}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="bt-chiphi"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Chi phí dự kiến (VNĐ)
              </label>
              <input
                id="bt-chiphi"
                type="number"
                min={0}
                step={1000}
                value={chiPhi}
                onChange={(e) => setChiPhi(Number(e.target.value))}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-end justify-end">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                {isPending ? "Đang lưu..." : "Lên lịch bảo trì"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title={`Danh sách lịch bảo trì (${danhSach.length})`} />
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Sân & Thời gian
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Nội dung
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Phụ trách
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Chi phí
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
              {danhSach.map((item) => {
                const san = sanMap.get(item.san_id);
                const nv = item.nhan_vien_phu_trach_id
                  ? nvMap.get(item.nhan_vien_phu_trach_id)
                  : null;
                const tt = NHAN_TRANG_THAI[item.trang_thai] ?? {
                  label: item.trang_thai,
                  tone: "neutral" as BadgeTone,
                };
                return (
                  <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                    <td className="px-4 py-2.5 font-ledger font-semibold text-[var(--ink-primary)]">
                      {item.ma_bao_tri}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                      <p className="font-medium text-[var(--ink-primary)]">
                        {san ? `${san.ma_san} - ${san.ten_san}` : "-"}
                      </p>
                      <p className="font-ledger text-xs text-[var(--ink-muted)]">
                        {dinhDangNgayGioVN(item.bat_dau)} – {dinhDangNgayGioVN(item.ket_thuc)}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">{item.mo_ta}</td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">{nv?.ho_ten ?? "—"}</td>
                    <td className="px-4 py-2.5 font-ledger text-[var(--ink-primary)]">
                      {dinhDangTienVnd(item.chi_phi)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone={tt.tone} dot>
                        {tt.label}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5">
                      {item.trang_thai === "len_lich" || item.trang_thai === "dang_thuc_hien" ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleCapNhat(item.id, "hoan_thanh")}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Hoàn thành
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleCapNhat(item.id, "da_huy")}
                            className={buttonClasses({
                              variant: "secondary",
                              size: "sm",
                              className:
                                "border-[var(--status-crimson-line)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
                            })}
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--ink-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {danhSach.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-[var(--ink-muted)]">
                    Chưa có lịch bảo trì định kỳ nào.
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

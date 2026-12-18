"use client";

import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { NHAN_HANG_HOI_VIEN, type HangHoiVien } from "@/domain/hoi-vien";
import { dinhDangNgayVN, dinhDangTienVnd } from "@/lib/dat-san/types";
import { duyetVoucherAction, taoVoucherAction } from "@/lib/khuyen-mai/actions";

export interface VoucherItem {
  readonly id: string;
  readonly ma_voucher: string;
  readonly ten_chuong_trinh: string;
  readonly loai_giam: string;
  readonly gia_tri: number;
  readonly giam_toi_da: number | null;
  readonly don_toi_thieu: number;
  readonly hang_toi_thieu: string;
  readonly so_luot_toi_da: number | null;
  readonly da_dung: number;
  readonly hieu_luc_tu: string;
  readonly het_han_tu: string | null;
  readonly trang_thai: string;
}

const NHAN_TRANG_THAI: Record<string, { readonly label: string; readonly tone: BadgeTone }> = {
  cho_duyet: { label: "Chờ chủ duyệt", tone: "amber" },
  da_duyet: { label: "Đang hiệu lực", tone: "emerald" },
  tam_dung: { label: "Tạm dừng", tone: "neutral" },
  het_han: { label: "Hết hạn", tone: "crimson" },
};

export function KhuyenMaiPanel({
  danhSach,
  laChuTrungTam,
  ngayMacDinh,
}: {
  readonly danhSach: readonly VoucherItem[];
  readonly laChuTrungTam: boolean;
  readonly ngayMacDinh: string;
}) {
  const [maVoucher, setMaVoucher] = useState("");
  const [tenChuongTrinh, setTenChuongTrinh] = useState("");
  const [loaiGiam, setLoaiGiam] = useState<"phan_tram" | "so_tien">("phan_tram");
  const [giaTri, setGiaTri] = useState(10);
  const [giamToiDa, setGiamToiDa] = useState<string>("50000");
  const [donToiThieu, setDonToiThieu] = useState(100000);
  const [hangToiThieu, setHangToiThieu] = useState<HangHoiVien>("thuong");
  const [soLuotToiDa, setSoLuotToiDa] = useState<string>("100");
  const [hieuLucTu, setHieuLucTu] = useState(ngayMacDinh);
  const [hetHanTu, setHetHanTu] = useState("");
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleTao(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await taoVoucherAction({
        maVoucher,
        tenChuongTrinh,
        loaiGiam,
        giaTri,
        giamToiDa: giamToiDa ? Number(giamToiDa) : null,
        donToiThieu,
        hangToiThieu,
        soLuotToiDa: soLuotToiDa ? Number(soLuotToiDa) : null,
        hieuLucTu,
        hetHanTu: hetHanTu || null,
      });
      setThongBao({ ok: res.ok, msg: res.thongBao });
      if (res.ok) {
        setMaVoucher("");
        setTenChuongTrinh("");
      }
    });
  }

  function handleDuyet(id: string, trangThai: "da_duyet" | "tam_dung" | "het_han") {
    startTransition(async () => {
      const res = await duyetVoucherAction(id, trangThai);
      setThongBao({ ok: res.ok, msg: res.thongBao });
    });
  }

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelHeader title="Tạo voucher / khuyến mãi mới" />
        <div className="p-5">
          {thongBao ? (
            <div
              role={thongBao.ok ? "status" : "alert"}
              className={`mb-4 rounded-[var(--radius-control)] border px-4 py-2.5 text-sm ${
                thongBao.ok
                  ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                  : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
              }`}
            >
              {thongBao.msg}
            </div>
          ) : null}

          <form onSubmit={handleTao} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="vc-ma"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Mã voucher
              </label>
              <input
                id="vc-ma"
                type="text"
                required
                value={maVoucher}
                onChange={(e) => setMaVoucher(e.target.value)}
                placeholder="VIP20"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger uppercase text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="vc-ten"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Tên chương trình
              </label>
              <input
                id="vc-ten"
                type="text"
                required
                value={tenChuongTrinh}
                onChange={(e) => setTenChuongTrinh(e.target.value)}
                placeholder="Ưu đãi hội viên tháng 12"
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <div>
              <label
                htmlFor="vc-loai"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Loại giảm
              </label>
              <select
                id="vc-loai"
                value={loaiGiam}
                onChange={(e) => setLoaiGiam(e.target.value as "phan_tram" | "so_tien")}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option value="phan_tram">Phần trăm (%)</option>
                <option value="so_tien">Số tiền cố định (VNĐ)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="vc-giatri"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Giá trị ({loaiGiam === "phan_tram" ? "%" : "VNĐ"})
              </label>
              <input
                id="vc-giatri"
                type="number"
                min={1}
                max={loaiGiam === "phan_tram" ? 100 : 10000000}
                required
                value={giaTri}
                onChange={(e) => setGiaTri(Number(e.target.value))}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="vc-toida"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Giảm tối đa (VNĐ, tùy chọn)
              </label>
              <input
                id="vc-toida"
                type="number"
                min={0}
                value={giamToiDa}
                onChange={(e) => setGiamToiDa(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="vc-dontoithieu"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Đơn tối thiểu (VNĐ)
              </label>
              <input
                id="vc-dontoithieu"
                type="number"
                min={0}
                value={donToiThieu}
                onChange={(e) => setDonToiThieu(Number(e.target.value))}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="vc-hang"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Hạng tối thiểu
              </label>
              <select
                id="vc-hang"
                value={hangToiThieu}
                onChange={(e) => setHangToiThieu(e.target.value as HangHoiVien)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {(["thuong", "dong", "bac", "vang"] as const).map((h) => (
                  <option key={h} value={h}>
                    {NHAN_HANG_HOI_VIEN[h]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="vc-soluot"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Số lượt tối đa
              </label>
              <input
                id="vc-soluot"
                type="number"
                min={1}
                value={soLuotToiDa}
                onChange={(e) => setSoLuotToiDa(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="vc-tu"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Hiệu lực từ
              </label>
              <input
                id="vc-tu"
                type="date"
                required
                value={hieuLucTu}
                onChange={(e) => setHieuLucTu(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="vc-den"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Hết hạn từ (tùy chọn)
              </label>
              <input
                id="vc-den"
                type="date"
                value={hetHanTu}
                onChange={(e) => setHetHanTu(e.target.value)}
                className="mt-1 block w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div className="flex items-end justify-end">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
              >
                {isPending ? "Đang lưu..." : "Tạo voucher"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title={`Danh sách voucher (${danhSach.length})`} />
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã & Chương trình
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Mức giảm
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Điều kiện
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Hiệu lực
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Lượt dùng
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái
                </th>
                {laChuTrungTam ? (
                  <th scope="col" className="px-4 py-2.5">
                    Phê duyệt
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {danhSach.map((v) => {
                const tt = NHAN_TRANG_THAI[v.trang_thai] ?? {
                  label: v.trang_thai,
                  tone: "neutral" as BadgeTone,
                };
                return (
                  <tr key={v.id} className="hover:bg-[var(--bg-subtle)]/40 transition-colors">
                    <td className="px-4 py-2.5">
                      <p className="font-ledger font-bold text-[var(--ink-primary)]">
                        {v.ma_voucher}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">{v.ten_chuong_trinh}</p>
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-[var(--ink-primary)]">
                      {v.loai_giam === "phan_tram" ? `${v.gia_tri}%` : dinhDangTienVnd(v.gia_tri)}
                      {v.giam_toi_da ? (
                        <p className="font-sans text-xs text-[var(--ink-muted)]">
                          Tối đa{" "}
                          <span className="font-ledger">{dinhDangTienVnd(v.giam_toi_da)}</span>
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
                      Đơn ≥ <span className="font-ledger">{dinhDangTienVnd(v.don_toi_thieu)}</span>{" "}
                      · Hạng ≥{" "}
                      {NHAN_HANG_HOI_VIEN[v.hang_toi_thieu as HangHoiVien] ?? v.hang_toi_thieu}
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)]">
                      {dinhDangNgayVN(v.hieu_luc_tu)}
                      {v.het_han_tu ? ` → ${dinhDangNgayVN(v.het_han_tu)}` : " → Không giới hạn"}
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-primary)]">
                      {v.da_dung}
                      {v.so_luot_toi_da ? ` / ${v.so_luot_toi_da}` : ""}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone={tt.tone} dot={v.trang_thai === "da_duyet"}>
                        {tt.label}
                      </StatusBadge>
                    </td>
                    {laChuTrungTam ? (
                      <td className="px-4 py-2.5 space-x-1 whitespace-nowrap">
                        {v.trang_thai === "cho_duyet" || v.trang_thai === "tam_dung" ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDuyet(v.id, "da_duyet")}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Duyệt
                          </button>
                        ) : null}
                        {v.trang_thai === "da_duyet" ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDuyet(v.id, "tam_dung")}
                            className={buttonClasses({ variant: "secondary", size: "sm" })}
                          >
                            Tạm dừng
                          </button>
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
              {danhSach.length === 0 ? (
                <tr>
                  <td
                    colSpan={laChuTrungTam ? 7 : 6}
                    className="px-4 py-6 text-center text-[var(--ink-muted)]"
                  >
                    Chưa có voucher nào.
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

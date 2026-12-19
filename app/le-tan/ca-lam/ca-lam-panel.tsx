"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import { capNhatXuLyChenhLechAction, chotCaLamAction, moCaLamAction } from "@/lib/ca-lam/actions";
import { dinhDangNgayGioVN, dinhDangTienVnd } from "@/lib/dat-san/types";

export interface CaLamRow {
  readonly id: string;
  readonly ma_ca: string;
  readonly nhan_vien_id: string;
  readonly thoi_diem_mo: string;
  readonly thoi_diem_chot: string | null;
  readonly tien_mat_dau_ca: number;
  readonly trang_thai: "dang_mo" | "da_chot";
  readonly du_kien_tien_mat: number;
  readonly du_kien_pos: number;
  readonly du_kien_qr: number;
  readonly thuc_te_tien_mat: number | null;
  readonly thuc_te_pos: number | null;
  readonly thuc_te_qr: number | null;
  readonly chenh_lech_tien_mat: number;
  readonly chenh_lech_pos: number;
  readonly chenh_lech_qr: number;
  readonly ly_do_chenh_lech: string | null;
  readonly trang_thai_xu_ly: "khong_chenh_lech" | "cho_xu_ly" | "da_xu_ly";
  readonly nhan_vien?: { readonly ho_ten: string; readonly ma_nhan_vien: string } | null;
  readonly nguoi_phu_trach?: { readonly ho_ten: string; readonly ma_nhan_vien: string } | null;
}

export interface NhanVienOption {
  readonly id: string;
  readonly ma_nhan_vien: string;
  readonly ho_ten: string;
  readonly vai_tro: string;
}

interface CaLamPanelProps {
  readonly vaiTro: VaiTroNhanVien;
  readonly caDangMo: CaLamRow | null;
  readonly duKienCaMo: {
    readonly tienMat: number;
    readonly pos: number;
    readonly qr: number;
    readonly hoan: number;
  };
  readonly lichSuCa: readonly CaLamRow[];
  readonly danhSachNhanVien: readonly NhanVienOption[];
}

const NHAN_TRANG_THAI_XL: Record<
  CaLamRow["trang_thai_xu_ly"],
  { readonly label: string; readonly tone: BadgeTone }
> = {
  khong_chenh_lech: { label: "Khớp số liệu", tone: "emerald" },
  cho_xu_ly: { label: "Chờ xử lý chênh lệch", tone: "amber" },
  da_xu_ly: { label: "Đã xử lý", tone: "neutral" },
};

export function CaLamPanel({
  vaiTro,
  caDangMo,
  duKienCaMo,
  lichSuCa,
  danhSachNhanVien,
}: CaLamPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const [tienMatDauCa, setTienMatDauCa] = useState(500000);
  const [ghiChuMoCa, setGhiChuMoCa] = useState("");

  const tongTienMatDuKien = (caDangMo?.tien_mat_dau_ca ?? 0) + duKienCaMo.tienMat;
  const [thucTeTienMat, setThucTeTienMat] = useState(tongTienMatDuKien);
  const [thucTePos, setThucTePos] = useState(duKienCaMo.pos);
  const [thucTeQr, setThucTeQr] = useState(duKienCaMo.qr);
  const [lyDoChenhLech, setLyDoChenhLech] = useState("");
  const [nguoiPhuTrachId, setNguoiPhuTrachId] = useState(caDangMo?.nhan_vien_id ?? "");
  const [ghiChuChotCa, setGhiChuChotCa] = useState("");

  const lechTienMat = thucTeTienMat - tongTienMatDuKien;
  const lechPos = thucTePos - duKienCaMo.pos;
  const lechQr = thucTeQr - duKienCaMo.qr;
  const coChenhLech = lechTienMat !== 0 || lechPos !== 0 || lechQr !== 0;

  const coTheMoCa = vaiTro === "chu_trung_tam" || vaiTro === "le_tan";
  const coTheXuLyChenhLech = vaiTro === "chu_trung_tam" || vaiTro === "ke_toan";

  function handleMoCa(e: React.FormEvent) {
    e.preventDefault();
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await moCaLamAction({ tienMatDauCa, ghiChu: ghiChuMoCa });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã mở ca ${String(kq.duLieu["ma_ca"] ?? "")}.`);
      router.refresh();
    });
  }

  function handleChotCa(e: React.FormEvent) {
    e.preventDefault();
    if (!caDangMo) return;
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await chotCaLamAction({
        caLamId: caDangMo.id,
        thucTeTienMat,
        thucTePos,
        thucTeQr,
        lyDoChenhLech,
        nguoiPhuTrachId,
        ghiChu: ghiChuChotCa,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã chốt ca ${caDangMo.ma_ca} thành công.`);
      router.refresh();
    });
  }

  function handleDanhDauDaXuLy(caId: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await capNhatXuLyChenhLechAction({
        caLamId: caId,
        trangThaiXuLy: "da_xu_ly",
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật trạng thái xử lý chênh lệch.");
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

      {!caDangMo && coTheMoCa ? (
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Mở ca làm mới (G1)"
            description="Bạn cần mở ca trước khi thực hiện thu tiền mặt, POS hoặc QR tĩnh tại quầy."
          />
          <form onSubmit={handleMoCa} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tienMatDauCa"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Tiền mặt đầu ca (VNĐ)
              </label>
              <input
                id="tienMatDauCa"
                type="number"
                min={0}
                step={1000}
                value={tienMatDauCa}
                onChange={(e) => setTienMatDauCa(Number(e.target.value))}
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="ghiChuMoCa"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Ghi chú mở ca
              </label>
              <input
                id="ghiChuMoCa"
                type="text"
                value={ghiChuMoCa}
                onChange={(e) => setGhiChuMoCa(e.target.value)}
                placeholder="Ví dụ: Ca sáng"
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "accent", size: "md" })}
              >
                {isPending ? "Đang mở ca..." : "Mở ca làm"}
              </button>
            </div>
          </form>
        </Panel>
      ) : null}

      {caDangMo ? (
        <Panel className="overflow-hidden border-[var(--emerald-line)]">
          <PanelHeader
            tone="forest"
            title={`${caDangMo.ma_ca} · Mở lúc ${dinhDangNgayGioVN(caDangMo.thoi_diem_mo)}`}
            description="Ca đang mở"
            action={
              <StatusBadge tone="emerald" dot>
                Đang hoạt động
              </StatusBadge>
            }
          />
          <div className="space-y-5 p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="text-xs text-[var(--ink-muted)]">Tiền mặt đầu ca</p>
                <p className="mt-1 font-ledger font-bold text-[var(--ink-primary)]">
                  {dinhDangTienVnd(caDangMo.tien_mat_dau_ca)}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] p-3">
                <p className="text-xs text-[var(--emerald-ink)]">Dự kiến tiền mặt trong két</p>
                <p className="mt-1 font-ledger font-bold text-[var(--emerald-ink)]">
                  {dinhDangTienVnd(tongTienMatDuKien)}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="text-xs text-[var(--ink-muted)]">Dự kiến POS</p>
                <p className="mt-1 font-ledger font-bold text-[var(--ink-primary)]">
                  {dinhDangTienVnd(duKienCaMo.pos)}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="text-xs text-[var(--ink-muted)]">Dự kiến QR tĩnh</p>
                <p className="mt-1 font-ledger font-bold text-[var(--ink-primary)]">
                  {dinhDangTienVnd(duKienCaMo.qr)}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleChotCa}
              className="space-y-4 border-t border-[var(--border-hairline)] pt-4"
            >
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Chốt ca &amp; Đối soát (D5, T11)
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="thucTeTienMat"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Thực tế tiền mặt kiểm đếm (VNĐ)
                  </label>
                  <input
                    id="thucTeTienMat"
                    type="number"
                    min={0}
                    value={thucTeTienMat}
                    onChange={(e) => setThucTeTienMat(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
                  />
                  <p className="mt-1 font-ledger text-xs text-[var(--ink-muted)]">
                    Chênh lệch: {dinhDangTienVnd(lechTienMat)}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="thucTePos"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Thực tế POS (VNĐ)
                  </label>
                  <input
                    id="thucTePos"
                    type="number"
                    min={0}
                    value={thucTePos}
                    onChange={(e) => setThucTePos(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
                  />
                  <p className="mt-1 font-ledger text-xs text-[var(--ink-muted)]">
                    Chênh lệch: {dinhDangTienVnd(lechPos)}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="thucTeQr"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Thực tế QR tĩnh (VNĐ)
                  </label>
                  <input
                    id="thucTeQr"
                    type="number"
                    min={0}
                    value={thucTeQr}
                    onChange={(e) => setThucTeQr(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-ledger text-[var(--ink-primary)]"
                  />
                  <p className="mt-1 font-ledger text-xs text-[var(--ink-muted)]">
                    Chênh lệch: {dinhDangTienVnd(lechQr)}
                  </p>
                </div>
              </div>

              {coChenhLech ? (
                <div className="grid grid-cols-1 gap-4 rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="lyDoChenhLech"
                      className="block text-xs font-semibold text-[var(--status-amber)]"
                    >
                      Lý do chênh lệch (bắt buộc)
                    </label>
                    <input
                      id="lyDoChenhLech"
                      type="text"
                      value={lyDoChenhLech}
                      onChange={(e) => setLyDoChenhLech(e.target.value)}
                      required
                      placeholder="Ghi rõ nguyên nhân lệch tiền"
                      className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nguoiPhuTrachId"
                      className="block text-xs font-semibold text-[var(--status-amber)]"
                    >
                      Người phụ trách (bắt buộc)
                    </label>
                    <select
                      id="nguoiPhuTrachId"
                      value={nguoiPhuTrachId}
                      onChange={(e) => setNguoiPhuTrachId(e.target.value)}
                      required
                      className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                    >
                      <option value="">-- Chọn nhân viên --</option>
                      {danhSachNhanVien.map((nv) => (
                        <option key={nv.id} value={nv.id}>
                          {nv.ma_nhan_vien} – {nv.ho_ten}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="ghiChuChotCa"
                  className="block text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Ghi chú chốt ca
                </label>
                <input
                  id="ghiChuChotCa"
                  type="text"
                  value={ghiChuChotCa}
                  onChange={(e) => setGhiChuChotCa(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isPending}
                  className={buttonClasses({ variant: "forest", size: "md" })}
                >
                  {isPending ? "Đang chốt ca..." : "Xác nhận chốt ca"}
                </button>
              </div>
            </form>
          </div>
        </Panel>
      ) : null}

      <Panel className="overflow-hidden">
        <PanelHeader title="Lịch sử ca làm & Đối soát" />
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Mã ca &amp; Nhân viên
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Thời gian
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Dự kiến (TM/POS/QR)
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Thực tế
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Chênh lệch
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Trạng thái xử lý
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {lichSuCa.map((ca) => {
                const tongLech = ca.chenh_lech_tien_mat + ca.chenh_lech_pos + ca.chenh_lech_qr;
                const tongThucTe =
                  (ca.thuc_te_tien_mat ?? 0) + (ca.thuc_te_pos ?? 0) + (ca.thuc_te_qr ?? 0);
                // Dự kiến ròng (đã trừ tiền hoàn trong ca) = thực tế − chênh lệch do máy chủ tính.
                const tongDuKien = tongThucTe - tongLech;
                const xl = NHAN_TRANG_THAI_XL[ca.trang_thai_xu_ly];

                return (
                  <tr key={ca.id} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                    <td className="px-4 py-2.5">
                      <p className="font-ledger text-xs font-semibold text-[var(--ink-primary)]">
                        {ca.ma_ca}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {ca.nhan_vien?.ho_ten ?? ca.nhan_vien_id}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      <p>Mở: {dinhDangNgayGioVN(ca.thoi_diem_mo)}</p>
                      {ca.thoi_diem_chot ? (
                        <p>Chốt: {dinhDangNgayGioVN(ca.thoi_diem_chot)}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {ca.trang_thai === "da_chot" ? dinhDangTienVnd(tongDuKien) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger text-xs font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                      {ca.trang_thai === "da_chot" ? dinhDangTienVnd(tongThucTe) : "Đang mở"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-ledger text-xs whitespace-nowrap">
                      {ca.trang_thai === "da_chot" ? (
                        <span
                          className={
                            tongLech === 0
                              ? "text-[var(--emerald-ink)] font-medium"
                              : "text-[var(--status-crimson)] font-bold"
                          }
                        >
                          {dinhDangTienVnd(tongLech)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <StatusBadge tone={xl.tone} shape="tag">
                        {xl.label}
                      </StatusBadge>
                      {ca.ly_do_chenh_lech ? (
                        <p className="mt-1 text-[var(--ink-muted)]">Lý do: {ca.ly_do_chenh_lech}</p>
                      ) : null}
                      {ca.nguoi_phu_trach ? (
                        <p className="text-[var(--ink-muted)]">PT: {ca.nguoi_phu_trach.ho_ten}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      {coTheXuLyChenhLech && ca.trang_thai_xu_ly === "cho_xu_ly" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDanhDauDaXuLy(ca.id)}
                          className={buttonClasses({ variant: "secondary", size: "sm" })}
                        >
                          Đánh dấu đã xử lý
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {lichSuCa.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                    Chưa có ca làm nào được ghi nhận.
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

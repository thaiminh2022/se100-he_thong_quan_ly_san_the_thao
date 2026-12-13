"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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

const NHAN_TRANG_THAI_XL: Record<CaLamRow["trang_thai_xu_ly"], string> = {
  khong_chenh_lech: "Khớp số liệu",
  cho_xu_ly: "Chờ xử lý chênh lệch",
  da_xu_ly: "Đã xử lý",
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
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {loi}
        </div>
      ) : null}
      {thongBao ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {thongBao}
        </div>
      ) : null}

      {!caDangMo && coTheMoCa ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Mở ca làm mới (G1)</h2>
          <p className="text-sm text-slate-600">
            Bạn cần mở ca trước khi thực hiện thu tiền mặt, POS hoặc QR tĩnh tại quầy.
          </p>
          <form onSubmit={handleMoCa} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tienMatDauCa" className="block text-xs font-semibold text-slate-700">
                Tiền mặt đầu ca (VNĐ)
              </label>
              <input
                id="tienMatDauCa"
                type="number"
                min={0}
                step={1000}
                value={tienMatDauCa}
                onChange={(e) => setTienMatDauCa(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ghiChuMoCa" className="block text-xs font-semibold text-slate-700">
                Ghi chú mở ca
              </label>
              <input
                id="ghiChuMoCa"
                type="text"
                value={ghiChuMoCa}
                onChange={(e) => setGhiChuMoCa(e.target.value)}
                placeholder="Ví dụ: Ca sáng"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Đang mở ca..." : "Mở ca làm"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {caDangMo ? (
        <section className="rounded-xl border border-emerald-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <p className="text-xs font-semibold uppercase text-emerald-700">Ca đang mở</p>
              <h2 className="text-lg font-bold text-slate-900">
                {caDangMo.ma_ca} · Mở lúc {dinhDangNgayGioVN(caDangMo.thoi_diem_mo)}
              </h2>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              Đang hoạt động
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Tiền mặt đầu ca</p>
              <p className="mt-1 font-bold text-slate-900">
                {dinhDangTienVnd(caDangMo.tien_mat_dau_ca)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Dự kiến tiền mặt trong két</p>
              <p className="mt-1 font-bold text-emerald-700">
                {dinhDangTienVnd(tongTienMatDuKien)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Dự kiến POS</p>
              <p className="mt-1 font-bold text-slate-900">{dinhDangTienVnd(duKienCaMo.pos)}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Dự kiến QR tĩnh</p>
              <p className="mt-1 font-bold text-slate-900">{dinhDangTienVnd(duKienCaMo.qr)}</p>
            </div>
          </div>

          <form onSubmit={handleChotCa} className="space-y-4 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-bold text-slate-900">Chốt ca &amp; Đối soát (D5, T11)</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="thucTeTienMat"
                  className="block text-xs font-semibold text-slate-700"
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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Chênh lệch: {dinhDangTienVnd(lechTienMat)}
                </p>
              </div>
              <div>
                <label htmlFor="thucTePos" className="block text-xs font-semibold text-slate-700">
                  Thực tế POS (VNĐ)
                </label>
                <input
                  id="thucTePos"
                  type="number"
                  min={0}
                  value={thucTePos}
                  onChange={(e) => setThucTePos(Number(e.target.value))}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Chênh lệch: {dinhDangTienVnd(lechPos)}
                </p>
              </div>
              <div>
                <label htmlFor="thucTeQr" className="block text-xs font-semibold text-slate-700">
                  Thực tế QR tĩnh (VNĐ)
                </label>
                <input
                  id="thucTeQr"
                  type="number"
                  min={0}
                  value={thucTeQr}
                  onChange={(e) => setThucTeQr(Number(e.target.value))}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-slate-500">Chênh lệch: {dinhDangTienVnd(lechQr)}</p>
              </div>
            </div>

            {coChenhLech ? (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lyDoChenhLech"
                    className="block text-xs font-semibold text-amber-900"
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
                    className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="nguoiPhuTrachId"
                    className="block text-xs font-semibold text-amber-900"
                  >
                    Người phụ trách (bắt buộc)
                  </label>
                  <select
                    id="nguoiPhuTrachId"
                    value={nguoiPhuTrachId}
                    onChange={(e) => setNguoiPhuTrachId(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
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
              <label htmlFor="ghiChuChotCa" className="block text-xs font-semibold text-slate-700">
                Ghi chú chốt ca
              </label>
              <input
                id="ghiChuChotCa"
                type="text"
                value={ghiChuChotCa}
                onChange={(e) => setGhiChuChotCa(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Đang chốt ca..." : "Xác nhận chốt ca"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Lịch sử ca làm &amp; Đối soát</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã ca &amp; Nhân viên</th>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3 text-right">Dự kiến (TM/POS/QR)</th>
                <th className="px-4 py-3 text-right">Thực tế</th>
                <th className="px-4 py-3 text-right">Chênh lệch</th>
                <th className="px-4 py-3">Trạng thái xử lý</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {lichSuCa.map((ca) => {
                const tongLech = ca.chenh_lech_tien_mat + ca.chenh_lech_pos + ca.chenh_lech_qr;
                const tongThucTe =
                  (ca.thuc_te_tien_mat ?? 0) + (ca.thuc_te_pos ?? 0) + (ca.thuc_te_qr ?? 0);
                const tongDuKien =
                  ca.tien_mat_dau_ca + ca.du_kien_tien_mat + ca.du_kien_pos + ca.du_kien_qr;

                return (
                  <tr key={ca.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-slate-900">{ca.ma_ca}</p>
                      <p className="text-xs text-slate-600">
                        {ca.nhan_vien?.ho_ten ?? ca.nhan_vien_id}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      <p>Mở: {dinhDangNgayGioVN(ca.thoi_diem_mo)}</p>
                      {ca.thoi_diem_chot ? (
                        <p>Chốt: {dinhDangNgayGioVN(ca.thoi_diem_chot)}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-700 whitespace-nowrap">
                      {ca.trang_thai === "da_chot" ? dinhDangTienVnd(tongDuKien) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {ca.trang_thai === "da_chot" ? dinhDangTienVnd(tongThucTe) : "Đang mở"}
                    </td>
                    <td className="px-4 py-3 text-right text-xs whitespace-nowrap">
                      {ca.trang_thai === "da_chot" ? (
                        <span
                          className={
                            tongLech === 0
                              ? "text-emerald-700 font-medium"
                              : "text-rose-700 font-bold"
                          }
                        >
                          {dinhDangTienVnd(tongLech)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800">
                        {NHAN_TRANG_THAI_XL[ca.trang_thai_xu_ly]}
                      </p>
                      {ca.ly_do_chenh_lech ? (
                        <p className="text-slate-500">Lý do: {ca.ly_do_chenh_lech}</p>
                      ) : null}
                      {ca.nguoi_phu_trach ? (
                        <p className="text-slate-500">PT: {ca.nguoi_phu_trach.ho_ten}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {coTheXuLyChenhLech && ca.trang_thai_xu_ly === "cho_xu_ly" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDanhDauDaXuLy(ca.id)}
                          className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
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
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Chưa có ca làm nào được ghi nhận.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

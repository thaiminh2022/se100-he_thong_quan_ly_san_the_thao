"use client";

import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { ListSearchBar, khopTuKhoa } from "@/components/ui/list-search-bar";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { ToastNotice, type ToastMessage } from "@/components/ui/toast";
import {
  NHAN_DOI_TUONG_VOUCHER,
  NHAN_HANG_HOI_VIEN,
  TAT_CA_DOI_TUONG_VOUCHER,
  type DoiTuongVoucher,
  type HangHoiVien,
} from "@/domain/hoi-vien";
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
  readonly hang_ap_dung: readonly string[] | null;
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
  const [coGioiHanGiamToiDa, setCoGioiHanGiamToiDa] = useState(true);
  const [giamToiDa, setGiamToiDa] = useState(50000);
  const [donToiThieu, setDonToiThieu] = useState(100000);
  const [hangApDung, setHangApDung] = useState<DoiTuongVoucher[]>([...TAT_CA_DOI_TUONG_VOUCHER]);
  const [coGioiHanSoLuot, setCoGioiHanSoLuot] = useState(true);
  const [soLuotToiDa, setSoLuotToiDa] = useState(100);
  const [hieuLucTu, setHieuLucTu] = useState(ngayMacDinh);
  const [hetHanTu, setHetHanTu] = useState("");
  const [thongBao, setThongBao] = useState<ToastMessage | null>(null);
  const [xacNhanVoucher, setXacNhanVoucher] = useState<{
    voucher: VoucherItem;
    trangThai: "da_duyet" | "tam_dung";
  } | null>(null);
  const [tuKhoa, setTuKhoa] = useState("");
  const [locTrangThai, setLocTrangThai] = useState("tat_ca");
  const [isPending, startTransition] = useTransition();

  const danhSachLoc = danhSach.filter((v) => {
    if (locTrangThai !== "tat_ca" && v.trang_thai !== locTrangThai) return false;
    return khopTuKhoa(tuKhoa, v.ma_voucher, v.ten_chuong_trinh);
  });

  function toggleDoiTuong(dt: DoiTuongVoucher) {
    setHangApDung((prev) =>
      prev.includes(dt) ? prev.filter((item) => item !== dt) : [...prev, dt],
    );
  }

  function handleTao(e: React.FormEvent) {
    e.preventDefault();
    if (hangApDung.length === 0) {
      setThongBao({ ok: false, msg: "Vui lòng chọn ít nhất một đối tượng áp dụng voucher." });
      return;
    }
    startTransition(async () => {
      const res = await taoVoucherAction({
        maVoucher,
        tenChuongTrinh,
        loaiGiam,
        giaTri,
        giamToiDa: loaiGiam === "phan_tram" && coGioiHanGiamToiDa ? giamToiDa : null,
        donToiThieu,
        hangApDung,
        soLuotToiDa: coGioiHanSoLuot ? soLuotToiDa : null,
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
    setXacNhanVoucher(null);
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
          <form onSubmit={handleTao} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <FieldLabel htmlFor="vc-ma" className="sm:text-xs">
                Mã voucher
              </FieldLabel>
              <Input
                id="vc-ma"
                type="text"
                mono
                required
                value={maVoucher}
                onChange={(e) => setMaVoucher(e.target.value)}
                placeholder="VIP20"
                className="mt-1 uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="vc-ten" className="sm:text-xs">
                Tên chương trình
              </FieldLabel>
              <Input
                id="vc-ten"
                type="text"
                required
                value={tenChuongTrinh}
                onChange={(e) => setTenChuongTrinh(e.target.value)}
                placeholder="Ưu đãi hội viên tháng 12"
                className="mt-1"
              />
            </div>
            <div>
              <FieldLabel htmlFor="vc-loai" className="sm:text-xs">
                Loại giảm
              </FieldLabel>
              <Select
                id="vc-loai"
                value={loaiGiam}
                onChange={(e) => setLoaiGiam(e.target.value as "phan_tram" | "so_tien")}
                className="mt-1"
              >
                <option value="phan_tram">Phần trăm (%)</option>
                <option value="so_tien">Số tiền cố định (VNĐ)</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="vc-giatri" className="sm:text-xs">
                Giá trị ({loaiGiam === "phan_tram" ? "%" : "VNĐ"})
              </FieldLabel>
              <Input
                id="vc-giatri"
                type="number"
                mono
                min={1}
                max={loaiGiam === "phan_tram" ? 100 : 10000000}
                required
                value={giaTri}
                onChange={(e) => setGiaTri(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            {loaiGiam === "phan_tram" ? (
              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={coGioiHanGiamToiDa}
                    onChange={(e) => setCoGioiHanGiamToiDa(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border-control)] accent-[var(--forest-primary)]"
                  />
                  <span>Giới hạn mức giảm tối đa (VNĐ)</span>
                </label>
                {coGioiHanGiamToiDa ? (
                  <Input
                    id="vc-toida"
                    type="number"
                    mono
                    min={1000}
                    step={1000}
                    required
                    value={giamToiDa}
                    onChange={(e) => setGiamToiDa(Number(e.target.value))}
                    className="mt-1"
                  />
                ) : (
                  <p className="mt-2 text-xs text-[var(--ink-muted)]">Không giới hạn mức trần</p>
                )}
              </div>
            ) : null}
            <div>
              <FieldLabel htmlFor="vc-dontoithieu" className="sm:text-xs">
                Đơn tối thiểu (VNĐ)
              </FieldLabel>
              <Input
                id="vc-dontoithieu"
                type="number"
                mono
                min={0}
                value={donToiThieu}
                onChange={(e) => setDonToiThieu(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={coGioiHanSoLuot}
                  onChange={(e) => setCoGioiHanSoLuot(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border-control)] accent-[var(--forest-primary)]"
                />
                <span>Giới hạn số lượt dùng</span>
              </label>
              {coGioiHanSoLuot ? (
                <Input
                  id="vc-soluot"
                  type="number"
                  mono
                  min={1}
                  required
                  value={soLuotToiDa}
                  onChange={(e) => setSoLuotToiDa(Number(e.target.value))}
                  className="mt-1"
                />
              ) : (
                <p className="mt-2 text-xs text-[var(--ink-muted)]">Không giới hạn số lượt</p>
              )}
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Đối tượng / Hạng áp dụng
              </p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5">
                {TAT_CA_DOI_TUONG_VOUCHER.map((dt) => (
                  <label
                    key={dt}
                    className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={hangApDung.includes(dt)}
                      onChange={() => toggleDoiTuong(dt)}
                      className="h-4 w-4 rounded border-[var(--border-control)] accent-[var(--forest-primary)]"
                    />
                    <span>{NHAN_DOI_TUONG_VOUCHER[dt]}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="vc-tu" className="sm:text-xs">
                Hiệu lực từ
              </FieldLabel>
              <Input
                id="vc-tu"
                type="date"
                mono
                required
                value={hieuLucTu}
                onChange={(e) => setHieuLucTu(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <FieldLabel htmlFor="vc-den" className="sm:text-xs">
                Hết hạn từ (tùy chọn)
              </FieldLabel>
              <Input
                id="vc-den"
                type="date"
                mono
                value={hetHanTu}
                onChange={(e) => setHetHanTu(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex items-end justify-end">
              <button
                type="submit"
                disabled={isPending}
                className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
              >
                {isPending ? "Đang lưu…" : "Tạo voucher"}
              </button>
            </div>
          </form>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title={`Danh sách voucher (${danhSach.length})`} />
        <ListSearchBar
          tuKhoa={tuKhoa}
          onChangeTuKhoa={setTuKhoa}
          placeholder="Tìm theo mã voucher hoặc tên chương trình…"
          ariaLabel="Tìm voucher"
          boLoc={locTrangThai}
          onChangeBoLoc={setLocTrangThai}
          cacTuyChonLoc={[
            { value: "tat_ca", label: "Tất cả trạng thái" },
            { value: "cho_duyet", label: "Chờ chủ duyệt" },
            { value: "da_duyet", label: "Đang hiệu lực" },
            { value: "tam_dung", label: "Tạm dừng" },
            { value: "het_han", label: "Hết hạn" },
          ]}
          soKetQua={danhSachLoc.length}
          tongSo={danhSach.length}
        />
        <div tabIndex={0} className="overflow-x-auto">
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
              {danhSachLoc.map((v) => {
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
                      ·{" "}
                      {v.hang_ap_dung && v.hang_ap_dung.length > 0
                        ? v.hang_ap_dung
                            .map(
                              (h) =>
                                NHAN_DOI_TUONG_VOUCHER[h as DoiTuongVoucher] ??
                                NHAN_HANG_HOI_VIEN[h as HangHoiVien] ??
                                h,
                            )
                            .join(", ")
                        : `Hạng ≥ ${NHAN_HANG_HOI_VIEN[v.hang_toi_thieu as HangHoiVien] ?? v.hang_toi_thieu}`}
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
                            onClick={() => setXacNhanVoucher({ voucher: v, trangThai: "da_duyet" })}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Duyệt
                          </button>
                        ) : null}
                        {v.trang_thai === "da_duyet" ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setXacNhanVoucher({ voucher: v, trangThai: "tam_dung" })}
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

      <ToastNotice thongBao={thongBao} onClose={() => setThongBao(null)} />

      <ConfirmDialog
        open={Boolean(xacNhanVoucher)}
        title={
          xacNhanVoucher?.trangThai === "tam_dung" ? "Tạm dừng voucher?" : "Phê duyệt voucher?"
        }
        description={
          xacNhanVoucher
            ? xacNhanVoucher.trangThai === "tam_dung"
              ? `Tạm dừng áp dụng mã ${xacNhanVoucher.voucher.ma_voucher}? Khách hàng sẽ không thể sử dụng mã này cho đến khi kích hoạt lại.`
              : `Kích hoạt mã ${xacNhanVoucher.voucher.ma_voucher} (${xacNhanVoucher.voucher.ten_chuong_trinh}) để áp dụng cho hóa đơn?`
            : ""
        }
        confirmLabel={
          xacNhanVoucher?.trangThai === "tam_dung" ? "Xác nhận tạm dừng" : "Xác nhận duyệt"
        }
        tone={xacNhanVoucher?.trangThai === "tam_dung" ? "danger" : "primary"}
        isPending={isPending}
        onCancel={() => setXacNhanVoucher(null)}
        onConfirm={() => {
          if (xacNhanVoucher) handleDuyet(xacNhanVoucher.voucher.id, xacNhanVoucher.trangThai);
        }}
      />
    </div>
  );
}

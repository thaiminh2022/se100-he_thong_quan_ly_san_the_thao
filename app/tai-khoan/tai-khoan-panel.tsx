"use client";

import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldLabel, Input } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { NHAN_HANG_HOI_VIEN, type HangHoiVien } from "@/domain/hoi-vien";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { capNhatRiengTuAction, taoYeuCauXoaDuLieuAction } from "@/lib/tai-khoan/actions";

const NHAN_TRANG_THAI_YEU_CAU: Record<string, string> = {
  cho_xu_ly: "Chờ xử lý",
  dang_xu_ly: "Đang xử lý",
  da_hoan_thanh: "Đã hoàn thành",
  tu_choi: "Từ chối",
};

export interface HoSoKhachHangPanelProps {
  readonly khachHang: {
    readonly ma_khach: string;
    readonly ho_ten: string;
    readonly so_dien_thoai: string | null;
    readonly email: string | null;
    readonly diem_tich_luy: number;
    readonly diem_phat_no_show: number;
    readonly hang_hoi_vien: string;
    readonly dong_y_quang_ba: boolean;
    readonly dong_y_nhac_lich: boolean;
  };
  readonly soCaiDiem: readonly {
    readonly id: string;
    readonly loai: string;
    readonly so_diem: number;
    readonly mo_ta: string;
    readonly created_at: string;
  }[];
  readonly yeuCauDuLieu: readonly {
    readonly id: string;
    readonly loai_yeu_cau: string;
    readonly ly_do: string | null;
    readonly trang_thai: string;
    readonly ghi_chu_xu_ly: string | null;
    readonly created_at: string;
  }[];
}

export function TaiKhoanPanel({ khachHang, soCaiDiem, yeuCauDuLieu }: HoSoKhachHangPanelProps) {
  const [hoTen, setHoTen] = useState(khachHang.ho_ten);
  const [soDienThoai, setSoDienThoai] = useState(khachHang.so_dien_thoai ?? "");
  const [dongYQuangBa, setDongYQuangBa] = useState(khachHang.dong_y_quang_ba);
  const [dongYNhacLich, setDongYNhacLich] = useState(khachHang.dong_y_nhac_lich);
  const [lyDoXoa, setLyDoXoa] = useState("");
  const [moXacNhanXoa, setMoXacNhanXoa] = useState(false);
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleLuuThongTin(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await capNhatRiengTuAction({
        hoTen,
        soDienThoai,
        dongYQuangBa,
        dongYNhacLich,
      });
      setThongBao({ ok: res.ok, msg: res.thongBao });
    });
  }

  function handleGuiYeuCau(loaiYeuCau: "xoa_du_lieu" | "xuat_du_lieu") {
    startTransition(async () => {
      const res = await taoYeuCauXoaDuLieuAction({
        loaiYeuCau,
        lyDo: lyDoXoa,
      });
      setMoXacNhanXoa(false);
      setThongBao({ ok: res.ok, msg: res.thongBao });
      if (res.ok) setLyDoXoa("");
    });
  }

  return (
    <div className="space-y-6">
      {thongBao ? (
        <div
          role={thongBao.ok ? "status" : "alert"}
          className={`rounded-[var(--radius-panel)] border px-4 py-3 text-sm ${
            thongBao.ok
              ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
              : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
          }`}
        >
          {thongBao.msg}
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <Panel className="p-5">
          <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">Hạng hội viên</p>
          <p className="mt-1 text-2xl font-bold text-[var(--emerald-ink)]">
            {NHAN_HANG_HOI_VIEN[khachHang.hang_hoi_vien as HangHoiVien] ?? khachHang.hang_hoi_vien}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Mã khách: <span className="font-ledger">{khachHang.ma_khach}</span>
          </p>
        </Panel>
        <Panel className="p-5">
          <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">Điểm tích lũy</p>
          <p className="mt-1 font-ledger text-2xl font-bold text-[var(--ink-primary)]">
            {khachHang.diem_tich_luy} điểm
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Tích từ chi tiêu hợp lệ &amp; điểm bù
          </p>
        </Panel>
        <Panel className="p-5">
          <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
            Điểm phạt vắng mặt
          </p>
          <p className="mt-1 font-ledger text-2xl font-bold text-[var(--status-amber)]">
            {khachHang.diem_phat_no_show}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Quá 3 điểm bắt buộc cọc khi đặt online
          </p>
        </Panel>
      </section>

      <Panel className="overflow-hidden">
        <PanelHeader title="Thông tin cá nhân & Tùy chọn liên lạc" />
        <form onSubmit={handleLuuThongTin} className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="tk-hoten" className="sm:text-xs">
                Họ tên
              </FieldLabel>
              <Input
                id="tk-hoten"
                type="text"
                required
                value={hoTen}
                onChange={(e) => setHoTen(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <FieldLabel htmlFor="tk-sdt" className="sm:text-xs">
                Số điện thoại
              </FieldLabel>
              <Input
                id="tk-sdt"
                type="text"
                mono
                value={soDienThoai}
                onChange={(e) => setSoDienThoai(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="space-y-2 border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={dongYNhacLich}
                onChange={(e) => setDongYNhacLich(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border-control)] text-[var(--emerald-accent)]"
              />
              <span>
                <strong>Đồng ý nhận nhắc lịch chơi sân trước 60 phút:</strong> Email thông báo giao
                dịch &amp; nhắc giờ chơi. Độc lập hoàn toàn với tin quảng bá.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={dongYQuangBa}
                onChange={(e) => setDongYQuangBa(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border-control)] text-[var(--emerald-accent)]"
              />
              <span>
                <strong>Đồng ý nhận tin khuyến mãi / quảng bá:</strong> Khi bỏ chọn, hệ thống từ
                chối gửi tin khuyến mãi nhưng vẫn giữ nhắc lịch nếu bạn bật ở trên.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className={buttonClasses({ variant: "forest" })}
          >
            {isPending ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </form>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title="Quyền dữ liệu cá nhân & Yêu cầu xóa dữ liệu" />
        <div className="space-y-4 p-6">
          <p className="text-xs text-[var(--ink-secondary)]">
            Theo quy định lưu trữ kế toán, giao dịch thanh toán và nhật ký kiểm toán bất biến được
            giữ lại; thông tin định danh cá nhân sẽ được ẩn danh khi Chủ trung tâm hoàn tất yêu cầu
            xóa.
          </p>
          <div className="flex flex-wrap gap-3">
            <Input
              type="text"
              value={lyDoXoa}
              onChange={(e) => setLyDoXoa(e.target.value)}
              aria-label="Lý do yêu cầu xóa tài khoản"
              placeholder="Lý do yêu cầu (tùy chọn)"
              className="min-w-0 w-full sm:w-auto sm:flex-1"
            />
            <button
              type="button"
              disabled={isPending}
              onClick={() => setMoXacNhanXoa(true)}
              className={buttonClasses({
                variant: "secondary",
                className:
                  "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
              })}
            >
              Gửi yêu cầu xóa dữ liệu
            </button>
          </div>

          {yeuCauDuLieu.length > 0 ? (
            <ul className="divide-y divide-[var(--border-hairline)] rounded-[var(--radius-control)] border border-[var(--border-hairline)] text-xs">
              {yeuCauDuLieu.map((yc) => (
                <li key={yc.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <span className="text-[var(--ink-primary)]">
                    <strong>
                      {yc.loai_yeu_cau === "xoa_du_lieu" ? "Xóa dữ liệu" : "Xuất dữ liệu"}
                    </strong>
                    {yc.ly_do ? ` — ${yc.ly_do}` : ""} (
                    <span className="font-ledger">{dinhDangNgayGioVN(yc.created_at)}</span>)
                  </span>
                  <StatusBadge tone="neutral">
                    {NHAN_TRANG_THAI_YEU_CAU[yc.trang_thai] ?? yc.trang_thai}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title="Sổ cái điểm hội viên" />
        <div className="p-6">
          {soCaiDiem.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">Chưa có biến động điểm nào.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)] text-sm">
              {soCaiDiem.map((sc) => (
                <li key={sc.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-medium text-[var(--ink-primary)]">{sc.mo_ta}</p>
                    <p className="font-ledger text-xs text-[var(--ink-muted)]">
                      {dinhDangNgayGioVN(sc.created_at)}
                    </p>
                  </div>
                  <span
                    className={`font-ledger font-bold ${
                      sc.so_diem >= 0 ? "text-[var(--emerald-ink)]" : "text-[var(--status-crimson)]"
                    }`}
                  >
                    {sc.so_diem >= 0 ? `+${sc.so_diem}` : sc.so_diem}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>

      <ConfirmDialog
        open={moXacNhanXoa}
        title="Xác nhận gửi yêu cầu xóa dữ liệu cá nhân"
        description="Khi Chủ trung tâm phê duyệt, thông tin định danh cá nhân của bạn sẽ được ẩn danh vĩnh viễn (giao dịch thanh toán và nhật ký kiểm toán vẫn được lưu theo quy định kế toán). Bạn chắc chắn muốn gửi yêu cầu?"
        confirmLabel="Gửi yêu cầu xóa"
        cancelLabel="Hủy"
        tone="danger"
        isPending={isPending}
        onConfirm={() => handleGuiYeuCau("xoa_du_lieu")}
        onCancel={() => setMoXacNhanXoa(false)}
      />
    </div>
  );
}

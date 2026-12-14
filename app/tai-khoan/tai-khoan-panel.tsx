"use client";

import { useState, useTransition } from "react";
import { NHAN_HANG_HOI_VIEN, type HangHoiVien } from "@/domain/hoi-vien";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { capNhatRiengTuAction, taoYeuCauXoaDuLieuAction } from "@/lib/tai-khoan/actions";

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
      setThongBao({ ok: res.ok, msg: res.thongBao });
      if (res.ok) setLyDoXoa("");
    });
  }

  return (
    <div className="space-y-6">
      {thongBao ? (
        <div
          role={thongBao.ok ? "status" : "alert"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            thongBao.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {thongBao.msg}
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Hạng hội viên</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {NHAN_HANG_HOI_VIEN[khachHang.hang_hoi_vien as HangHoiVien] ?? khachHang.hang_hoi_vien}
          </p>
          <p className="mt-1 text-xs text-slate-500">Mã khách: {khachHang.ma_khach}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Điểm tích lũy</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{khachHang.diem_tich_luy} điểm</p>
          <p className="mt-1 text-xs text-slate-500">Tích từ chi tiêu hợp lệ & điểm bù</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Điểm phạt vắng mặt</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{khachHang.diem_phat_no_show}</p>
          <p className="mt-1 text-xs text-slate-500">Quá 3 điểm bắt buộc cọc khi đặt online</p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">
          Thông tin cá nhân & Tùy chọn liên lạc (F5, C8)
        </h2>
        <form onSubmit={handleLuuThongTin} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tk-hoten" className="block text-xs font-medium text-slate-700">
                Họ tên
              </label>
              <input
                id="tk-hoten"
                type="text"
                required
                value={hoTen}
                onChange={(e) => setHoTen(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tk-sdt" className="block text-xs font-medium text-slate-700">
                Số điện thoại
              </label>
              <input
                id="tk-sdt"
                type="text"
                value={soDienThoai}
                onChange={(e) => setSoDienThoai(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={dongYNhacLich}
                onChange={(e) => setDongYNhacLich(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              <span>
                <strong>Đồng ý nhận nhắc lịch chơi sân trước 60 phút (C8):</strong> Email thông báo
                giao dịch & nhắc giờ chơi. Độc lập hoàn toàn với tin quảng bá.
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={dongYQuangBa}
                onChange={(e) => setDongYQuangBa(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              <span>
                <strong>Đồng ý nhận tin khuyến mãi / quảng bá (F5):</strong> Khi bỏ chọn, hệ thống
                từ chối gửi tin khuyến mãi nhưng vẫn giữ nhắc lịch nếu bạn bật ở trên.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Quyền dữ liệu cá nhân & Yêu cầu xóa dữ liệu (F5)
        </h2>
        <p className="text-xs text-slate-600">
          Theo quy định lưu trữ kế toán, giao dịch thanh toán và nhật ký kiểm toán bất biến được giữ
          lại; thông tin định danh cá nhân sẽ được ẩn danh khi Chủ trung tâm hoàn tất yêu cầu xóa.
        </p>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={lyDoXoa}
            onChange={(e) => setLyDoXoa(e.target.value)}
            placeholder="Lý do yêu cầu (tùy chọn)"
            className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleGuiYeuCau("xoa_du_lieu")}
            className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            Gửi yêu cầu xóa dữ liệu
          </button>
        </div>

        {yeuCauDuLieu.length > 0 ? (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 text-xs">
            {yeuCauDuLieu.map((yc) => (
              <li key={yc.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <span>
                  <strong>
                    {yc.loai_yeu_cau === "xoa_du_lieu" ? "Xóa dữ liệu" : "Xuất dữ liệu"}
                  </strong>
                  {yc.ly_do ? ` — ${yc.ly_do}` : ""} ({dinhDangNgayGioVN(yc.created_at)})
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                  {yc.trang_thai}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Sổ cái điểm hội viên</h2>
        {soCaiDiem.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có biến động điểm nào.</p>
        ) : (
          <ul className="divide-y divide-slate-200 text-sm">
            {soCaiDiem.map((sc) => (
              <li key={sc.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-slate-900">{sc.mo_ta}</p>
                  <p className="text-xs text-slate-500">{dinhDangNgayGioVN(sc.created_at)}</p>
                </div>
                <span
                  className={`font-bold ${sc.so_diem >= 0 ? "text-emerald-700" : "text-rose-700"}`}
                >
                  {sc.so_diem >= 0 ? `+${sc.so_diem}` : sc.so_diem}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

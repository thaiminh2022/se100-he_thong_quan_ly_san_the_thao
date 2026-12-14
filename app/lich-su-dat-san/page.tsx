import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { yeuCauDangNhap } from "@/lib/auth/session";
import {
  NHAN_MON,
  NHAN_TRANG_THAI_LUOT_DAT,
  NHAN_TRANG_THAI_THANH_TOAN,
  type LoaiMon,
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  dinhDangNgayGioVN,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import { DanhGiaForm } from "./danh-gia-form";

export const metadata: Metadata = {
  title: "Lịch sử đặt sân | Quản lý Sân Thể thao",
  description: "Theo dõi các lượt đặt sân của bạn và trạng thái thanh toán tách biệt.",
};

interface LuotDatCuaKhach {
  readonly id: string;
  readonly ma_dat: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly tien_san: number;
  readonly tien_coc_yeu_cau: number;
  readonly tong_du_kien: number;
  readonly trang_thai: TrangThaiLuotDat;
  readonly trang_thai_thanh_toan: TrangThaiThanhToan;
  readonly san: {
    readonly ma_san: string;
    readonly ten_san: string;
    readonly loai_mon: LoaiMon;
  } | null;
}

const MAU_TRANG_THAI_DAT: Record<TrangThaiLuotDat, string> = {
  cho_coc: "border-amber-200 bg-amber-100 text-amber-900",
  da_xac_nhan: "border-emerald-200 bg-emerald-100 text-emerald-800",
  dang_su_dung: "border-sky-200 bg-sky-100 text-sky-800",
  hoan_thanh: "border-slate-200 bg-slate-100 text-slate-800",
  da_huy: "border-rose-200 bg-rose-100 text-rose-800",
  het_han: "border-slate-300 bg-slate-200 text-slate-700",
  vang_mat: "border-rose-300 bg-rose-100 text-rose-900",
};

const MAU_TRANG_THAI_TT: Record<TrangThaiThanhToan, string> = {
  chua_thu: "border-slate-200 bg-slate-100 text-slate-800",
  thu_mot_phan: "border-amber-200 bg-amber-100 text-amber-900",
  da_thu_du: "border-emerald-200 bg-emerald-100 text-emerald-800",
  cho_hoan: "border-orange-200 bg-orange-100 text-orange-900",
  da_hoan: "border-sky-200 bg-sky-100 text-sky-800",
};

async function LichSuDatSanNoiDung() {
  const nguoiDung = await yeuCauDangNhap();

  if (nguoiDung.loai !== "khach_hang" || !nguoiDung.khachHangId) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Lịch sử đặt sân khách hàng</h1>
        <p className="text-sm text-slate-600">
          Bạn đang đăng nhập bằng tài khoản nhân viên ({nguoiDung.hoTen}). Vui lòng sử dụng cổng
          quản lý để xem lịch vận hành.
        </p>
        <Link
          href="/quan-ly"
          className="inline-flex rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Vào cổng quản lý →
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const [khRes, ldRes, dgRes] = await Promise.all([
    supabase
      .from("khach_hang")
      .select("diem_tich_luy, diem_phat_no_show, hang_hoi_vien")
      .eq("id", nguoiDung.khachHangId)
      .maybeSingle(),
    supabase
      .from("luot_dat")
      .select(
        `
        id, ma_dat, bat_dau, ket_thuc, tien_san, tien_coc_yeu_cau, tong_du_kien,
        trang_thai, trang_thai_thanh_toan,
        san:san_id ( ma_san, ten_san, loai_mon )
      `,
      )
      .eq("khach_hang_id", nguoiDung.khachHangId)
      .order("bat_dau", { ascending: false })
      .limit(50),
    supabase
      .from("phan_hoi_danh_gia")
      .select("luot_dat_id, so_sao, noi_dung, trang_thai, phan_hoi_quan_ly")
      .eq("khach_hang_id", nguoiDung.khachHangId),
  ]);

  const danhGiaTheoLuot = new Map(
    (dgRes.data ?? []).map((dg) => [
      dg.luot_dat_id,
      {
        so_sao: dg.so_sao,
        noi_dung: dg.noi_dung,
        trang_thai: dg.trang_thai,
        phan_hoi_quan_ly: dg.phan_hoi_quan_ly,
      },
    ]),
  );

  const cacLuot: LuotDatCuaKhach[] = ((ldRes.data ?? []) as unknown as LuotDatCuaKhach[]).map(
    (item) => ({
      ...item,
      san: Array.isArray(item.san) ? ((item.san[0] as LuotDatCuaKhach["san"]) ?? null) : item.san,
    }),
  );

  const diemTichLuy = khRes.data?.diem_tich_luy ?? 0;
  const diemPhat = khRes.data?.diem_phat_no_show ?? 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Tài khoản khách hàng · F1
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Lịch sử đặt sân của tôi</h1>
            <p className="mt-1 text-sm text-slate-600">
              Xin chào <strong>{nguoiDung.hoTen}</strong>. Trạng thái lượt đặt và trạng thái thanh
              toán được theo dõi độc lập.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2">
              <span className="text-emerald-700">Điểm tích lũy: </span>
              <strong className="text-emerald-900">{diemTichLuy}</strong>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
              <span className="text-slate-600">Điểm phạt no-show: </span>
              <strong className={diemPhat > 3 ? "text-rose-700" : "text-slate-900"}>
                {diemPhat}
              </strong>
            </div>
          </div>
        </div>

        {diemPhat > 3 ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
            Lưu ý (F3): Tài khoản của bạn hiện có <strong>{diemPhat} điểm phạt vắng mặt</strong>{" "}
            (&gt; 3 điểm), hệ thống bắt buộc thanh toán đặt cọc khi đặt sân trực tuyến.
          </div>
        ) : null}
      </section>

      {ldRes.error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Không thể tải lịch sử đặt sân: {ldRes.error.message}
        </div>
      ) : cacLuot.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
          <p className="text-sm text-slate-600">Bạn chưa có lượt đặt sân nào.</p>
          <Link
            href="/lich-trong"
            className="inline-flex rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Xem lưới lịch trống &amp; Đặt sân ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {cacLuot.map((ld) => (
            <article
              key={ld.id}
              data-testid={`booking-card-${ld.ma_dat}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-emerald-700">
                      {ld.ma_dat}
                    </span>
                    <span className="text-xs text-slate-500">
                      {ld.san
                        ? `${ld.san.ma_san} – ${ld.san.ten_san} (${NHAN_MON[ld.san.loai_mon]})`
                        : "—"}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {dinhDangNgayGioVN(ld.bat_dau)} → {dinhDangNgayGioVN(ld.ket_thuc)}
                  </p>
                  <p className="text-xs text-slate-600">
                    Tổng dự kiến: <strong>{dinhDangTienVnd(ld.tong_du_kien)}</strong> · Cọc yêu cầu:{" "}
                    <strong>{dinhDangTienVnd(ld.tien_coc_yeu_cau)}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${MAU_TRANG_THAI_DAT[ld.trang_thai]}`}
                  >
                    {NHAN_TRANG_THAI_LUOT_DAT[ld.trang_thai]}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${MAU_TRANG_THAI_TT[ld.trang_thai_thanh_toan]}`}
                  >
                    {NHAN_TRANG_THAI_THANH_TOAN[ld.trang_thai_thanh_toan]}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <Link
                  href={`/dat-san/${encodeURIComponent(ld.ma_dat)}`}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Chi tiết / Dời / Hủy
                </Link>
                {ld.trang_thai === "cho_coc" ? (
                  <Link
                    href={`/thanh-toan/gia-lap?maDat=${encodeURIComponent(ld.ma_dat)}`}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Thanh toán cọc (Thử nghiệm) →
                  </Link>
                ) : null}
              </div>

              {ld.trang_thai === "hoan_thanh" ? (
                <DanhGiaForm luotDatId={ld.id} daDanhGia={danhGiaTheoLuot.get(ld.id) ?? null} />
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function LichSuDatSanPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Suspense fallback={<div className="h-16 border-b border-slate-200 bg-white" />}>
        <SiteHeader />
      </Suspense>

      <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="mx-auto max-w-5xl text-sm text-slate-500">
              Đang tải lịch sử đặt sân...
            </div>
          }
        >
          <LichSuDatSanNoiDung />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

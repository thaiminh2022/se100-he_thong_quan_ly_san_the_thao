import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { yeuCauDangNhap } from "@/lib/auth/session";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import {
  NHAN_MON,
  type LoaiMon,
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  dinhDangNgayGioVN,
  dinhDangTienVnd,
} from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import { nhanTrangThaiLuotDat, nhanTrangThaiThanhToan } from "@/lib/ui/status-labels";
import { DanhGiaForm } from "./danh-gia-form";

export const metadata: Metadata = {
  title: "Lịch sử đặt sân | Fastfield",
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

async function LichSuDatSanNoiDung() {
  const nguoiDung = await yeuCauDangNhap();

  if (nguoiDung.loai !== "khach_hang" || !nguoiDung.khachHangId) {
    return (
      <Panel className="mx-auto max-w-3xl space-y-4 p-6">
        <h1 className="text-xl font-bold text-[var(--ink-primary)]">Lịch sử đặt sân khách hàng</h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Bạn đang đăng nhập bằng tài khoản nhân viên ({nguoiDung.hoTen}). Vui lòng sử dụng cổng
          quản lý để xem lịch vận hành.
        </p>
        <Link href="/quan-ly" className={buttonClasses({ variant: "forest" })}>
          Vào cổng quản lý →
        </Link>
      </Panel>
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
      .select("luot_dat_id, so_sao, noi_dung, trang_thai, phan_hoi_quan_ly, anh_dinh_kem")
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
        anh_dinh_kem: dg.anh_dinh_kem ?? [],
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
      <Panel className="space-y-3 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--emerald-ink)]">
              Tài khoản khách hàng · F1
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
              Lịch sử đặt sân của tôi
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Xin chào <strong>{nguoiDung.hoTen}</strong>. Trạng thái lượt đặt và trạng thái thanh
              toán được theo dõi độc lập.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="border-l-2 border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-3.5 py-2">
              <span className="text-[var(--emerald-ink)]">Điểm tích lũy: </span>
              <strong className="font-ledger text-[var(--emerald-ink)]">{diemTichLuy}</strong>
            </div>
            <div className="border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2">
              <span className="text-[var(--ink-secondary)]">Điểm phạt no-show: </span>
              <strong
                className={`font-ledger ${
                  diemPhat > 3 ? "text-[var(--status-crimson)]" : "text-[var(--ink-primary)]"
                }`}
              >
                {diemPhat}
              </strong>
            </div>
          </div>
        </div>

        {diemPhat > 3 ? (
          <div className="border-l-2 border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-3.5 text-xs text-[var(--status-crimson)]">
            Lưu ý: Tài khoản của bạn hiện có{" "}
            <strong className="font-ledger">{diemPhat} điểm phạt vắng mặt</strong> (&gt; 3 điểm), hệ
            thống bắt buộc thanh toán đặt cọc khi đặt sân trực tuyến.
          </div>
        ) : null}
      </Panel>

      {ldRes.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4 text-sm text-[var(--status-crimson)]"
        >
          {chuanHoaLoiCSDL(ldRes.error, "Không thể tải lịch sử đặt sân.")}
        </div>
      ) : cacLuot.length === 0 ? (
        <Panel className="space-y-3 p-8 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">Bạn chưa có lượt đặt sân nào.</p>
          <Link href="/lich-trong" className={buttonClasses({ variant: "forest" })}>
            Xem lưới lịch trống &amp; Đặt sân ngay
          </Link>
        </Panel>
      ) : (
        <div className="space-y-4">
          {cacLuot.map((ld) => {
            const trangThaiDat = nhanTrangThaiLuotDat(ld.trang_thai);
            const trangThaiTT = nhanTrangThaiThanhToan(ld.trang_thai_thanh_toan);
            return (
              <article
                key={ld.id}
                data-testid={`booking-card-${ld.ma_dat}`}
                className="space-y-3 rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-ledger text-sm font-bold text-[var(--emerald-ink)]">
                        {ld.ma_dat}
                      </span>
                      <span className="text-xs text-[var(--ink-muted)]">
                        {ld.san
                          ? `${ld.san.ma_san} – ${ld.san.ten_san} (${NHAN_MON[ld.san.loai_mon]})`
                          : "—"}
                      </span>
                    </div>
                    <p className="font-ledger text-sm font-semibold text-[var(--ink-primary)]">
                      {dinhDangNgayGioVN(ld.bat_dau)} → {dinhDangNgayGioVN(ld.ket_thuc)}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Tổng dự kiến:{" "}
                      <strong className="font-ledger">{dinhDangTienVnd(ld.tong_du_kien)}</strong> ·
                      Cọc yêu cầu:{" "}
                      <strong className="font-ledger">
                        {dinhDangTienVnd(ld.tien_coc_yeu_cau)}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <StatusBadge tone={trangThaiDat.tone} dot>
                      {trangThaiDat.label}
                    </StatusBadge>
                    <StatusBadge tone={trangThaiTT.tone} dot>
                      {trangThaiTT.label}
                    </StatusBadge>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
                  <Link
                    href={`/dat-san/${encodeURIComponent(ld.ma_dat)}`}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    Chi tiết / Dời / Hủy
                  </Link>
                  {ld.trang_thai === "cho_coc" ? (
                    <Link
                      href={`/thanh-toan/gia-lap?maDat=${encodeURIComponent(ld.ma_dat)}`}
                      className={buttonClasses({ variant: "accent", size: "sm" })}
                    >
                      Thanh toán cọc (Thử nghiệm) →
                    </Link>
                  ) : null}
                </div>

                {ld.trang_thai === "hoan_thanh" ? (
                  <DanhGiaForm luotDatId={ld.id} daDanhGia={danhGiaTheoLuot.get(ld.id) ?? null} />
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function LichSuDatSanPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Suspense
        fallback={
          <div className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
        }
      >
        <SiteHeader />
      </Suspense>

      <main id="main-content" className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="mx-auto max-w-5xl text-sm text-[var(--ink-muted)]">
              Đang tải lịch sử đặt sân…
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

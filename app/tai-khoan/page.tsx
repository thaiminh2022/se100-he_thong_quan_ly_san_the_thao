import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { TaiKhoanPanel } from "./tai-khoan-panel";

export const metadata: Metadata = {
  title: "Tài khoản & Hội viên | Quản lý Sân Thể thao",
};

async function TaiKhoanNoiDung() {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    redirect("/dang-nhap?redirectTo=/tai-khoan");
  }
  if (nguoiDung.loai !== "khach_hang" || !nguoiDung.khachHangId) {
    redirect("/quan-ly");
  }

  const supabase = await createClient();
  const [{ data: kh }, { data: soCai }, { data: yeuCau }] = await Promise.all([
    supabase
      .from("khach_hang")
      .select(
        "ma_khach, ho_ten, so_dien_thoai, email, diem_tich_luy, diem_phat_no_show, hang_hoi_vien, dong_y_quang_ba, dong_y_nhac_lich",
      )
      .eq("id", nguoiDung.khachHangId)
      .single(),
    supabase
      .from("so_cai_diem")
      .select("id, loai, so_diem, mo_ta, created_at")
      .eq("khach_hang_id", nguoiDung.khachHangId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("yeu_cau_du_lieu_ca_nhan")
      .select("id, loai_yeu_cau, ly_do, trang_thai, ghi_chu_xu_ly, created_at")
      .eq("khach_hang_id", nguoiDung.khachHangId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (!kh) {
    return (
      <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 text-sm text-[var(--status-crimson)]">
        Không tìm thấy hồ sơ khách hàng.
      </div>
    );
  }

  return <TaiKhoanPanel khachHang={kh} soCaiDiem={soCai ?? []} yeuCauDuLieu={yeuCau ?? []} />;
}

export default function TaiKhoanPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Suspense
        fallback={
          <div className="h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
        }
      >
        <SiteHeader />
      </Suspense>

      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6"
      >
        <header>
          <p className="text-sm font-semibold text-[var(--emerald-ink)]">
            Hội viên &amp; Quyền riêng tư
          </p>
          <h1 className="text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
            Tài khoản của tôi
          </h1>
        </header>

        <Suspense
          fallback={
            <div className="rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
              Đang tải thông tin tài khoản...
            </div>
          }
        >
          <TaiKhoanNoiDung />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}

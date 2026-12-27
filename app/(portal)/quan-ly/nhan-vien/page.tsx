import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
import { type TrangThaiNhanVien, type VaiTroNhanVien, yeuCauVaiTro } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { NhanVienManager, type HoSoNhanVienItem } from "./nhan-vien-manager";

export const metadata: Metadata = {
  title: "Quản lý nhân viên | Quản lý Sân Thể thao",
};

async function NhanVienPageNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam"]);
  const supabase = await createClient();

  const { data: rows, error } = await supabase
    .from("nhan_vien")
    .select(
      "id, user_id, ma_nhan_vien, ho_ten, so_dien_thoai, cccd, ten_dang_nhap, vai_tro, trang_thai",
    )
    .order("ma_nhan_vien", { ascending: true });

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 text-sm text-[var(--status-crimson)]"
      >
        {chuanHoaLoiCSDL(error, "Không thể tải danh sách nhân viên.")}
      </div>
    );
  }

  const emailTheoUserId = new Map<string, string>();
  const admin = createAdminClient();
  const { data: authUsers } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });

  if (authUsers?.users) {
    for (const user of authUsers.users) {
      if (user.email) {
        emailTheoUserId.set(user.id, user.email);
      }
    }
  }

  const danhSach: HoSoNhanVienItem[] = (rows ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    email: emailTheoUserId.get(row.user_id) ?? "",
    maNhanVien: row.ma_nhan_vien,
    hoTen: row.ho_ten,
    soDienThoai: row.so_dien_thoai,
    cccd: row.cccd,
    tenDangNhap: row.ten_dang_nhap,
    vaiTro: row.vai_tro as VaiTroNhanVien,
    trangThai: row.trang_thai as TrangThaiNhanVien,
  }));

  return <NhanVienManager danhSach={danhSach} currentUserId={nguoiDung.id} />;
}

export default function NhanVienPage() {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
          Phân quyền · Chỉ Chủ trung tâm
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Nhân viên & phân quyền
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Quản lý tài khoản 5 vai trò vận hành, thay đổi quyền hạn và thu hồi quyền truy cập ngay
          lập tức.
        </p>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">
            Đang tải danh sách nhân viên…
          </Panel>
        }
      >
        <NhanVienPageNoiDung />
      </Suspense>
    </div>
  );
}

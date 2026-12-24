import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { VeSinhPanel } from "./ve-sinh-panel";

export const metadata: Metadata = {
  title: "Lịch vệ sinh sân | Quản lý Sân Thể thao",
};

const DINH_DANG_GIO_VN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});

const NHAN_MON: Record<string, string> = {
  cau_long: "Cầu lông",
  pickleball: "Pickleball",
  tennis: "Tennis",
};

const NHAN_TRANG_THAI_SAN: Record<string, string> = {
  trong: "Trống",
  dang_dung: "Đang dùng",
  bao_tri: "Bảo trì",
};

const NHAN_TRANG_THAI_SLOT: Record<string, string> = {
  cho_coc: "Đang giữ chỗ",
  da_xac_nhan: "Đã có lịch",
  dang_su_dung: "Đang sử dụng",
};

const TONE_TRANG_THAI_SAN: Record<string, BadgeTone> = {
  trong: "emerald",
  dang_dung: "amber",
  bao_tri: "crimson",
};

const TONE_TRANG_THAI_SLOT: Record<string, BadgeTone> = {
  cho_coc: "amber",
  da_xac_nhan: "emerald",
  dang_su_dung: "cobalt",
};

async function VeSinhNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan", "nhan_vien_ve_sinh"]);
  const supabase = await createClient();

  // Chỉ truy vấn bảng san, lich_giu_cho và nhiem_vu_ve_sinh (hoàn toàn không có PII khách hàng hay số tiền).
  const [
    { data: danhSachSan, error: sanError },
    { data: lichGiuCho, error: lichError },
    { data: nhiemVuRows },
  ] = await Promise.all([
    supabase
      .from("san")
      .select("id, ma_san, ten_san, loai_mon, vi_tri, trang_thai, dem_ve_sinh_phut, ghi_chu")
      .order("ma_san", { ascending: true }),
    supabase
      .from("lich_giu_cho")
      .select("id, san_id, bat_dau, ket_thuc, trang_thai")
      .order("bat_dau", { ascending: true })
      .limit(50),
    supabase
      .from("nhiem_vu_ve_sinh")
      .select("id, san_id, khung_gio_du_kien, chi_thi, trang_thai, ghi_chu_hoan_thanh, created_at")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const sanTheoId = new Map((danhSachSan ?? []).map((s) => [s.id, s]));

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Lịch vệ sinh sân"
    >
      <div className="space-y-6">
        <Panel className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-teal)]">
            Khu vực giới hạn · Chủ trung tâm & Nhân viên vệ sinh
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Lịch vệ sinh và tình trạng sân
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Chỉ hiển thị trạng thái sân và khung giờ có người sử dụng để bố trí vệ sinh; không hiển
            thị thông tin khách hàng hoặc doanh thu.
          </p>
        </Panel>

        {sanError || lichError ? (
          <div className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-4 text-sm text-[var(--status-crimson)]">
            Không thể tải lịch vệ sinh: {sanError?.message ?? lichError?.message}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel className="overflow-hidden">
              <PanelHeader title={`Trạng thái các sân (${danhSachSan?.length ?? 0})`} />
              <div tabIndex={0} className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
                  <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th scope="col" className="px-4 py-2.5">
                        Mã sân
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Môn & Vị trí
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Đệm vệ sinh
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Trạng thái
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    {(danhSachSan ?? []).map((san) => (
                      <tr key={san.id}>
                        <td className="px-4 py-2.5 font-ledger font-medium text-[var(--ink-primary)]">
                          {san.ma_san}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                          <p>{NHAN_MON[san.loai_mon] ?? san.loai_mon}</p>
                          <p className="text-xs text-[var(--ink-muted)]">{san.vi_tri}</p>
                        </td>
                        <td className="px-4 py-2.5 font-ledger text-[var(--ink-secondary)]">
                          {san.dem_ve_sinh_phut} phút
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge tone={TONE_TRANG_THAI_SAN[san.trang_thai] ?? "neutral"} dot>
                            {NHAN_TRANG_THAI_SAN[san.trang_thai] ?? san.trang_thai}
                          </StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel className="overflow-hidden">
              <PanelHeader title="Khung giờ sân đang có lịch (không PII)" />
              <div tabIndex={0} className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
                  <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    <tr>
                      <th scope="col" className="px-4 py-2.5">
                        Sân
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Bắt đầu (GMT+7)
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Kết thúc (GMT+7)
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Trạng thái
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    {(lichGiuCho ?? []).map((slot) => {
                      const san = sanTheoId.get(slot.san_id);
                      return (
                        <tr key={slot.id}>
                          <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                            {san ? (
                              <>
                                <span className="font-ledger">{san.ma_san}</span> ({san.vi_tri})
                              </>
                            ) : (
                              slot.san_id
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-ledger text-[var(--ink-secondary)] whitespace-nowrap">
                            {DINH_DANG_GIO_VN.format(new Date(slot.bat_dau))}
                          </td>
                          <td className="px-4 py-2.5 font-ledger text-[var(--ink-secondary)] whitespace-nowrap">
                            {DINH_DANG_GIO_VN.format(new Date(slot.ket_thuc))}
                          </td>
                          <td className="px-4 py-2.5">
                            <StatusBadge
                              tone={TONE_TRANG_THAI_SLOT[slot.trang_thai] ?? "neutral"}
                              shape="tag"
                            >
                              {NHAN_TRANG_THAI_SLOT[slot.trang_thai] ?? slot.trang_thai}
                            </StatusBadge>
                          </td>
                        </tr>
                      );
                    })}
                    {!lichGiuCho || lichGiuCho.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-[var(--ink-muted)]">
                          Hiện không có khung giờ nào đang hoạt động.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        )}

        <VeSinhPanel
          cacSan={(danhSachSan ?? []).map((s) => ({
            id: s.id,
            ma_san: s.ma_san,
            ten_san: s.ten_san,
          }))}
          danhSachNhiemVu={nhiemVuRows ?? []}
          coQuyenGiaoViec={nguoiDung.vaiTro === "chu_trung_tam" || nguoiDung.vaiTro === "le_tan"}
        />
      </div>
    </PortalShell>
  );
}

export default function VeSinhPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang kiểm tra quyền truy cập vệ sinh...
        </div>
      }
    >
      <VeSinhNoiDung />
    </Suspense>
  );
}

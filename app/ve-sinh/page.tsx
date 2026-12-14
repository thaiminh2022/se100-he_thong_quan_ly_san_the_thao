import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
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
      duongDanHienTai="/ve-sinh"
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Khu vực giới hạn · Chủ trung tâm & Nhân viên vệ sinh
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Lịch vệ sinh và tình trạng sân</h1>
          <p className="mt-1 text-sm text-slate-600">
            Chỉ hiển thị trạng thái sân và khung giờ có người sử dụng để bố trí vệ sinh; không hiển
            thị thông tin khách hàng hoặc doanh thu.
          </p>
        </div>

        {sanError || lichError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Không thể tải lịch vệ sinh: {sanError?.message ?? lichError?.message}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Trạng thái các sân ({danhSachSan?.length ?? 0})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Mã sân</th>
                      <th className="px-4 py-3">Môn & Vị trí</th>
                      <th className="px-4 py-3">Đệm vệ sinh</th>
                      <th className="px-4 py-3">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(danhSachSan ?? []).map((san) => (
                      <tr key={san.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">{san.ma_san}</td>
                        <td className="px-4 py-3 text-slate-700">
                          <p>{NHAN_MON[san.loai_mon] ?? san.loai_mon}</p>
                          <p className="text-xs text-slate-500">{san.vi_tri}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{san.dem_ve_sinh_phut} phút</td>
                        <td className="px-4 py-3 text-slate-700">
                          {NHAN_TRANG_THAI_SAN[san.trang_thai] ?? san.trang_thai}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Khung giờ sân đang có lịch (không PII)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Sân</th>
                      <th className="px-4 py-3">Bắt đầu (GMT+7)</th>
                      <th className="px-4 py-3">Kết thúc (GMT+7)</th>
                      <th className="px-4 py-3">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(lichGiuCho ?? []).map((slot) => {
                      const san = sanTheoId.get(slot.san_id);
                      return (
                        <tr key={slot.id}>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {san ? `${san.ma_san} (${san.vi_tri})` : slot.san_id}
                          </td>
                          <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                            {DINH_DANG_GIO_VN.format(new Date(slot.bat_dau))}
                          </td>
                          <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                            {DINH_DANG_GIO_VN.format(new Date(slot.ket_thuc))}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {NHAN_TRANG_THAI_SLOT[slot.trang_thai] ?? slot.trang_thai}
                          </td>
                        </tr>
                      );
                    })}
                    {!lichGiuCho || lichGiuCho.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                          Hiện không có khung giờ nào đang hoạt động.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </section>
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
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-500">
          Đang kiểm tra quyền truy cập vệ sinh...
        </div>
      }
    >
      <VeSinhNoiDung />
    </Suspense>
  );
}

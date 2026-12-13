import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { laNgayHopLeYYYYMMDD, layNgayHienTaiVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";
import {
  BaoCaoNangCaoPanel,
  type BaoCaoNangCaoData,
  type CongNoKhachCoDinhData,
  type KhachHangKhuyenMaiData,
} from "./bao-cao-nang-cao-panel";
import { BaoCaoPanel, type BaoCaoTongHopData } from "./bao-cao-panel";

export const metadata: Metadata = {
  title: "Kế toán & Doanh thu | Quản lý Sân Thể thao",
};

const DINH_DANG_TIEN = new Intl.NumberFormat("vi-VN");
const DINH_DANG_GIO_VN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});

const NHAN_LOAI_GD: Record<string, string> = {
  thu: "Thu",
  hoan: "Hoàn",
  dieu_chinh: "Điều chỉnh",
};

const NHAN_PHUONG_THUC: Record<string, string> = {
  cong_online_gia_lap: "Cổng online (giả lập)",
  tien_mat: "Tiền mặt",
  pos_gia_lap: "POS (giả lập)",
  qr_tinh_gia_lap: "QR tĩnh (giả lập)",
};

const NHAN_TRANG_THAI_GD: Record<string, string> = {
  thanh_cong: "Thành công",
  cho_xu_ly: "Chờ xử lý",
  that_bai: "Thất bại",
};

async function KeToanNoiDung({
  searchParams,
}: {
  readonly searchParams: Promise<{
    readonly tuNgay?: string;
    readonly denNgay?: string;
    readonly loaiKy?: string;
  }>;
}) {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "ke_toan"]);
  const sp = await searchParams;
  const tuNgay = laNgayHopLeYYYYMMDD(sp.tuNgay) ? sp.tuNgay : "2026-11-16";
  const denNgay = laNgayHopLeYYYYMMDD(sp.denNgay) ? sp.denNgay : "2026-11-22";
  const loaiKy =
    sp.loaiKy === "tuan" || sp.loaiKy === "thang" || sp.loaiKy === "ngay" ? sp.loaiKy : "ngay";

  const supabase = await createClient();

  const [
    { data: baoCaoRaw, error: baoCaoError },
    { data: giaoDich, error: gdError },
    { data: congNoRaw },
    { data: nangCaoRaw },
    { data: khKmRaw },
  ] = await Promise.all([
    supabase.rpc("bao_cao_tong_hop", {
      p_tu_ngay: tuNgay,
      p_den_ngay: denNgay,
      p_loai_ky: loaiKy,
    }),
    supabase
      .from("thanh_toan")
      .select("id, ma_giao_dich, loai, so_tien, phuong_thuc, trang_thai, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.rpc("bao_cao_cong_no_khach_co_dinh"),
    supabase.rpc("bao_cao_nang_cao", {
      p_tu_ngay: tuNgay,
      p_den_ngay: denNgay,
    }),
    supabase.rpc("bao_cao_khach_hang_khuyen_mai", {
      p_tu_ngay: tuNgay,
      p_den_ngay: denNgay,
    }),
  ]);

  const baoCao =
    baoCaoRaw && typeof baoCaoRaw === "object" && !Array.isArray(baoCaoRaw)
      ? (baoCaoRaw as unknown as BaoCaoTongHopData)
      : null;

  const congNo =
    congNoRaw && typeof congNoRaw === "object" && !Array.isArray(congNoRaw)
      ? (congNoRaw as unknown as CongNoKhachCoDinhData)
      : null;

  const nangCao =
    nangCaoRaw && typeof nangCaoRaw === "object" && !Array.isArray(nangCaoRaw)
      ? (nangCaoRaw as unknown as BaoCaoNangCaoData)
      : null;

  const khachHangKm =
    khKmRaw && typeof khKmRaw === "object" && !Array.isArray(khKmRaw)
      ? (khKmRaw as unknown as KhachHangKhuyenMaiData)
      : null;

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Kế toán & doanh thu"
      duongDanHienTai="/ke-toan"
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Khu vực giới hạn · Chủ trung tâm &amp; Kế toán (I1, I2, I3, T16)
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Kế toán &amp; Báo cáo doanh thu, lấp đầy
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tổng hợp trực tiếp từ dữ liệu thực tế theo múi giờ Asia/Ho_Chi_Minh, tách bạch doanh thu
            tiền sân đã hoàn thành và dòng tiền thu/hoàn thực tế.
          </p>
        </div>

        {baoCaoError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Không thể tải báo cáo tổng hợp: {baoCaoError.message}
          </div>
        ) : baoCao ? (
          <BaoCaoPanel baoCao={baoCao} />
        ) : null}

        <BaoCaoNangCaoPanel
          congNo={congNo}
          nangCao={nangCao}
          khachHangKm={khachHangKm}
          ngayMacDinh={layNgayHienTaiVN()}
        />

        {gdError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Không thể tải dữ liệu giao dịch: {gdError.message}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">20 giao dịch gần nhất</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Mã giao dịch</th>
                    <th className="px-4 py-3">Loại</th>
                    <th className="px-4 py-3">Phương thức</th>
                    <th className="px-4 py-3 text-right">Số tiền (VNĐ)</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Thời điểm (GMT+7)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {(giaoDich ?? []).map((gd) => (
                    <tr key={gd.id}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-800">
                        {gd.ma_giao_dich}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {NHAN_LOAI_GD[gd.loai] ?? gd.loai}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {NHAN_PHUONG_THUC[gd.phuong_thuc] ?? gd.phuong_thuc}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {DINH_DANG_TIEN.format(gd.so_tien)} đ
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {NHAN_TRANG_THAI_GD[gd.trang_thai] ?? gd.trang_thai}
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {DINH_DANG_GIO_VN.format(new Date(gd.created_at))}
                      </td>
                    </tr>
                  ))}
                  {!giaoDich || giaoDich.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        Chưa có giao dịch thanh toán nào.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}

export default function KeToanPage({
  searchParams,
}: {
  readonly searchParams: Promise<{
    readonly tuNgay?: string;
    readonly denNgay?: string;
    readonly loaiKy?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-500">
          Đang kiểm tra quyền truy cập kế toán...
        </div>
      }
    >
      <KeToanNoiDung searchParams={searchParams} />
    </Suspense>
  );
}

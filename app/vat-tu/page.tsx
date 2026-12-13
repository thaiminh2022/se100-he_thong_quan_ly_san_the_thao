import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Kho & Vật tư | Quản lý Sân Thể thao",
};

const DINH_DANG_TIEN = new Intl.NumberFormat("vi-VN");

const NHAN_LOAI_HANG: Record<string, string> = {
  ban_dut: "Bán đứt",
  cho_thue: "Cho thuê",
};

const NHAN_TINH_TRANG: Record<string, string> = {
  san_sang: "Sẵn sàng",
  dang_thue: "Đang thuê",
  hu_hong_mat: "Hư hỏng / Mất",
};

async function VatTuNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "quan_ly_vat_tu"]);
  const supabase = await createClient();

  const { data: matHang, error } = await supabase
    .from("hang_hoa_dung_cu")
    .select(
      "id, ma_hang, ten_hang, loai, don_vi, ton_kho, so_luong_kha_dung, muc_canh_bao, gia_ban, gia_thue, tien_coc_mac_dinh, tinh_trang",
    )
    .order("ma_hang", { ascending: true });

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Kho & vật tư"
      duongDanHienTai="/vat-tu"
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
            Khu vực giới hạn · Chủ trung tâm & Quản lý vật tư
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Danh mục hàng hóa & dụng cụ</h1>
          <p className="mt-1 text-sm text-slate-600">
            Chế độ xem chỉ đọc tồn kho hiện tại. Màn hình nhập/xuất phiếu kho và bán hàng sẽ được mở
            rộng ở giai đoạn tiếp theo.
          </p>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Không thể tải danh mục vật tư: {error.message}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Mã hàng</th>
                    <th className="px-4 py-3">Tên hàng hóa / dụng cụ</th>
                    <th className="px-4 py-3">Loại</th>
                    <th className="px-4 py-3 text-right">Tồn kho</th>
                    <th className="px-4 py-3 text-right">Khả dụng</th>
                    <th className="px-4 py-3 text-right">Đơn giá</th>
                    <th className="px-4 py-3">Tình trạng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {(matHang ?? []).map((item) => {
                    const sapHet = item.so_luong_kha_dung <= item.muc_canh_bao;
                    const donGia = item.loai === "ban_dut" ? item.gia_ban : item.gia_thue;

                    return (
                      <tr key={item.id}>
                        <td className="px-4 py-3 font-mono text-xs text-slate-800">
                          {item.ma_hang}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {item.ten_hang}
                          <span className="ml-1.5 text-xs font-normal text-slate-500">
                            ({item.don_vi})
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {NHAN_LOAI_HANG[item.loai] ?? item.loai}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-900">{item.ton_kho}</td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                              sapHet
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {item.so_luong_kha_dung}
                            {sapHet ? " (Thấp)" : ""}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-900">
                          {DINH_DANG_TIEN.format(donGia)} đ
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {NHAN_TINH_TRANG[item.tinh_trang] ?? item.tinh_trang}
                        </td>
                      </tr>
                    );
                  })}
                  {!matHang || matHang.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                        Chưa có dữ liệu hàng hóa, dụng cụ.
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

export default function VatTuPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-500">
          Đang kiểm tra quyền truy cập kho vật tư...
        </div>
      }
    >
      <VatTuNoiDung />
    </Suspense>
  );
}

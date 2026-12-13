import type { Metadata } from "next";
import { Suspense } from "react";
import { LuoiLichTrong } from "@/components/luoi-lich-trong";
import { PortalShell } from "@/components/portal-shell";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { layDanhSachKhachHangChoLeTan, layDuLieuLichTrong } from "@/lib/dat-san/queries";
import type { LoaiMon } from "@/lib/dat-san/types";

export const metadata: Metadata = {
  title: "Đặt sân tại quầy | Quản lý Sân Thể thao",
  description: "Lễ tân và Chủ trung tâm đặt hộ sân cho khách có tài khoản hoặc khách vãng lai.",
};

function docMonHopLe(raw: string | string[] | undefined): LoaiMon | "tat_ca" {
  if (raw === "cau_long" || raw === "pickleball" || raw === "tennis") {
    return raw;
  }
  return "tat_ca";
}

async function DatHoNoiDung({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const ngayParam = typeof params.ngay === "string" ? params.ngay : undefined;
  const monParam = docMonHopLe(params.mon);

  const nguoiDung = await yeuCauVaiTro(["le_tan", "chu_trung_tam"]);
  const [duLieu, danhSachKhachHang] = await Promise.all([
    layDuLieuLichTrong(ngayParam),
    layDanhSachKhachHangChoLeTan(),
  ]);

  const initialNowIso = new Date().toISOString();

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Đặt sân tại quầy"
      duongDanHienTai="/le-tan/dat-ho"
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
            Nghiệp vụ quầy lễ tân · Kênh đặt tại quầy (C3)
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Đặt sân hộ khách hàng</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sử dụng chung lưới kiểm tra xung đột và quy tắc giá/cọc 30% như đặt trực tuyến. Có thể
            chọn khách hàng đã có tài khoản hoặc nhập nhanh thông tin khách vãng lai.
          </p>
        </div>

        {duLieu.errorMessage && duLieu.cacSan.length === 0 ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
            {duLieu.errorMessage}
          </div>
        ) : (
          <LuoiLichTrong
            cheDo="tai_quay"
            initialNgay={duLieu.ngay}
            homNay={duLieu.homNay}
            ngayToiDa={duLieu.ngayToiDa}
            initialNowIso={initialNowIso}
            initialMon={monParam}
            cacSan={duLieu.cacSan}
            bangGia={duLieu.bangGia}
            gioMoCua={duLieu.gioMoCua}
            ngayLe={duLieu.ngayLe}
            thamSo={duLieu.thamSo}
            initialLichGiuCho={duLieu.lichGiuCho}
            nguoiDung={{
              loai: "nhan_vien",
              hoTen: nguoiDung.hoTen,
              vaiTro: nguoiDung.vaiTro,
            }}
            danhSachKhachHang={danhSachKhachHang}
          />
        )}
      </div>
    </PortalShell>
  );
}

export default function DatHoPage({ searchParams }: PageProps<"/le-tan/dat-ho">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-sm text-slate-500">
          Đang tải giao diện đặt sân tại quầy...
        </div>
      }
    >
      <DatHoNoiDung searchParams={searchParams} />
    </Suspense>
  );
}

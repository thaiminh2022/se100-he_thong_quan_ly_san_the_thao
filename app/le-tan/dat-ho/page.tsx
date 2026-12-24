import type { Metadata } from "next";
import { Suspense } from "react";
import { LuoiLichTrong } from "@/components/luoi-lich-trong";
import { PortalShell } from "@/components/portal-shell";
import { Panel } from "@/components/ui/panel";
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
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">Đặt sân hộ khách hàng</h1>
        {duLieu.errorMessage ? (
          <Panel className="p-5">
            <p role="alert" className="text-sm font-semibold">
              Chưa thể kiểm tra lịch sân. Vui lòng tải lại trước khi đặt.
            </p>
            <a
              href={`/le-tan/dat-ho?ngay=${duLieu.ngay}&mon=${monParam}`}
              className="inline-flex min-h-11 items-center font-semibold underline"
            >
              Thử tải lại
            </a>
          </Panel>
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
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-sm text-[var(--ink-muted)]">
          Đang tải giao diện đặt sân tại quầy...
        </div>
      }
    >
      <DatHoNoiDung searchParams={searchParams} />
    </Suspense>
  );
}

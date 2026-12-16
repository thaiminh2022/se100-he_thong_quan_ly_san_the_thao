import { Suspense } from "react";
import { SiteHeaderClient, type ThongTinHeaderNguoiDung } from "@/components/site-header-client";
import { NHAN_VAI_TRO, layNguoiDungHienTai } from "@/lib/auth/session";

async function SiteHeaderAsync() {
  const nguoiDung = await layNguoiDungHienTai();

  const thongTin: ThongTinHeaderNguoiDung | null = nguoiDung
    ? {
        loai: nguoiDung.loai,
        hoTen: nguoiDung.hoTen,
        nhanVaiTro: nguoiDung.vaiTro ? NHAN_VAI_TRO[nguoiDung.vaiTro] : undefined,
      }
    : null;

  return <SiteHeaderClient nguoiDung={thongTin} />;
}

export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderClient nguoiDung={null} />}>
      <SiteHeaderAsync />
    </Suspense>
  );
}

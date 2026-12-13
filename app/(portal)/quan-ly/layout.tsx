import { Suspense, type ReactNode } from "react";
import { PortalShell } from "@/components/portal-shell";
import { VAI_TRO_NHAN_VIEN, yeuCauVaiTro } from "@/lib/auth/session";

async function QuanLyLayoutNoiDung({ children }: { children: ReactNode }) {
  const nguoiDung = await yeuCauVaiTro(VAI_TRO_NHAN_VIEN);

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Cổng vận hành trung tâm"
    >
      {children}
    </PortalShell>
  );
}

export default function QuanLyLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-500">
          Đang xác thực phiên nhân viên...
        </div>
      }
    >
      <QuanLyLayoutNoiDung>{children}</QuanLyLayoutNoiDung>
    </Suspense>
  );
}

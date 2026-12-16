import { Suspense, type ReactNode } from "react";
import { PortalShell } from "@/components/portal-shell";
import { VAI_TRO_NHAN_VIEN, yeuCauVaiTro } from "@/lib/auth/session";

async function QuanLyLayoutNoiDung({ children }: { readonly children: ReactNode }) {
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

export default function QuanLyLayout({ children }: { readonly children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang xác thực phiên nhân viên...
        </div>
      }
    >
      <QuanLyLayoutNoiDung>{children}</QuanLyLayoutNoiDung>
    </Suspense>
  );
}

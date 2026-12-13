import Link from "next/link";
import type { ReactNode } from "react";
import { ThongBaoNoiBoBell } from "@/components/thong-bao-noi-bo-bell";
import { NHAN_VAI_TRO, layMenuTheoVaiTro, type VaiTroNhanVien } from "@/lib/auth/session";

interface PortalShellProps {
  nguoiDung: {
    hoTen: string;
    email: string;
    vaiTro: VaiTroNhanVien;
  };
  tieuDe?: string;
  duongDanHienTai?: string;
  children: ReactNode;
}

const MAU_VAI_TRO: Record<VaiTroNhanVien, string> = {
  chu_trung_tam: "bg-emerald-100 text-emerald-800 border-emerald-200",
  le_tan: "bg-sky-100 text-sky-800 border-sky-200",
  ke_toan: "bg-amber-100 text-amber-800 border-amber-200",
  quan_ly_vat_tu: "bg-violet-100 text-violet-800 border-violet-200",
  nhan_vien_ve_sinh: "bg-teal-100 text-teal-800 border-teal-200",
};

export function PortalShell({
  nguoiDung,
  tieuDe = "Cổng nhân viên",
  duongDanHienTai,
  children,
}: PortalShellProps) {
  const menu = layMenuTheoVaiTro(nguoiDung.vaiTro);
  const nhanVaiTro = NHAN_VAI_TRO[nguoiDung.vaiTro];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/quan-ly"
              className="font-semibold text-slate-900 hover:text-emerald-700 truncate"
            >
              Trung tâm Thể thao
            </Link>
            <span className="hidden sm:inline-block text-slate-300">/</span>
            <span className="hidden sm:inline-block text-sm text-slate-600 truncate">{tieuDe}</span>
          </div>

          <div className="flex items-center gap-3">
            <ThongBaoNoiBoBell vaiTro={nguoiDung.vaiTro} />
            <div className="hidden md:flex items-center gap-2 text-right">
              <div className="text-sm leading-tight">
                <p className="font-medium text-slate-900">{nguoiDung.hoTen}</p>
                {nguoiDung.email ? (
                  <p className="text-xs text-slate-500">{nguoiDung.email}</p>
                ) : null}
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${MAU_VAI_TRO[nguoiDung.vaiTro]}`}
              >
                {nhanVaiTro}
              </span>
            </div>

            <form action="/dang-xuat" method="post" className="hidden md:block">
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Đăng xuất
              </button>
            </form>

            <details className="relative md:hidden">
              <summary className="list-none cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Menu
              </summary>
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                <div className="mb-3 border-b border-slate-100 pb-3">
                  <p className="text-sm font-semibold text-slate-900">{nguoiDung.hoTen}</p>
                  {nguoiDung.email ? (
                    <p className="text-xs text-slate-500 truncate">{nguoiDung.email}</p>
                  ) : null}
                  <span
                    className={`mt-1.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${MAU_VAI_TRO[nguoiDung.vaiTro]}`}
                  >
                    {nhanVaiTro}
                  </span>
                </div>

                <nav aria-label="Điều hướng di động" className="flex flex-col gap-1">
                  {menu.map((muc) => {
                    const dangChon = duongDanHienTai === muc.href;
                    return (
                      <Link
                        key={muc.href}
                        href={muc.href}
                        className={`rounded-lg px-3 py-2 text-sm font-medium ${
                          dangChon
                            ? "bg-emerald-50 text-emerald-800"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {muc.nhan}
                      </Link>
                    );
                  })}
                  <Link
                    href="/"
                    className="mt-1 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                  >
                    Trang công khai
                  </Link>
                </nav>

                <form
                  action="/dang-xuat"
                  method="post"
                  className="mt-3 border-t border-slate-100 pt-3"
                >
                  <button
                    type="submit"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Đăng xuất
                  </button>
                </form>
              </div>
            </details>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:gap-2">
          <nav
            aria-label="Điều hướng cổng nhân viên"
            className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
          >
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Chức năng được cấp
            </p>
            <ul className="flex flex-col gap-1">
              {menu.map((muc) => {
                const dangChon = duongDanHienTai === muc.href;
                return (
                  <li key={muc.href}>
                    <Link
                      href={muc.href}
                      className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        dangChon
                          ? "bg-emerald-50 text-emerald-800"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {muc.nhan}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <Link
                href="/"
                className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                ← Về trang công khai
              </Link>
            </div>
          </nav>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

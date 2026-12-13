import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white"
              >
                S8
              </span>
              <span className="text-base font-semibold text-slate-900 dark:text-white">
                Trung tâm Thể thao SE100
              </span>
            </div>
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
              Hệ thống quản lý trung tâm thể thao đa sân, đa môn: 10 sân Cầu lông, 6 sân Pickleball
              và 4 sân Tennis đạt chuẩn thi đấu &amp; tập luyện.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Địa chỉ &amp; Giờ mở cửa
            </h2>
            <p className="text-slate-600 dark:text-slate-400">
              Khu phố 6, phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              Giờ hoạt động: <span className="font-medium">06:00 – 22:00</span> (Thứ 2 – Chủ nhật)
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              Hotline hỗ trợ: <span className="font-medium">028 3725 2002</span> ·{" "}
              <span className="font-medium">lienhe@trungtamthethao.vn</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <h2 className="font-semibold text-slate-900 dark:text-white">Khám phá</h2>
              <ul className="space-y-1.5">
                <li>
                  <Link
                    href="/gioi-thieu"
                    className="hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    Giới thiệu
                  </Link>
                </li>
                <li>
                  <Link href="/san" className="hover:text-emerald-600 dark:hover:text-emerald-400">
                    Danh sách sân
                  </Link>
                </li>
                <li>
                  <Link
                    href="/bang-gia"
                    className="hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    Bảng giá
                  </Link>
                </li>
                <li>
                  <Link
                    href="/lich-trong"
                    className="hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    Lịch trống
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Quy định &amp; Pháp lý
              </h2>
              <ul className="space-y-1.5">
                <li>
                  <Link
                    href="/quy-dinh"
                    className="hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    Quy định sân bãi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/chinh-sach-bao-mat"
                    className="hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    Chính sách bảo mật
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dieu-khoan"
                    className="hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    Điều khoản sử dụng
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
          <p>© 2026 Nhóm 8 · SE100.R11 – Hệ thống Quản lý Sân Thể thao.</p>
          <p>
            Điều khoản hiện hành: <span className="font-mono font-medium">v1.0-2026-12-01</span> ·
            Múi giờ hiển thị: Asia/Ho_Chi_Minh
          </p>
        </div>
      </div>
    </footer>
  );
}

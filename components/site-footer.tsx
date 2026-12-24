import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--forest-elevated)] bg-[var(--forest-deep)] text-[var(--forest-text)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-4">
            <BrandMark tone="dark" subtitle="Trung tâm Đa sân · 20 Sân Thi đấu" />
            <p className="max-w-sm text-sm leading-6 text-[var(--forest-muted)]">
              10 sân Cầu lông, 6 sân Pickleball có mái che và 4 sân Tennis ngoài trời.
            </p>
          </div>

          <div className="space-y-2.5 text-sm md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-highlight)]">
              Địa chỉ &amp; Vận hành
            </h2>
            <p className="text-[var(--forest-text)]">
              Khu phố 6, phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh
            </p>
            <p className="text-[var(--forest-muted)]">
              Giờ mở cửa:{" "}
              <span className="font-ledger font-semibold text-[var(--bg-surface)]">
                06:00 – 22:00
              </span>{" "}
              (Thứ 2 – Chủ nhật)
            </p>
            <p className="text-[var(--forest-muted)]">
              Lễ tân:{" "}
              <a
                href="tel:02837252002"
                className="font-ledger font-semibold text-[var(--bg-surface)] hover:text-[var(--emerald-highlight)] hover:underline"
              >
                028 3725 2002
              </a>{" "}
              ·{" "}
              <a
                href="mailto:lienhe@trungtamthethao.vn"
                className="text-[var(--forest-text)] hover:text-[var(--emerald-highlight)] hover:underline"
              >
                lienhe@trungtamthethao.vn
              </a>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm md:col-span-4">
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-highlight)]">
                Đặt sân &amp; Tài khoản
              </h2>
              <ul className="sm:space-y-2 text-[var(--forest-text)] [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center sm:[&_a]:min-h-0">
                <li>
                  <Link
                    href="/lich-trong"
                    className="hover:text-[var(--bg-surface)] hover:underline"
                  >
                    Lịch trống trực tiếp
                  </Link>
                </li>
                <li>
                  <Link href="/san" className="hover:text-[var(--bg-surface)] hover:underline">
                    Danh sách 20 sân
                  </Link>
                </li>
                <li>
                  <Link href="/bang-gia" className="hover:text-[var(--bg-surface)] hover:underline">
                    Bảng giá khung giờ
                  </Link>
                </li>
                <li>
                  <Link
                    href="/lich-su-dat-san"
                    className="hover:text-[var(--bg-surface)] hover:underline"
                  >
                    Lịch sử đặt sân
                  </Link>
                </li>
                <li>
                  <Link href="/su-co" className="hover:text-[var(--bg-surface)] hover:underline">
                    Báo sự cố sân
                  </Link>
                </li>
                <li>
                  <Link
                    href="/tai-khoan"
                    className="hover:text-[var(--bg-surface)] hover:underline"
                  >
                    Tài khoản hội viên
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-highlight)]">
                Quy định &amp; Pháp lý
              </h2>
              <ul className="sm:space-y-2 text-[var(--forest-text)] [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center sm:[&_a]:min-h-0">
                <li>
                  <Link
                    href="/gioi-thieu"
                    className="hover:text-[var(--bg-surface)] hover:underline"
                  >
                    Giới thiệu trung tâm
                  </Link>
                </li>
                <li>
                  <Link href="/quy-dinh" className="hover:text-[var(--bg-surface)] hover:underline">
                    Quy định sân bãi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/chinh-sach-bao-mat"
                    className="hover:text-[var(--bg-surface)] hover:underline"
                  >
                    Chính sách bảo mật
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dieu-khoan"
                    className="hover:text-[var(--bg-surface)] hover:underline"
                  >
                    Điều khoản sử dụng
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/12 pt-6 text-xs text-[var(--forest-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Nhóm 8 · SE100.R11 – Hệ thống Quản lý Sân Thể thao.</p>
          <p>
            Điều khoản hiện hành:{" "}
            <span className="font-ledger font-semibold text-[var(--forest-text)]">
              v1.0-2026-12-01
            </span>{" "}
            · Múi giờ: Asia/Ho_Chi_Minh
          </p>
        </div>
      </div>
    </footer>
  );
}

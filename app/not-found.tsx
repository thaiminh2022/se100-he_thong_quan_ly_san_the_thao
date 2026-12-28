import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 text-[var(--ink-primary)]"
    >
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <Link href="/" aria-label="Fastfield – Trang chủ">
            <BrandMark tone="light" subtitle="Nhanh chóng - Thân thiện - Tin cậy" />
          </Link>
        </div>

        <Panel className="p-8 text-center">
          <p className="font-ledger text-4xl font-bold text-[var(--forest-primary)]">404</p>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            Không tìm thấy trang yêu cầu
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--ink-secondary)]">
            Đường dẫn có thể đã thay đổi hoặc không còn tồn tại. Bạn có thể quay về trang chủ hoặc
            mở thẳng lưới lịch trống để tiếp tục đặt sân.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/" className={buttonClasses({ variant: "forest", size: "md" })}>
              Về trang chủ
            </Link>
            <Link
              href="/lich-trong"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              Xem lịch trống
            </Link>
          </div>
        </Panel>
      </div>
    </main>
  );
}

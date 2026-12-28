import type { Metadata } from "next";
import { Panel } from "@/components/ui/panel";
import { TraCuuForm } from "./tra-cuu-form";

export const metadata: Metadata = {
  title: "Tra cứu đơn đặt sân | Fastfield",
  description:
    "Tra cứu nhanh thông tin lượt đặt sân và trạng thái thanh toán dành cho khách vãng lai bằng mã đặt sân và số điện thoại.",
};

export default function TraCuuPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6 lg:px-8">
      <Panel className="p-6 sm:p-8">
        <div className="mb-6 border-b border-[var(--border-hairline)] pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
            Tra cứu nhanh
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Tra cứu đơn đặt sân
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-[var(--ink-secondary)]">
            Nhập mã đặt sân và số điện thoại đã đăng ký đơn (đặt nhanh, đặt tại quầy hoặc đơn hội
            viên) để xem lại lịch chơi và trạng thái thanh toán.
          </p>
        </div>

        <TraCuuForm />
      </Panel>
    </div>
  );
}

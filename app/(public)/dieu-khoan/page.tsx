import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng | Quản lý Sân Thể thao",
  description:
    "Điều khoản sử dụng dịch vụ đặt sân và chính sách hủy sân phiên bản v1.0-2026-12-01.",
};

const PHIEN_BAN_DIEU_KHOAN = "v1.0-2026-12-01";

export default function DieuKhoanPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[var(--border-hairline)] pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge tone="emerald" className="font-ledger">
            Phiên bản: {PHIEN_BAN_DIEU_KHOAN}
          </StatusBadge>
          <span className="font-ledger text-xs text-[var(--ink-muted)]">
            Hiệu lực từ 01/12/2026
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Điều khoản sử dụng &amp; Chính sách hủy sân
        </h1>
        <p className="text-sm leading-6 text-[var(--ink-secondary)]">
          Khi xác nhận đặt sân trên hệ thống, phiên bản điều khoản{" "}
          <strong className="font-ledger">{PHIEN_BAN_DIEU_KHOAN}</strong> cùng thời điểm xác nhận và
          bản chụp bảng giá, chính sách cọc/hủy sẽ được lưu cố định cùng lượt đặt của bạn.
        </p>
      </header>

      <div className="space-y-6">
        <Panel className="overflow-hidden">
          <PanelHeader title="1. Xác nhận đặt sân, giá & thanh toán thử nghiệm" />
          <ul className="list-disc space-y-1.5 p-6 pl-10 text-sm leading-6 text-[var(--ink-secondary)]">
            <li>
              Tổng tiền sân, mức cọc tối thiểu (30%) và chính sách hủy được hiển thị rõ ràng trước
              khi khách hàng bấm xác nhận đặt sân.
            </li>
            <li>
              Hệ thống thanh toán trực tuyến trên website hiện vận hành ở chế độ{" "}
              <strong>Thanh toán thử nghiệm</strong> (mô phỏng cổng thanh toán/QR phục vụ đồ án
              SE100), không phát sinh giao dịch tiền thật.
            </li>
            <li>
              Phiếu thanh toán hiển thị/in ra là <strong>chứng từ nội bộ</strong> của trung tâm,
              không tự nhận là hóa đơn điện tử hợp pháp hay hóa đơn giá trị gia tăng (VAT).
            </li>
          </ul>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader title="2. Chính sách giữ chỗ, dời lịch & hủy lượt đặt" />
          <ul className="list-disc space-y-1.5 p-6 pl-10 text-sm leading-6 text-[var(--ink-secondary)]">
            <li>
              <strong>Giữ chỗ 10 phút:</strong> Lượt đặt ở trạng thái <em>Chờ cọc</em> được giữ chỗ
              trong 10 phút. Quá hạn chưa ghi nhận thanh toán cọc hợp lệ, đơn tự chuyển sang{" "}
              <em>Hết hạn</em>.
            </li>
            <li>
              <strong>Hủy trước ít nhất 24 giờ:</strong> Khách hàng hủy lượt đặt trước giờ bắt đầu
              từ 24 giờ trở lên được hoàn lại 100% số tiền cọc đã thu (phí hủy 0 đ).
            </li>
            <li>
              <strong>Hủy muộn hoặc vắng mặt:</strong> Hủy trong vòng dưới 24 giờ hoặc trễ check-in
              quá 15 phút (tự chuyển trạng thái <em>Vắng mặt</em>) sẽ áp dụng phí hủy bằng số tiền
              cọc yêu cầu và ghi nhận +1 điểm phạt no-show.
            </li>
            <li>
              <strong>Dời lịch / Đổi sân:</strong> Thực hiện theo trạng thái còn trống thực tế tại
              thời điểm yêu cầu trong cùng một giao dịch an toàn; nếu xảy ra xung đột, lượt đặt ban
              đầu vẫn được bảo toàn.
            </li>
          </ul>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader title="3. Sự cố vận hành & Đóng sân đột xuất" />
          <ul className="list-disc space-y-1.5 p-6 pl-10 text-sm leading-6 text-[var(--ink-secondary)]">
            <li>
              Trường hợp sân phải bảo trì hoặc đóng đột xuất do sự cố kỹ thuật/thời tiết, trung tâm
              liệt kê đầy đủ các lượt đặt bị ảnh hưởng, thông báo cho khách hàng và hỗ trợ đổi
              sân/giờ tương đương hoặc hủy hoàn 100% tiền đã thu.
            </li>
            <li>
              Mọi sự cố hư hỏng tài sản hoặc dụng cụ thuê được ghi nhận khách quan kèm chứng cứ thực
              tế; hệ thống chỉ đề xuất mức bồi thường tham khảo và cần sự xác nhận của nhân viên
              cùng khách hàng, không tự kết luận trách nhiệm pháp lý đơn phương.
            </li>
          </ul>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader title="4. Hiệu lực & Cập nhật điều khoản" />
          <p className="p-6 text-sm leading-6 text-[var(--ink-secondary)]">
            Trung tâm có thể cập nhật điều khoản theo chu kỳ vận hành. Mọi thay đổi chỉ áp dụng cho
            các lượt đặt mới kể từ thời điểm phiên bản mới có hiệu lực; các lượt đặt đã xác nhận
            trước đó vẫn tuân theo phiên bản{" "}
            <span className="font-ledger">{PHIEN_BAN_DIEU_KHOAN}</span> hoặc phiên bản đã lưu tại
            thời điểm đặt.
          </p>
        </Panel>
      </div>

      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        <Link
          href="/quy-dinh"
          className="inline-flex min-h-11 items-center text-[var(--emerald-ink)] hover:underline sm:min-h-9"
        >
          Xem Quy định đặt sân →
        </Link>
        <Link
          href="/chinh-sach-bao-mat"
          className="inline-flex min-h-11 items-center text-[var(--ink-secondary)] hover:underline sm:min-h-9"
        >
          Xem Chính sách bảo mật →
        </Link>
      </div>
    </div>
  );
}

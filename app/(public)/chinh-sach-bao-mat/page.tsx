import type { Metadata } from "next";
import Link from "next/link";
import { Panel, PanelHeader } from "@/components/ui/panel";

export const metadata: Metadata = {
  title: "Chính sách bảo mật | Quản lý Sân Thể thao",
  description:
    "Chính sách thu thập dữ liệu tối thiểu và bảo vệ dữ liệu cá nhân theo Luật số 91/2025/QH15.",
};

export default function ChinhSachBaoMatPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[var(--border-hairline)] pb-6">
        <p className="text-sm font-semibold text-[var(--emerald-ink)]">Bảo vệ dữ liệu cá nhân</p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Chính sách bảo mật thông tin
        </h1>
        <p className="text-sm leading-6 text-[var(--ink-secondary)]">
          Trung tâm Thể thao SE100 tuân thủ nguyên tắc thu thập dữ liệu tối thiểu, minh bạch mục
          đích sử dụng và bảo vệ dữ liệu cá nhân theo định hướng{" "}
          <strong>Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15</strong> và{" "}
          <strong>Nghị định 356/2025/NĐ-CP</strong> (hiệu lực từ 01/01/2026).
        </p>
      </header>

      <div className="space-y-6">
        <Panel className="overflow-hidden">
          <PanelHeader title="1. Nguyên tắc thu thập dữ liệu tối thiểu" />
          <div className="space-y-2 p-6 text-sm leading-6 text-[var(--ink-secondary)]">
            <p>
              Hệ thống chỉ thu thập các thông tin thật sự cần thiết để phục vụ việc đặt sân và vận
              hành dịch vụ tại trung tâm:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Khách hàng có tài khoản:</strong> Họ tên, số điện thoại hoặc email liên hệ,
                mật khẩu (lưu dưới dạng băm, không lưu bản rõ), lịch sử đặt sân và trạng thái thanh
                toán.
              </li>
              <li>
                <strong>Khách vãng lai xem thông tin:</strong> Không yêu cầu đăng nhập hay cung cấp
                thông tin cá nhân khi xem danh sách sân, bảng giá, quy định và lưới lịch trống công
                khai (lưới lịch công khai không chứa thông tin định danh khách hàng).
              </li>
              <li>
                <strong>Nhân viên trung tâm:</strong> Thông tin hồ sơ nội bộ theo vai trò vận hành
                được cấp quyền.
              </li>
            </ul>
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader title="2. Mục đích sử dụng & Quyền lựa chọn nhận thông báo" />
          <ul className="list-disc space-y-1.5 p-6 pl-10 text-sm leading-6 text-[var(--ink-secondary)]">
            <li>
              Xác nhận lượt đặt sân, giữ chỗ, check-in/check-out, xử lý dời lịch, hủy sân, hoàn tiền
              và giải quyết sự cố phát sinh.
            </li>
            <li>Gửi thông báo nhắc lịch trước giờ chơi (60 phút) qua kênh khách hàng đã đồng ý.</li>
            <li>
              <strong>Tin quảng bá / khuyến mãi:</strong> Chỉ gửi khi khách hàng chủ động đánh dấu
              đồng ý nhận tin. Nếu khách hàng từ chối, hệ thống vẫn đảm bảo gửi thông báo vận hành
              và nhắc lịch hợp lệ nhưng không gửi tin quảng cáo.
            </li>
          </ul>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader title="3. Lưu trữ, bảo mật & Không gộp hồ sơ khi chưa xác minh" />
          <ul className="list-disc space-y-1.5 p-6 pl-10 text-sm leading-6 text-[var(--ink-secondary)]">
            <li>
              Phân quyền truy cập dữ liệu được cưỡng chế trực tiếp tại máy chủ cơ sở dữ liệu
              (Row-Level Security): khách hàng chỉ xem được lịch sử của chính mình; nhân viên chỉ
              truy cập dữ liệu đúng phạm vi vai trò.
            </li>
            <li>
              Hệ thống không tự động gộp hồ sơ khách hàng chỉ vì trùng số điện thoại khi chưa xác
              minh danh tính.
            </li>
            <li>
              Giao dịch thanh toán trong đồ án là môi trường thử nghiệm; hệ thống không lưu thông
              tin thẻ ngân hàng hay mật khẩu thanh toán thật. Mọi thao tác thay đổi dữ liệu quan
              trọng về tiền, lịch và quyền đều được ghi nhận trong nhật ký thao tác bất biến.
            </li>
          </ul>
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHeader title="4. Quyền của chủ thể dữ liệu theo Luật 91/2025/QH15" />
          <p className="p-6 text-sm leading-6 text-[var(--ink-secondary)]">
            Khách hàng có quyền yêu cầu xem lại, cập nhật thông tin cá nhân, thay đổi lựa chọn nhận
            tin quảng bá hoặc yêu cầu xóa dữ liệu cá nhân khi không còn sử dụng dịch vụ (trừ các
            chứng từ thanh toán nội bộ và nhật ký bắt buộc lưu giữ theo quy định kiểm soát toàn
            vẹn). Mọi yêu cầu vui lòng gửi về{" "}
            <span className="font-medium text-[var(--ink-primary)]">lienhe@trungtamthethao.vn</span>{" "}
            hoặc liên hệ quầy lễ tân.
          </p>
        </Panel>
      </div>

      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        <Link
          href="/dieu-khoan"
          className="inline-flex min-h-11 items-center text-[var(--emerald-ink)] hover:underline sm:min-h-9"
        >
          Xem Điều khoản sử dụng →
        </Link>
        <Link
          href="/quy-dinh"
          className="inline-flex min-h-11 items-center text-[var(--ink-secondary)] hover:underline sm:min-h-9"
        >
          Xem Quy định đặt sân →
        </Link>
      </div>
    </div>
  );
}

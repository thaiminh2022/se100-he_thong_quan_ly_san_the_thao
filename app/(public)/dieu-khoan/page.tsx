import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng | Quản lý Sân Thể thao",
  description:
    "Điều khoản sử dụng dịch vụ đặt sân và chính sách hủy sân phiên bản v1.0-2026-12-01.",
};

const PHIEN_BAN_DIEU_KHOAN = "v1.0-2026-12-01";

export default function DieuKhoanPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            Phiên bản: {PHIEN_BAN_DIEU_KHOAN}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">Hiệu lực từ 01/12/2026</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Điều khoản sử dụng &amp; Chính sách hủy sân
        </h1>
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
          Khi xác nhận đặt sân trên hệ thống, phiên bản điều khoản{" "}
          <strong className="font-mono">{PHIEN_BAN_DIEU_KHOAN}</strong> cùng thời điểm xác nhận và
          bản chụp bảng giá, chính sách cọc/hủy sẽ được lưu cố định cùng lượt đặt của bạn.
        </p>
      </header>

      <div className="space-y-6">
        <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            1. Xác nhận đặt sân, giá &amp; thanh toán thử nghiệm
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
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
        </section>

        <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. Chính sách giữ chỗ, dời lịch &amp; hủy lượt đặt
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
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
        </section>

        <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            3. Sự cố vận hành &amp; Đóng sân đột xuất
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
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
        </section>

        <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            4. Hiệu lực &amp; Cập nhật điều khoản
          </h2>
          <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            Trung tâm có thể cập nhật điều khoản theo chu kỳ vận hành. Mọi thay đổi chỉ áp dụng cho
            các lượt đặt mới kể từ thời điểm phiên bản mới có hiệu lực; các lượt đặt đã xác nhận
            trước đó vẫn tuân theo phiên bản{" "}
            <span className="font-mono">{PHIEN_BAN_DIEU_KHOAN}</span> hoặc phiên bản đã lưu tại thời
            điểm đặt.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        <Link href="/quy-dinh" className="text-emerald-700 hover:underline dark:text-emerald-400">
          Xem Quy định đặt sân →
        </Link>
        <Link
          href="/chinh-sach-bao-mat"
          className="text-slate-700 hover:underline dark:text-slate-300"
        >
          Xem Chính sách bảo mật →
        </Link>
      </div>
    </div>
  );
}

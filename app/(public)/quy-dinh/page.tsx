import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Quy định | Quản lý Sân Thể thao",
  description:
    "Quy định đặt sân, giữ chỗ 10 phút, đặt cọc 30%, hủy miễn phí trước 24 giờ và xử lý vắng mặt.",
};

interface ThamSoRow {
  readonly khoa: string;
  readonly gia_tri: string;
}

interface QuyDinhParams {
  readonly buocPhut: string;
  readonly giuChoPhut: string;
  readonly tyLeCoc: string;
  readonly datTruocNgay: string;
  readonly nhacLichPhut: string;
  readonly gioHuyMienPhi: string;
  readonly treCheckInPhut: string;
  readonly nguongDiemPhat: string;
  readonly choiQuaGioPhut: string;
}

const DEFAULT_PARAMS: QuyDinhParams = {
  buocPhut: "30",
  giuChoPhut: "10",
  tyLeCoc: "30",
  datTruocNgay: "30",
  nhacLichPhut: "60",
  gioHuyMienPhi: "24",
  treCheckInPhut: "15",
  nguongDiemPhat: "3",
  choiQuaGioPhut: "15",
};

async function fetchThamSo(): Promise<QuyDinhParams> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.from("tham_so_he_thong").select("khoa, gia_tri");

    if (error || !data || data.length === 0) {
      return DEFAULT_PARAMS;
    }

    const map = new Map<string, string>();
    for (const row of data as readonly ThamSoRow[]) {
      map.set(row.khoa, row.gia_tri);
    }

    return {
      buocPhut: map.get("buoc_thoi_gian_phut") ?? DEFAULT_PARAMS.buocPhut,
      giuChoPhut: map.get("thoi_gian_giu_cho_phut") ?? DEFAULT_PARAMS.giuChoPhut,
      tyLeCoc: map.get("ty_le_coc_toi_thieu") ?? DEFAULT_PARAMS.tyLeCoc,
      datTruocNgay: map.get("dat_truoc_toi_da_ngay") ?? DEFAULT_PARAMS.datTruocNgay,
      nhacLichPhut: map.get("nhac_lich_truoc_phut") ?? DEFAULT_PARAMS.nhacLichPhut,
      gioHuyMienPhi: map.get("gio_huy_mien_phi") ?? DEFAULT_PARAMS.gioHuyMienPhi,
      treCheckInPhut: map.get("tre_check_in_vang_mat_phut") ?? DEFAULT_PARAMS.treCheckInPhut,
      nguongDiemPhat: map.get("nguong_diem_phat_ep_coc") ?? DEFAULT_PARAMS.nguongDiemPhat,
      choiQuaGioPhut: map.get("choi_qua_gio_phu_phi_phut") ?? DEFAULT_PARAMS.choiQuaGioPhut,
    };
  } catch {
    return DEFAULT_PARAMS;
  }
}

function ParameterCards({ params }: { readonly params: QuyDinhParams }) {
  const highlights = [
    {
      label: "Bước thời gian đặt sân",
      value: `${params.buocPhut} phút`,
      detail: "Giờ bắt đầu và thời lượng đặt phải là bội số của bước thời gian này.",
    },
    {
      label: "Tiền cọc tối thiểu",
      value: `${params.tyLeCoc}% tiền sân`,
      detail: "Cần thanh toán cọc để chuyển trạng thái từ Chờ cọc sang Đã xác nhận.",
    },
    {
      label: "Thời gian giữ chỗ",
      value: `${params.giuChoPhut} phút`,
      detail: "Quá hạn chưa nhận thanh toán, đơn tự động Hết hạn và giải phóng sân.",
    },
    {
      label: "Hủy miễn phí",
      value: `Trước ${params.gioHuyMienPhi} giờ`,
      detail: "Hủy trước mốc quy định được hoàn toàn bộ cọc; hủy muộn mất phí bằng tiền cọc.",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {highlights.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              {item.label}
            </p>
            <p className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {item.value}
            </p>
            <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {item.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            1. Quy định đặt sân &amp; giữ chỗ
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
            <li>
              Khung giờ đặt phải nằm trọn trong giờ mở cửa của trung tâm (mặc định 06:00 – 22:00
              theo múi giờ Asia/Ho_Chi_Minh), theo bội số {params.buocPhut} phút.
            </li>
            <li>
              Khách hàng có thể đặt trước tối đa <strong>{params.datTruocNgay} ngày</strong>. Lượt
              đặt tại quầy cho khách vãng lai đi qua cùng cơ chế kiểm tra xung đột như đặt online.
            </li>
            <li>
              Sau khi tạo đơn, hệ thống giữ chỗ trong <strong>{params.giuChoPhut} phút</strong>. Nếu
              quá thời hạn này mà chưa hoàn tất thanh toán cọc tối thiểu{" "}
              <strong>{params.tyLeCoc}%</strong>, đơn tự động chuyển sang <em>Hết hạn</em> và mở lại
              slot cho người khác.
            </li>
            <li>
              Hệ thống gửi nhắc lịch trước giờ chơi <strong>{params.nhacLichPhut} phút</strong> qua
              kênh liên hệ mà khách đã đồng ý.
            </li>
            <li>
              Một số sân có thể cấu hình thời gian đệm vệ sinh giữa hai lượt liền kề; hệ thống tự
              động kiểm tra khoảng đệm này khi đặt sân.
            </li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. Quy định check-in, vắng mặt (no-show) &amp; dời/hủy
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
            <li>
              <strong>Hủy miễn phí:</strong> Hủy trước giờ bắt đầu ít nhất{" "}
              <strong>{params.gioHuyMienPhi} giờ</strong> được hoàn 100% tiền cọc đã thu.
            </li>
            <li>
              <strong>Hủy muộn / Vắng mặt:</strong> Hủy trong vòng dưới {params.gioHuyMienPhi} giờ
              trước giờ chơi hoặc không đến nhận sân sẽ chịu phí hủy bằng số tiền cọc yêu cầu.
            </li>
            <li>
              <strong>Quy định vắng mặt (no-show):</strong> Khách đến trễ quá{" "}
              <strong>{params.treCheckInPhut} phút</strong> so với giờ bắt đầu mà chưa check-in sẽ
              tự động chuyển trạng thái <em>Vắng mặt</em>, sân được giải phóng và tài khoản bị ghi{" "}
              <strong>+1 điểm phạt</strong>.
            </li>
            <li>
              Tài khoản có trên <strong>{params.nguongDiemPhat} điểm phạt</strong> sẽ bị khóa quyền
              đặt online không cọc (bắt buộc thanh toán cọc ngay khi đặt).
            </li>
            <li>
              <strong>Dời lịch:</strong> Thao tác dời lịch giữ chỗ mới và trả chỗ cũ trong cùng một
              giao dịch nguyên vẹn; nếu slot mới không hợp lệ hoặc bị trùng, lịch cũ được giữ
              nguyên.
            </li>
            <li>
              <strong>Chơi quá giờ:</strong> Nếu chơi quá giờ kết thúc hơn{" "}
              <strong>{params.choiQuaGioPhut} phút</strong> và khung giờ kế tiếp đang trống, hệ
              thống ghi nhận phụ phí vào hóa đơn khi check-out.
            </li>
          </ul>
        </section>
      </div>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          3. Nội quy sân bãi &amp; Dụng cụ thuê
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
          <li>
            Vui lòng mang giày đế phù hợp với mặt sân (đặc biệt giày không để lại vệt đen trên mặt
            thảm sân Cầu lông).
          </li>
          <li>
            Dụng cụ thuê (vợt, giày, bóng) được kiểm tra tình trạng trước khi bàn giao. Trường hợp
            làm hư hỏng hoặc mất, nhân viên đối chiếu bảng khấu hao và xác nhận mức bồi thường cùng
            khách trước khi ghi nhận vào hóa đơn.
          </li>
          <li>
            Nếu phát hiện sự cố mặt sân, lưới hoặc đèn chiếu sáng, vui lòng báo ngay cho lễ tân để
            ghi nhận ticket sự cố và bố trí đổi sân/giờ phù hợp.
          </li>
        </ul>
      </section>
    </div>
  );
}

async function LiveQuyDinhContent() {
  const params = await fetchThamSo();
  return <ParameterCards params={params} />;
}

export default function QuyDinhPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-3xl space-y-2">
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
          Quy chế vận hành
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Quy định trung tâm &amp; Đặt sân
        </h1>
        <p className="text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">
          Các quy tắc dưới đây được hệ thống áp dụng thống nhất cho cả lượt đặt trực tuyến và đặt hộ
          tại quầy.
        </p>
      </header>

      <Suspense fallback={<ParameterCards params={DEFAULT_PARAMS} />}>
        <LiveQuyDinhContent />
      </Suspense>

      <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
        <Link href="/dieu-khoan" className="text-emerald-700 hover:underline dark:text-emerald-400">
          Xem Điều khoản sử dụng (v1.0-2026-12-01) →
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

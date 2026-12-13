import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Quản lý Sân Thể thao",
  description:
    "Đặt sân Cầu lông, Pickleball, Tennis trực tuyến theo giờ thực tế – Trung tâm Thể thao SE100.",
};

interface SanSummaryRow {
  readonly loai_mon: "cau_long" | "pickleball" | "tennis";
  readonly trang_thai: "trong" | "dang_dung" | "bao_tri";
}

interface GioMoCuaSummaryRow {
  readonly gio_mo_phut: number;
  readonly gio_dong_phut: number;
  readonly dang_mo_cua: boolean;
}

interface LiveStats {
  readonly tongSan: number;
  readonly sanTrong: number;
  readonly sanDangDung: number;
  readonly sanBaoTri: number;
  readonly gioMoCuaText: string;
  readonly tuCoSoDuLieu: boolean;
}

const FALLBACK_STATS: LiveStats = {
  tongSan: 20,
  sanTrong: 18,
  sanDangDung: 1,
  sanBaoTri: 1,
  gioMoCuaText: "06:00 – 22:00",
  tuCoSoDuLieu: false,
};

function formatPhut(phut: number): string {
  const gio = Math.floor(phut / 60);
  const ph = phut % 60;
  return `${String(gio).padStart(2, "0")}:${String(ph).padStart(2, "0")}`;
}

async function fetchLiveStats(): Promise<LiveStats> {
  try {
    const supabase = createPublicClient();
    const [{ data: sanRows, error: sanError }, { data: gioRows, error: gioError }] =
      await Promise.all([
        supabase.from("san").select("loai_mon, trang_thai"),
        supabase
          .from("gio_mo_cua")
          .select("gio_mo_phut, gio_dong_phut, dang_mo_cua")
          .eq("dang_mo_cua", true)
          .limit(1),
      ]);

    if (sanError || !sanRows || sanRows.length === 0) {
      return FALLBACK_STATS;
    }

    const typedSanRows = sanRows as readonly SanSummaryRow[];
    const sanTrong = typedSanRows.filter((s) => s.trang_thai === "trong").length;
    const sanDangDung = typedSanRows.filter((s) => s.trang_thai === "dang_dung").length;
    const sanBaoTri = typedSanRows.filter((s) => s.trang_thai === "bao_tri").length;

    let gioMoCuaText = FALLBACK_STATS.gioMoCuaText;
    if (!gioError && gioRows && gioRows.length > 0) {
      const firstHours = gioRows[0] as GioMoCuaSummaryRow;
      gioMoCuaText = `${formatPhut(firstHours.gio_mo_phut)} – ${formatPhut(firstHours.gio_dong_phut)}`;
    }

    return {
      tongSan: typedSanRows.length,
      sanTrong,
      sanDangDung,
      sanBaoTri,
      gioMoCuaText,
      tuCoSoDuLieu: true,
    };
  } catch {
    return FALLBACK_STATS;
  }
}

async function LiveOverviewCards() {
  const stats = await fetchLiveStats();

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tổng số sân</p>
        <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{stats.tongSan}</p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">3 bộ môn thi đấu</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Sân sẵn sàng</p>
        <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
          {stats.sanTrong}
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {stats.sanDangDung} đang dùng · {stats.sanBaoTri} bảo trì
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Giờ mở cửa</p>
        <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          {stats.gioMoCuaText}
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Hàng ngày (Asia/Ho_Chi_Minh)
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Giữ chỗ &amp; Cọc</p>
        <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">10 phút / 30%</p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {stats.tuCoSoDuLieu ? "Đồng bộ trực tiếp" : "Thông số chuẩn trung tâm"}
        </p>
      </div>
    </div>
  );
}

function LiveOverviewFallback() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-busy="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        />
      ))}
    </div>
  );
}

const CAC_BO_MON = [
  {
    ten: "Cầu lông",
    soSan: "10 sân (CL-01 – CL-10)",
    viTri: "Nhà A · Tầng 1 & Tầng 2",
    giaTu: "80.000 đ/giờ",
    moTa: "Thảm PVC tiêu chuẩn thi đấu, hệ thống đèn chống chói, thông gió mát mẻ.",
  },
  {
    ten: "Pickleball",
    soSan: "06 sân (PB-01 – PB-06)",
    viTri: "Khu B · Ngoài trời có mái che",
    giaTu: "120.000 đ/giờ",
    moTa: "Mặt sân acrylic độ nảy ổn định, mái che thoáng khí chơi được cả ngày lẫn tối.",
  },
  {
    ten: "Tennis",
    soSan: "04 sân (TN-01 – TN-04)",
    viTri: "Khu C · Sân cứng ngoài trời",
    giaTu: "200.000 đ/giờ",
    moTa: "Sân cứng tiêu chuẩn rộng rãi, hàng rào an toàn, đèn chiếu sáng công suất cao.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="space-y-14 pb-16">
      <section className="border-b border-slate-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 py-12 sm:py-16 dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Trung tâm Thể thao Đa sân · SE100.R11
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Đặt sân thể thao nhanh chóng, minh bạch theo từng khung giờ
            </h1>
            <p className="text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
              Theo dõi lịch trống theo thời gian thực trên 20 sân Cầu lông, Pickleball và Tennis.
              Kiểm tra giá chính xác theo khung giờ, giữ chỗ 10 phút và thanh toán cọc trực tuyến
              thuận tiện.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/lich-trong"
                className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
              >
                Xem lịch trống &amp; Đặt sân
              </Link>
              <Link
                href="/san"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Xem 20 sân hiện có
              </Link>
              <Link
                href="/bang-gia"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Tra cứu bảng giá
              </Link>
            </div>
          </div>

          <div className="mt-10">
            <Suspense fallback={<LiveOverviewFallback />}>
              <LiveOverviewCards />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Hệ thống 3 bộ môn thể thao
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Cơ sở vật chất đồng bộ, trạng thái sân cập nhật liên tục và đầy đủ dịch vụ đi kèm.
            </p>
          </div>
          <Link
            href="/san"
            className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Xem chi tiết tất cả sân →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {CAC_BO_MON.map((mon) => (
            <article
              key={mon.ten}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{mon.ten}</h3>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    Từ {mon.giaTu}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {mon.soSan}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{mon.viTri}</p>
                <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{mon.moTa}</p>
              </div>
              <div className="mt-5 flex items-center gap-4 border-t border-slate-100 pt-4 text-sm font-medium dark:border-slate-800">
                <Link
                  href="/lich-trong"
                  className="text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Đặt lịch ngay
                </Link>
                <Link
                  href="/bang-gia"
                  className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Xem bảng giá
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-center">
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Quy trình đặt sân đơn giản
              </h2>
              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                Khách vãng lai có thể xem lịch trống, bảng giá và quy định bất cứ lúc nào. Tạo tài
                khoản để tự đặt sân trực tuyến hoặc nhờ lễ tân hỗ trợ đặt tại quầy.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/dang-ky"
                  className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Đăng ký tài khoản
                </Link>
                <Link
                  href="/quy-dinh"
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Đọc quy định đặt sân
                </Link>
              </div>
            </div>

            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <li className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  BƯỚC 1
                </span>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  Chọn sân &amp; khung giờ
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Bước thời gian 30 phút, kiểm tra xung đột tức thì trên lưới lịch trống.
                </p>
              </li>
              <li className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  BƯỚC 2
                </span>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  Giữ chỗ 10 phút &amp; cọc 30%
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Hệ thống giữ slot trong 10 phút để hoàn tất cọc tối thiểu 30% tiền sân.
                </p>
              </li>
              <li className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  BƯỚC 3
                </span>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  Check-in &amp; thanh toán
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Hủy miễn phí trước 24 giờ. Hỗ trợ F&amp;B, thuê vợt, giày và hóa đơn gộp tại quầy.
                </p>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}

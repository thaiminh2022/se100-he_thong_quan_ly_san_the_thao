import { NextRequest, NextResponse } from "next/server";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { xacThucCronSecret } from "@/lib/email/cron-auth";
import { xuLyHangDoiNhacLich } from "@/lib/email/mailer";

/**
 * `choPhepPhienCookie`: chỉ POST mới được dùng phiên đăng nhập (kích hoạt thủ công);
 * GET chỉ nhận Bearer CRON_SECRET vì liên kết điều hướng chéo trang vẫn gửi cookie SameSite=Lax.
 */
async function xuLyYeuCauCronNhacLich(
  request: NextRequest,
  choPhepPhienCookie: boolean,
): Promise<NextResponse> {
  const hopLeBangCronSecret = xacThucCronSecret(
    request.headers.get("authorization"),
    process.env.CRON_SECRET,
  );

  if (!hopLeBangCronSecret) {
    const nguoiDung = choPhepPhienCookie ? await layNguoiDungHienTai() : null;
    if (!nguoiDung) {
      return NextResponse.json(
        { ok: false, thong_bao: "Chưa xác thực để kích hoạt hàng đợi nhắc lịch." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (
      nguoiDung.loai !== "nhan_vien" ||
      (nguoiDung.vaiTro !== "chu_trung_tam" && nguoiDung.vaiTro !== "le_tan")
    ) {
      return NextResponse.json(
        { ok: false, thong_bao: "Không có quyền kích hoạt hàng đợi nhắc lịch." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  const ketQua = await xuLyHangDoiNhacLich();
  return NextResponse.json(ketQua, {
    status: ketQua.ok ? 200 : 500,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  return xuLyYeuCauCronNhacLich(request, true);
}

export async function GET(request: NextRequest) {
  return xuLyYeuCauCronNhacLich(request, false);
}

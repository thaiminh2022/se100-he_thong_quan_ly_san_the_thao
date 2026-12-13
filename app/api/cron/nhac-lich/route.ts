import { NextRequest, NextResponse } from "next/server";
import { layNguoiDungHienTai } from "@/lib/auth/session";
import { xuLyHangDoiNhacLich } from "@/lib/email/mailer";

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  const hopLeBangCronSecret = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!hopLeBangCronSecret) {
    const nguoiDung = await layNguoiDungHienTai();
    if (
      !nguoiDung ||
      nguoiDung.loai !== "nhan_vien" ||
      (nguoiDung.vaiTro !== "chu_trung_tam" && nguoiDung.vaiTro !== "le_tan")
    ) {
      return NextResponse.json(
        { ok: false, thong_bao: "Không có quyền kích hoạt hàng đợi nhắc lịch." },
        { status: 403 },
      );
    }
  }

  const ketQua = await xuLyHangDoiNhacLich();
  return NextResponse.json(ketQua);
}

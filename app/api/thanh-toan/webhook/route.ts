import { NextResponse } from "next/server";
import { xacMinhChuKyWebhook } from "@/lib/thanh-toan/hmac";
import {
  layWebhookSecret,
  xuLyWebhookThanhToan,
  type KetQuaGiaoDichWebhook,
} from "@/lib/thanh-toan/webhook-processor";

const KET_QUA_HOP_LE = new Set<KetQuaGiaoDichWebhook>(["thanh_cong", "cho_xu_ly", "that_bai"]);

function laObjectThuan(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request): Promise<Response> {
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, ma_loi: "DOC_NOI_DUNG_LOI", thong_bao: "Không thể đọc nội dung yêu cầu." },
      { status: 400 },
    );
  }

  let secret: string;
  try {
    secret = layWebhookSecret();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        ma_loi: "THIEU_CAU_HINH_WEBHOOK",
        thong_bao: "Máy chủ chưa cấu hình khóa xác minh webhook thanh toán.",
      },
      { status: 500 },
    );
  }

  const signature = request.headers.get("x-webhook-signature");
  if (!xacMinhChuKyWebhook(rawBody, signature, secret)) {
    return NextResponse.json(
      {
        ok: false,
        ma_loi: "CHU_KY_KHONG_HOP_LE",
        thong_bao: "Chữ ký webhook (x-webhook-signature) không hợp lệ hoặc bị thiếu.",
      },
      { status: 401 },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, ma_loi: "JSON_KHONG_HOP_LE", thong_bao: "Nội dung JSON không hợp lệ." },
      { status: 400 },
    );
  }

  if (!laObjectThuan(parsed)) {
    return NextResponse.json(
      {
        ok: false,
        ma_loi: "PAYLOAD_KHONG_HOP_LE",
        thong_bao: "Payload webhook phải là đối tượng JSON.",
      },
      { status: 400 },
    );
  }

  const maGiaoDich =
    typeof parsed["ma_giao_dich"] === "string" ? parsed["ma_giao_dich"].trim() : "";
  const maDat = typeof parsed["ma_dat"] === "string" ? parsed["ma_dat"].trim() : "";
  const soTien = parsed["so_tien"];
  const ketQua = parsed["ket_qua"];

  if (!maGiaoDich) {
    return NextResponse.json(
      { ok: false, ma_loi: "MA_GIAO_DICH_KHONG_HOP_LE", thong_bao: "Thiếu mã giao dịch hợp lệ." },
      { status: 400 },
    );
  }

  if (!maDat) {
    return NextResponse.json(
      { ok: false, ma_loi: "MA_DAT_KHONG_HOP_LE", thong_bao: "Thiếu mã lượt đặt hợp lệ." },
      { status: 400 },
    );
  }

  if (typeof soTien !== "number" || !Number.isInteger(soTien) || soTien <= 0) {
    return NextResponse.json(
      {
        ok: false,
        ma_loi: "SO_TIEN_KHONG_HOP_LE",
        thong_bao: "Số tiền giao dịch phải là số nguyên VNĐ lớn hơn 0.",
      },
      { status: 400 },
    );
  }

  if (typeof ketQua !== "string" || !KET_QUA_HOP_LE.has(ketQua as KetQuaGiaoDichWebhook)) {
    return NextResponse.json(
      {
        ok: false,
        ma_loi: "KET_QUA_KHONG_HOP_LE",
        thong_bao: "Kết quả giao dịch phải là thanh_cong, cho_xu_ly hoặc that_bai.",
      },
      { status: 400 },
    );
  }

  const ketQuaXuLy = await xuLyWebhookThanhToan({
    maGiaoDich,
    maDat,
    soTien,
    ketQua: ketQua as KetQuaGiaoDichWebhook,
    duLieuWebhook: parsed,
  });

  if (!ketQuaXuLy.ok) {
    const status =
      ketQuaXuLy.maLoi === "KHONG_TIM_THAY_LUOT_DAT"
        ? 404
        : ketQuaXuLy.maLoi === "MA_GIAO_DICH_KHONG_HOP_LE" ||
            ketQuaXuLy.maLoi === "MA_DAT_KHONG_HOP_LE" ||
            ketQuaXuLy.maLoi === "SO_TIEN_KHONG_HOP_LE"
          ? 400
          : 500;

    return NextResponse.json(
      {
        ok: false,
        ma_loi: ketQuaXuLy.maLoi,
        thong_bao: ketQuaXuLy.thongBao,
      },
      { status },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      idempotent_duplicate: ketQuaXuLy.idempotentDuplicate,
      ma_dat: ketQuaXuLy.maDat,
      trang_thai: ketQuaXuLy.trangThai,
      trang_thai_thanh_toan: ketQuaXuLy.trangThaiThanhToan,
    },
    { status: 200 },
  );
}

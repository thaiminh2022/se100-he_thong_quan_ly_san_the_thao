import "server-only";
import { guiEmailXacNhanDatSan } from "@/lib/email/mailer";
import { createAdminClient } from "@/lib/supabase/admin";
import { kyWebhookPayload, xacMinhChuKyWebhook } from "./hmac";

export type KetQuaGiaoDichWebhook = "thanh_cong" | "cho_xu_ly" | "that_bai";

export interface DauVaoWebhookThanhToan {
  readonly maGiaoDich: string;
  readonly maDat: string;
  readonly soTien: number;
  readonly ketQua: KetQuaGiaoDichWebhook;
  readonly duLieuWebhook?: Record<string, unknown>;
}

export type KetQuaXuLyWebhookThanhToan =
  | {
      readonly ok: true;
      readonly idempotentDuplicate: boolean;
      readonly maDat: string;
      readonly trangThai: string;
      readonly trangThaiThanhToan: string;
    }
  | {
      readonly ok: false;
      readonly maLoi: string;
      readonly thongBao: string;
    };

/** Đọc lười khóa bí mật webhook thanh toán (chỉ phía máy chủ, fail-closed khi thiếu). */
export function layWebhookSecret(): string {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new Error("Thiếu biến môi trường PAYMENT_WEBHOOK_SECRET cho webhook thanh toán.");
  }
  return secret;
}

function laObjectThuan(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function docChuoi(record: Record<string, unknown>, key: string, macDinh = ""): string {
  const val = record[key];
  return typeof val === "string" ? val : macDinh;
}

function phanTichKetQuaRpc(data: unknown): KetQuaXuLyWebhookThanhToan {
  if (!laObjectThuan(data)) {
    return {
      ok: false,
      maLoi: "PHAN_HOI_RPC_KHONG_HOP_LE",
      thongBao: "Phản hồi từ hàm xử lý webhook thanh toán không đúng định dạng.",
    };
  }

  if (data["ok"] === true) {
    return {
      ok: true,
      idempotentDuplicate: data["idempotent_duplicate"] === true,
      maDat: docChuoi(data, "ma_dat"),
      trangThai: docChuoi(data, "trang_thai"),
      trangThaiThanhToan: docChuoi(data, "trang_thai_thanh_toan"),
    };
  }

  return {
    ok: false,
    maLoi: docChuoi(data, "ma_loi", "LOI_XU_LY_WEBHOOK"),
    thongBao: docChuoi(data, "thong_bao", "Không thể xử lý giao dịch thanh toán."),
  };
}

/** Gọi RPC xac_nhan_thanh_toan_webhook bằng quyền service_role (bất biến và idempotent). */
export async function xuLyWebhookThanhToan(
  input: DauVaoWebhookThanhToan,
): Promise<KetQuaXuLyWebhookThanhToan> {
  const maGiaoDich = input.maGiaoDich.trim();
  const maDat = input.maDat.trim();

  if (maGiaoDich.length === 0) {
    return {
      ok: false,
      maLoi: "MA_GIAO_DICH_KHONG_HOP_LE",
      thongBao: "Mã giao dịch không được để trống.",
    };
  }

  if (maDat.length === 0) {
    return {
      ok: false,
      maLoi: "MA_DAT_KHONG_HOP_LE",
      thongBao: "Mã lượt đặt không được để trống.",
    };
  }

  if (!Number.isInteger(input.soTien) || input.soTien <= 0) {
    return {
      ok: false,
      maLoi: "SO_TIEN_KHONG_HOP_LE",
      thongBao: "Số tiền giao dịch phải là số nguyên VNĐ lớn hơn 0.",
    };
  }

  const supabaseAdmin = createAdminClient();
  const { data, error } = await supabaseAdmin.rpc("xac_nhan_thanh_toan_webhook", {
    p_ma_giao_dich: maGiaoDich,
    p_ma_dat: maDat,
    p_so_tien: input.soTien,
    p_ket_qua: input.ketQua,
    p_du_lieu_webhook: input.duLieuWebhook ?? {},
  });

  if (error) {
    return {
      ok: false,
      maLoi: "LOI_CSDL",
      thongBao: error.message,
    };
  }

  const ketQua = phanTichKetQuaRpc(data);
  if (ketQua.ok && !ketQua.idempotentDuplicate && ketQua.trangThai === "da_xac_nhan") {
    try {
      await guiEmailXacNhanDatSan(ketQua.maDat);
    } catch {
      // Không làm thất bại webhook thanh toán nếu gửi email gặp lỗi
    }
  }
  return ketQua;
}

/** Ký HMAC-SHA256 và xử lý thanh toán thử nghiệm trực tiếp phía máy chủ (không self-HTTP fetch). */
export async function kyVaXuLyThanhToanGiaLap(
  input: DauVaoWebhookThanhToan,
): Promise<KetQuaXuLyWebhookThanhToan> {
  const secret = layWebhookSecret();
  const payload = {
    ma_giao_dich: input.maGiaoDich.trim(),
    ma_dat: input.maDat.trim(),
    so_tien: input.soTien,
    ket_qua: input.ketQua,
    ...(input.duLieuWebhook ? { du_lieu_them: input.duLieuWebhook } : {}),
  };
  const rawBody = JSON.stringify(payload);
  const chuKy = kyWebhookPayload(rawBody, secret);

  if (!xacMinhChuKyWebhook(rawBody, chuKy, secret)) {
    return {
      ok: false,
      maLoi: "CHU_KY_KHONG_HOP_LE",
      thongBao: "Không thể xác minh chữ ký webhook giả lập.",
    };
  }

  return xuLyWebhookThanhToan({
    ...input,
    duLieuWebhook: {
      gia_lap: true,
      ...(input.duLieuWebhook ?? {}),
      chu_ky_hmac_sha256: chuKy,
    },
  });
}

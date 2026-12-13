import { createHmac, timingSafeEqual } from "node:crypto";

const SHA256_HEX_REGEX = /^[0-9a-f]{64}$/i;

/** Tạo chữ ký HMAC-SHA256 dạng hex cho payload webhook thanh toán. */
export function kyWebhookPayload(
  payload: string | Record<string, unknown>,
  secret: string,
): string {
  if (!secret || secret.trim().length === 0) {
    throw new Error("Thiếu khóa bí mật ký webhook thanh toán.");
  }
  const rawBody = typeof payload === "string" ? payload : JSON.stringify(payload);
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

/** Xác minh chữ ký HMAC-SHA256 bằng so sánh hằng thời gian (timingSafeEqual). */
export function xacMinhChuKyWebhook(
  rawBody: string,
  signature: string | null | undefined,
  secret: string,
): boolean {
  if (!secret || secret.trim().length === 0 || !signature) {
    return false;
  }

  const trimmed = signature.trim();
  const normalizedHex = trimmed.startsWith("sha256=") ? trimmed.slice("sha256=".length) : trimmed;

  if (!SHA256_HEX_REGEX.test(normalizedHex)) {
    return false;
  }

  const expectedHex = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = Buffer.from(normalizedHex, "hex");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, actualBuf);
}

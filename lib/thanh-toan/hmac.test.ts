import { describe, expect, it } from "vitest";
import { kyWebhookPayload, xacMinhChuKyWebhook } from "./hmac";

describe("hmac webhook thanh toán", () => {
  const secret = "bi-mat-webhook-thu-nghiem-123456";
  const payload = JSON.stringify({
    ma_giao_dich: "GD-20261201-0001",
    ma_dat: "DS-20261201-0001",
    so_tien: 60_000,
    ket_qua: "thanh_cong",
  });

  it("tạo và xác minh thành công chữ ký HMAC-SHA256 hợp lệ", () => {
    const chuKy = kyWebhookPayload(payload, secret);

    expect(chuKy).toMatch(/^[0-9a-f]{64}$/);
    expect(xacMinhChuKyWebhook(payload, chuKy, secret)).toBe(true);
    expect(xacMinhChuKyWebhook(payload, `sha256=${chuKy}`, secret)).toBe(true);
    expect(xacMinhChuKyWebhook(payload, chuKy.toUpperCase(), secret)).toBe(true);
  });

  it("hỗ trợ ký trực tiếp từ object payload khớp với JSON.stringify", () => {
    const obj = {
      ma_giao_dich: "GD-01",
      ma_dat: "DS-01",
      so_tien: 120_000,
      ket_qua: "thanh_cong",
    };

    const chuKyTuObj = kyWebhookPayload(obj, secret);
    const chuKyTuChuoi = kyWebhookPayload(JSON.stringify(obj), secret);

    expect(chuKyTuObj).toBe(chuKyTuChuoi);
    expect(xacMinhChuKyWebhook(JSON.stringify(obj), chuKyTuObj, secret)).toBe(true);
  });

  it("từ chối nếu payload bị chỉnh sửa, sai secret, sai độ dài hoặc chữ ký không hợp lệ", () => {
    const chuKy = kyWebhookPayload(payload, secret);
    const payloadBiSua = payload.replace("60000", "1000");

    expect(xacMinhChuKyWebhook(payloadBiSua, chuKy, secret)).toBe(false);
    expect(xacMinhChuKyWebhook(payload, chuKy, "sai-secret")).toBe(false);
    expect(xacMinhChuKyWebhook(payload, "", secret)).toBe(false);
    expect(xacMinhChuKyWebhook(payload, null, secret)).toBe(false);
    expect(xacMinhChuKyWebhook(payload, undefined, secret)).toBe(false);
    expect(xacMinhChuKyWebhook(payload, "khong-phai-hex", secret)).toBe(false);
    expect(xacMinhChuKyWebhook(payload, chuKy.slice(0, 32), secret)).toBe(false);
    expect(xacMinhChuKyWebhook(payload, `${"z".repeat(64)}`, secret)).toBe(false);
    expect(xacMinhChuKyWebhook(payload, chuKy, "")).toBe(false);
  });

  it("từ chối ký nếu thiếu secret", () => {
    expect(() => kyWebhookPayload(payload, "")).toThrow(/bí mật/i);
  });
});

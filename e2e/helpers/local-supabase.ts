import { expect, type Page } from "@playwright/test";

export const isLocalSupabase = /^https?:\/\/(127\.0\.0\.1|localhost):54321/.test(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
);

// Có bộ dữ liệu mẫu (supabase/seed.sql) để chạy ca chỉ đọc cần đăng nhập: Supabase local, hoặc
// URL demo deployed (PLAYWRIGHT_BASE_URL) đã nạp seed. Ca ghi dữ liệu vẫn chỉ chạy local qua tag
// @local-destructive (xem playwright.config.ts).
export const coDuLieuMau = isLocalSupabase || Boolean(process.env.PLAYWRIGHT_BASE_URL);

export const MAT_KHAU_MAU = "MatKhau123!";

function getLocalCreds() {
  if (!isLocalSupabase || process.env.PLAYWRIGHT_BASE_URL) {
    throw new Error(
      "Từ chối chạy helper ghi/xóa DB: chỉ được phép khi NEXT_PUBLIC_SUPABASE_URL là Supabase local và không có PLAYWRIGHT_BASE_URL.",
    );
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong môi trường.",
    );
  }
  return { supabaseUrl, serviceKey };
}

export async function restGet<T = Record<string, unknown>>(pathWithQuery: string): Promise<T[]> {
  const { supabaseUrl, serviceKey } = getLocalCreds();
  const res = await fetch(`${supabaseUrl}/rest/v1/${pathWithQuery}`, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
  });
  if (!res.ok) {
    throw new Error(`REST GET ${pathWithQuery} failed (${res.status}): ${await res.text()}`);
  }
  return (await res.json()) as T[];
}

export async function restPost<T = Record<string, unknown>>(
  table: string,
  body: Record<string, unknown>,
): Promise<T[]> {
  const { supabaseUrl, serviceKey } = getLocalCreds();
  const res = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`REST POST ${table} failed (${res.status}): ${await res.text()}`);
  }
  return (await res.json()) as T[];
}

export async function restPatch(
  pathWithQuery: string,
  body: Record<string, unknown>,
): Promise<void> {
  const { supabaseUrl, serviceKey } = getLocalCreds();
  const res = await fetch(`${supabaseUrl}/rest/v1/${pathWithQuery}`, {
    method: "PATCH",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`REST PATCH ${pathWithQuery} failed (${res.status}): ${await res.text()}`);
  }
}

export async function restDelete(pathWithQuery: string): Promise<void> {
  const { supabaseUrl, serviceKey } = getLocalCreds();
  const res = await fetch(`${supabaseUrl}/rest/v1/${pathWithQuery}`, {
    method: "DELETE",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
  });
  if (!res.ok) {
    throw new Error(`REST DELETE ${pathWithQuery} failed (${res.status}): ${await res.text()}`);
  }
}

export async function rpcCall<T = unknown>(
  fnName: string,
  params: Record<string, unknown> = {},
): Promise<T> {
  const { supabaseUrl, serviceKey } = getLocalCreds();
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error(`RPC ${fnName} failed (${res.status}): ${await res.text()}`);
  }
  return (await res.json()) as T;
}

export function layNgayVN(daysAhead = 0): string {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000 + daysAhead * 86_400_000);
  return d.toISOString().slice(0, 10);
}

const NGAY_LE_CO_DINH = new Set(["01-01", "04-30", "05-01", "09-02"]);

export function layNgayThuongTuongLaiVN(minDaysAhead = 5): string {
  for (let offset = minDaysAhead; offset <= minDaysAhead + 14; offset += 1) {
    const d = new Date(Date.now() + 7 * 60 * 60 * 1000 + offset * 86_400_000);
    const dow = d.getUTCDay(); // 0=CN, 6=T7
    const iso = d.toISOString().slice(0, 10);
    if (dow >= 1 && dow <= 5 && !NGAY_LE_CO_DINH.has(iso.slice(5))) {
      return iso;
    }
  }
  return layNgayVN(minDaysAhead);
}

export async function dangNhapTaiKhoan(page: Page, email: string, password = MAT_KHAU_MAU) {
  await page.goto("/dang-nhap");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

export async function datSanVaThanhToanCocUI(
  page: Page,
  opts: {
    maSan: string;
    gioBatDau: string;
    ngayYYYYMMDD?: string;
    dungNgayMai?: boolean;
  },
): Promise<string> {
  const url = opts.ngayYYYYMMDD
    ? `/lich-trong?ngay=${encodeURIComponent(opts.ngayYYYYMMDD)}`
    : "/lich-trong";
  await page.goto(url);
  if (opts.dungNgayMai) {
    await page.getByRole("button", { name: "Ngày mai" }).click();
  }
  await expect(page.locator('[data-realtime-status="da_ket_noi"]')).toBeAttached({
    timeout: 15_000,
  });
  const slot = page.getByTestId(`slot-${opts.maSan}-${opts.gioBatDau}`);
  await expect(slot).toHaveAttribute("data-trang-thai", "trong", { timeout: 15_000 });
  await slot.click();
  await expect(slot).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
  await expect(page).toHaveURL(/\/dat-san\/LD-/);
  const maDat = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");
  expect(maDat).toMatch(/^LD-/);

  await page.getByRole("link", { name: /Thanh toán cọc \(Thanh toán thử nghiệm\)/i }).click();
  await expect(page).toHaveURL(/\/thanh-toan\/gia-lap\?maDat=/);
  await page.getByRole("button", { name: "Thanh toán thành công" }).click();
  await expect(page.getByText("Lượt đặt: Đã xác nhận", { exact: true })).toBeVisible();
  return maDat;
}

export async function xoaSanVaDuLieuLienQuan(maSan: string): Promise<void> {
  const rows = await restGet<{ id: string }>(
    `san?ma_san=eq.${encodeURIComponent(maSan)}&select=id`,
  );
  const sanId = rows[0]?.id;
  if (!sanId) return;
  await restDelete(`lich_giu_cho?san_id=eq.${sanId}`);
  await restDelete(`su_co?san_id=eq.${sanId}`);
  await restDelete(`luot_dat?san_id=eq.${sanId}`);
  await restDelete(`san?id=eq.${sanId}`);
}

/** Đảm bảo nhân viên lễ tân mẫu đang có một ca làm ở trạng thái `dang_mo` trên Supabase local. */
export async function damBaoLeTanDaMoCa(maNhanVien = "NV-002"): Promise<void> {
  if (!isLocalSupabase || process.env.PLAYWRIGHT_BASE_URL) return;
  const [nv] = await restGet<{ id: string }>(
    `nhan_vien?ma_nhan_vien=eq.${encodeURIComponent(maNhanVien)}&select=id`,
  );
  if (!nv) return;
  const caDangMo = await restGet<{ id: string }>(
    `ca_lam?nhan_vien_id=eq.${nv.id}&trang_thai=eq.dang_mo&select=id`,
  );
  if (caDangMo.length > 0) return;
  await restPost("ca_lam", {
    ma_ca: `CA-E2E-${Date.now().toString().slice(-6)}`,
    nhan_vien_id: nv.id,
    trang_thai: "dang_mo",
    tien_mat_dau_ca: 500_000,
    ghi_chu: "Mở ca tự động cho kiểm thử E2E",
  });
}

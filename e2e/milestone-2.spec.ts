import { expect, test, type Page } from "@playwright/test";

const isLocalSupabase = /^https?:\/\/(127\.0\.0\.1|localhost):54321/.test(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
);

const MAT_KHAU_MAU = "MatKhau123!";

async function kiemTraKhongTranNgang(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 2,
  );
  expect(overflow).toBe(false);
}

async function dangNhapTaiKhoan(page: Page, email: string, password = MAT_KHAU_MAU) {
  await page.goto("/dang-nhap");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

test.describe("Milestone 2 — Auth, Mobile 390px và Phân quyền route", () => {
  test("W3, W6: Trang quên mật khẩu và đặt lại mật khẩu hiển thị đúng, không tràn ngang", async ({
    page,
  }) => {
    const resQuen = await page.goto("/quen-mat-khau");
    expect(resQuen?.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: /Quên mật khẩu/i })).toBeVisible();
    await kiemTraKhongTranNgang(page);

    const resDatLai = await page.goto("/dat-lai-mat-khau");
    expect(resDatLai?.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: /Đặt lại mật khẩu mới/i })).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });

  test("N1, A2: Chưa đăng nhập truy cập các route Milestone 2 bị chuyển hướng /dang-nhap", async ({
    page,
  }) => {
    const protectedRoutes = [
      "/le-tan/hom-nay",
      "/le-tan/ca-lam",
      "/le-tan/hoa-don/LD-TEST",
      "/quan-ly/hoan-tien",
      "/lich-su-dat-san",
      "/su-co",
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/dang-nhap/);
    }
  });
});

test.describe("Milestone 2 — Luồng nghiệp vụ tích hợp trên Supabase local", () => {
  test.skip(!isLocalSupabase, "Yêu cầu Supabase local đang chạy.");

  test("T12, A2: Lễ tân bị từ chối khi truy cập trực tiếp /ke-toan và /vat-tu", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "letan@test.local");
    await page.waitForURL(/\/quan-ly/);

    await page.goto("/ke-toan");
    await expect(page).toHaveURL(/\/khong-co-quyen/);

    await page.goto("/vat-tu");
    await expect(page).toHaveURL(/\/khong-co-quyen/);
  });

  test("F1, W6, N7: Khách hàng xem lịch sử đặt sân trên 390px và desktop không tràn ngang", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "khach01@test.local");
    await page.waitForURL(/\/$/);

    await page.goto("/lich-su-dat-san");
    await expect(page.getByRole("heading", { name: /Lịch sử đặt sân của tôi/i })).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });

  test("I1, I2, I3, T16: Chủ trung tâm xem báo cáo tuần mẫu khớp 17.420.000đ và 5%", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "chutrungtam@test.local");
    await page.waitForURL(/\/quan-ly/);

    await page.goto("/ke-toan?tuNgay=2026-11-16&denNgay=2026-11-22&loaiKy=ngay");
    await expect(page.getByTestId("doanh-thu-san")).toContainText("17.420.000");
    await expect(page.getByTestId("ty-le-lap-day")).toContainText("5%");
    await kiemTraKhongTranNgang(page);
  });
});

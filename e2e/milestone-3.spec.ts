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

test.describe("Milestone 3 — Phân quyền & Giao diện không tràn ngang", () => {
  test("Chưa đăng nhập truy cập route M3 bị chuyển hướng /dang-nhap", async ({ page }) => {
    const routes = [
      "/le-tan/lich-lap-lai",
      "/quan-ly/bao-tri",
      "/quan-ly/khuyen-mai",
      "/quan-ly/danh-gia",
      "/quan-ly/giai-dau",
      "/tai-khoan",
    ];
    for (const r of routes) {
      await page.goto(r);
      await expect(page).toHaveURL(/\/dang-nhap/);
    }
  });

  test("H2: Trang công khai Giải đấu hiển thị đúng trên desktop & mobile", async ({ page }) => {
    const res = await page.goto("/giai-dau");
    expect(res?.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: /Giải đấu thể thao/i })).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });
});

test.describe("Milestone 3 — Luồng nghiệp vụ tích hợp trên Supabase local", () => {
  test.skip(!isLocalSupabase, "Yêu cầu Supabase local đang chạy.");

  test("F5, F2, W6: Khách hàng truy cập Tài khoản, tùy chọn nhắc lịch/quảng bá độc lập", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "khach01@test.local");
    await page.waitForURL(/\/$/);

    await page.goto("/tai-khoan");
    await expect(page.getByRole("heading", { name: /Tài khoản của tôi/i })).toBeVisible();
    await expect(page.getByText(/Đồng ý nhận nhắc lịch chơi sân trước 60 phút/i)).toBeVisible();
    await expect(page.getByText(/Đồng ý nhận tin khuyến mãi \/ quảng bá/i)).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });

  test("F6, I4–I7: Kế toán xem được Công nợ khách cố định và Báo cáo nâng cao", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "ketoan@test.local");
    await page.waitForURL(/\/quan-ly/);

    await page.goto("/ke-toan");
    await expect(
      page.getByRole("heading", { name: /Phân tích khách quen \/ khách mới/i }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Công nợ & Ca" }).click();
    await expect(page.getByRole("heading", { name: /Công nợ khách cố định/i })).toBeVisible();

    await page.getByRole("link", { name: "Chi phí & Kho" }).click();
    await expect(page.getByText(/Tỷ lệ hủy sân/i)).toBeVisible();
    await expect(page.getByText(/Doanh thu vs Chi phí/i)).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });

  test("C7, G6, F2, H2: Chủ trung tâm truy cập Lịch lặp lại, Bảo trì, Khuyến mãi và Giải đấu", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "chutrungtam@test.local");
    await page.waitForURL(/\/quan-ly/);

    await page.goto("/le-tan/lich-lap-lai");
    await expect(page.getByRole("heading", { name: /Đặt lịch lặp lại/i })).toBeVisible();

    await page.goto("/quan-ly/bao-tri");
    await expect(page.getByRole("heading", { name: /Lịch bảo trì sân định kỳ/i })).toBeVisible();

    await page.goto("/quan-ly/khuyen-mai");
    await expect(page.getByRole("heading", { name: /Quản lý Voucher/i })).toBeVisible();

    await page.goto("/quan-ly/giai-dau");
    await expect(page.getByRole("heading", { name: /Quản lý Giải đấu/i })).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });

  test("G5, A2: Nhân viên vệ sinh xem lịch vệ sinh & nhiệm vụ nhưng bị từ chối /ke-toan", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "vesinh@test.local");
    await page.waitForURL(/\/quan-ly/);

    await page.goto("/ve-sinh");
    await expect(
      page.getByRole("heading", { name: /Lịch vệ sinh và tình trạng sân/i }),
    ).toBeVisible();
    await expect(page.getByText(/Chỉ thị & Nhiệm vụ vệ sinh sân/i)).toBeVisible();

    await page.goto("/ke-toan");
    await expect(page).toHaveURL(/\/khong-co-quyen/);
  });
});

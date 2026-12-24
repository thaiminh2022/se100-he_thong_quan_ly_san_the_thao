import { expect, test } from "@playwright/test";

// Kiểm tra khói: website mở được. Các ca T1–T16 trong docs/dac-ta.md mục 10
// sẽ được thêm vào thư mục này (issue 4.1).
test("trang chủ mở được", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(/Quản lý Sân Thể thao/);
  await expect(page.getByText(/Cầu lông, Pickleball và Tennis tại/)).toHaveCSS(
    "color",
    "rgb(201, 221, 211)",
  );
});

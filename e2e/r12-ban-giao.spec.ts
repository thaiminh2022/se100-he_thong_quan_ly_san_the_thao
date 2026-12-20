import { expect, test } from "@playwright/test";
import { coDuLieuMau, dangNhapTaiKhoan, restGet } from "./helpers/local-supabase";

test.describe("R12 — Vá các điểm vênh phát hiện khi viết tài liệu bàn giao", () => {
  test.skip(!coDuLieuMau, "Cần Supabase local hoặc URL demo đã nạp dữ liệu mẫu.");

  test("G2: Khách hàng tìm được trang báo sự cố từ điều hướng", async ({ page, isMobile }) => {
    await dangNhapTaiKhoan(page, "khach02@test.local");
    await expect(page).toHaveURL(/\/$/);

    if (isMobile) {
      await page.getByRole("button", { name: /menu/i }).click();
    }
    await page
      .getByRole("link", { name: "Báo sự cố" })
      .and(page.locator(":visible"))
      .first()
      .click();
    await expect(page).toHaveURL(/\/su-co$/);
  });

  test("@local-destructive E1, E2: Quản lý vật tư bán F&B và cho thuê dụng cụ gắn vào lượt đặt đang chơi, không thấy thông tin khách", async ({
    page,
  }) => {
    const [khan] = await restGet<{ so_luong_kha_dung: number }>(
      "hang_hoa_dung_cu?ma_hang=eq.HH-03&select=so_luong_kha_dung",
    );
    const [bong] = await restGet<{ so_luong_kha_dung: number }>(
      "hang_hoa_dung_cu?ma_hang=eq.DC-06&select=so_luong_kha_dung",
    );

    await dangNhapTaiKhoan(page, "vattu@test.local");
    await expect(page).toHaveURL(/\/quan-ly/);
    await page.goto("/vat-tu/quay");

    const dong = page.getByTestId("luot-dat-LD-SEED-094");
    await expect(dong).toBeVisible();
    await expect(dong).toContainText("CL-09");
    // Không lộ họ tên, số điện thoại hay số tiền của khách (A2, N1).
    await expect(page.getByText("Nguyễn Văn An 01")).toHaveCount(0);
    await expect(page.getByText("0901000001")).toHaveCount(0);

    await dong.click();

    const fbForm = page.locator("form", { hasText: "Thêm vào hóa đơn" });
    const fbOption = await fbForm.locator("option", { hasText: "Khăn lạnh" }).getAttribute("value");
    await fbForm.locator("select").selectOption(fbOption!);
    await fbForm.locator('input[type="number"]').fill("2");
    await page.getByRole("button", { name: "Thêm vào hóa đơn" }).click();
    await expect(page.getByText(/Đã bán 2 .*Khăn lạnh.* cho lượt LD-SEED-094/)).toBeVisible();

    const thueForm = page.locator("form", { hasText: "Lập phiếu thuê" });
    const thueOption = await thueForm
      .locator("option", { hasText: "Ống bóng Tennis" })
      .getAttribute("value");
    await thueForm.locator("select").selectOption(thueOption!);
    await thueForm.locator('input[type="number"]').fill("1");
    await page.getByRole("button", { name: "Lập phiếu thuê" }).click();
    await expect(
      page.getByText(/Đã cho thuê 1 .*Ống bóng Tennis.* cho lượt LD-SEED-094/),
    ).toBeVisible();

    const [khanSau] = await restGet<{ so_luong_kha_dung: number }>(
      "hang_hoa_dung_cu?ma_hang=eq.HH-03&select=so_luong_kha_dung",
    );
    const [bongSau] = await restGet<{ so_luong_kha_dung: number }>(
      "hang_hoa_dung_cu?ma_hang=eq.DC-06&select=so_luong_kha_dung",
    );
    expect(khanSau!.so_luong_kha_dung).toBe(khan!.so_luong_kha_dung - 2);
    expect(bongSau!.so_luong_kha_dung).toBe(bong!.so_luong_kha_dung - 1);
  });

  test("A2, N1: Khách hàng không mở được quầy vật tư", async ({ page }) => {
    await dangNhapTaiKhoan(page, "khach02@test.local");
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/vat-tu/quay");
    await expect(page).toHaveURL(/\/khong-co-quyen|\/dang-nhap/);
  });
});

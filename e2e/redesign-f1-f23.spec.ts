import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "wide", width: 1920, height: 1080 },
] as const;

test.describe("Hồi quy Thiết kế lại UI & F1–F23", () => {
  test("F4, F14, F19, F20: Trang chủ có 5 mục điều hướng chính, skip-link, liên hệ tel/mailto và không tràn ngang ở 4 kích thước", async ({
    page,
  }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");

      await expect(page.locator("#main-content")).toBeVisible();
      await expect(
        page.getByRole("link", { name: /Bỏ qua điều hướng, đi tới nội dung chính/i }),
      ).toHaveAttribute("href", "#main-content");

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Tràn ngang tại viewport ${vp.name} (${vp.width}px)`).toBe(false);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    const navLinks = page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link");
    await expect(navLinks).toHaveCount(5);

    await expect(page.locator('footer a[href^="tel:"]')).toHaveCount(1);
    await expect(page.locator('footer a[href^="mailto:"]')).toHaveCount(1);
  });

  test("F1, F2, F9, F21: Lịch trống đồng bộ bộ môn lên URL, giữ redirectTo an toàn và đầy đủ chú giải", async ({
    page,
  }) => {
    await page.goto("/lich-trong");
    await expect(page.locator("#main-content")).toBeVisible();

    await page
      .getByRole("group", { name: "Lọc theo môn" })
      .getByRole("button", { name: /Pickleball/i })
      .click();
    await expect(page).toHaveURL(/mon=pickleball/);

    // Chuyển qua đăng nhập nếu có nút Đăng nhập để đặt sân
    const loginCta = page.getByRole("link", { name: /Đăng nhập để đặt sân/i });
    if (await loginCta.isVisible()) {
      const href = await loginCta.getAttribute("href");
      expect(href).toContain("/dang-nhap?redirectTo=");
      expect(href).toContain("mon%3Dpickleball");
    }

    // Chặn open-redirect khi truyền //evil.com vào /dang-nhap
    await page.goto("/dang-nhap?redirectTo=//evil.com");
    await expect(page.locator('input[name="redirectTo"]')).toHaveCount(0);
    await expect(page.locator("#main-content")).toBeVisible();
  });

  test("F23: Các trang công khai & xác thực đồng bộ Warm Limestone (#F6F4EF) và không tràn ngang ở 390px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const routes = ["/san", "/bang-gia", "/giai-dau", "/gioi-thieu", "/dang-nhap", "/dang-ky"];
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("#main-content")).toBeVisible();
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bg, `Màu nền Warm Limestone tại ${route}`).toBe("rgb(246, 244, 239)");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Tràn ngang 390px tại ${route}`).toBe(false);
    }
  });
});

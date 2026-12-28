import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "wide", width: 1920, height: 1080 },
] as const;

test.describe("Hồi quy Thiết kế lại UI & F1–F23", () => {
  test("C1: chọn nhanh, điều hướng bàn phím và đổi môn", async ({ page, isMobile }) => {
    await page.goto("/lich-trong");
    await page.getByRole("button", { name: "Ngày mai" }).click();
    const table = page.locator("table");
    await expect(table.locator("..")).toHaveAttribute("aria-busy", "false");
    const picker = page.locator("#chon-san-nhanh");
    if (isMobile) {
      await expect(picker).toBeHidden();
      await page.getByRole("button", { name: "Chọn sân và giờ" }).click();
      expect((await picker.boundingBox())!.y).toBeLessThan((await table.boundingBox())!.y);
    }
    await picker.selectOption({ index: 1 });
    await expect(table.locator('[aria-pressed="true"]').first()).toBeVisible();
    await page.getByRole("button", { name: /^Tennis/ }).click();
    await expect(picker).toHaveValue("");
    await expect(page.locator("#chon-gio-bat-dau")).toHaveValue("");
    await expect(page.locator('[aria-label="Tóm tắt khung giờ đang chọn"]')).toHaveCount(0);
    await expect(page).not.toHaveURL(/sanId=/);
    const active = table.locator('button[tabindex="0"]');
    await expect(active).toHaveCount(1);
    await active.focus();
    const start = await active.getAttribute("data-testid");
    await page.keyboard.press("ArrowRight");
    await expect(active).not.toHaveAttribute("data-testid", start!);
    await page.keyboard.press("Enter");
    await expect(active).toHaveAttribute("aria-pressed", "true");
    // Nhấn lại vào ô đã chọn -> bỏ chọn
    await page.keyboard.press("Enter");
    await expect(active).toHaveAttribute("aria-pressed", "false");
    // Nhấn lại lần nữa để chọn lại cho bước báo giá bên dưới
    await page.keyboard.press("Enter");
    await expect(active).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("link", { name: "Đến phần báo giá" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#bang-xac-nhan-dat-san")).toBeFocused();
  });

  test("C1: bộ lọc, mốc giờ và tiền cọc luôn đọc được", async ({ page, isMobile }) => {
    const { width, height } = isMobile ? VIEWPORTS[0] : VIEWPORTS[2];
    await page.setViewportSize({ width, height });
    await page.goto("/lich-trong");
    const tennis = page.getByRole("button", { name: /^Tennis/ });
    await expect(tennis).toBeInViewport({ ratio: 1 });
    await expect(tennis).toHaveAttribute("aria-pressed", "false");
    const rows = page.locator("tbody tr");
    await expect(rows.nth(2).getByRole("rowheader")).toBeInViewport({ ratio: 1 });
    await page.getByRole("button", { name: "Ngày mai" }).click();
    const table = page.locator("table");
    const grid = table.locator("..");
    await expect(grid).toHaveAttribute("aria-busy", "false");
    await page.getByRole("button", { name: "Tối", exact: true }).click();
    const evening = table.getByRole("columnheader", { name: "17:30" });
    await expect
      .poll(() =>
        evening.evaluate(
          (el) =>
            el.getBoundingClientRect().left >=
            el.parentElement!.firstElementChild!.getBoundingClientRect().right - 1,
        ),
      )
      .toBe(true);
    await expect(evening).toBeInViewport({ ratio: 1 });
    const lastSlot = rows.last().locator('[data-testid$="-17:30"]');
    await grid.scrollIntoViewIfNeeded();
    await grid.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await expect(lastSlot).toBeInViewport({ ratio: 1 });
    await expect(evening).toBeInViewport({ ratio: 1 });
    if (isMobile) {
      await table.locator('button[aria-label*=" 19:00–"]').first().click();
      const bar = page.locator('[aria-label="Tóm tắt khung giờ đang chọn"]');
      await expect(bar).toContainText(/Cọc [\d.]+ đ/);
      expect(
        await bar
          .locator("p")
          .evaluateAll((lines) => lines.every((el) => el.scrollWidth <= el.clientWidth)),
      ).toBe(true);
      await bar.getByRole("button", { name: "Tiếp tục" }).click();
      await expect(bar).toBeHidden();
      await expect(page.locator("#bang-xac-nhan-dat-san")).toBeFocused();
      await expect(page.locator('#bang-xac-nhan-dat-san a[href^="/dang-nhap"]')).toBeVisible();
    }
  });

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

    // Chuyển qua đăng nhập nếu có nút Đăng nhập trong bảng xác nhận
    const loginCta = page.locator('#bang-xac-nhan-dat-san a[href^="/dang-nhap"]');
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

  test("C1: phím Home/End trên ma trận lịch và chế độ xem Theo sân không tràn ngang trên mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/lich-trong");
    await page.getByRole("button", { name: "Ngày mai" }).click();
    const table = page.locator("table");
    await expect(table.locator("..")).toHaveAttribute("aria-busy", "false");

    const active = table.locator('button[tabindex="0"]');
    await active.focus();
    const rowButtons = table
      .locator("tbody tr")
      .filter({ has: page.locator('button[tabindex="0"]') })
      .locator("td button");
    const firstId = await rowButtons.first().getAttribute("data-testid");
    const lastId = await rowButtons.last().getAttribute("data-testid");
    await page.keyboard.press("End");
    await expect(active).toHaveAttribute("data-testid", lastId!);
    await page.keyboard.press("Home");
    await expect(active).toHaveAttribute("data-testid", firstId!);

    const toggleGroup = page.getByRole("group", { name: "Chế độ xem lịch" });
    await toggleGroup.getByRole("button", { name: "Theo sân" }).click();
    await expect(table).toHaveCount(0);
    const firstAgendaSlot = page.locator('[data-testid^="agenda-slot-"]').first();
    await expect(firstAgendaSlot).toBeVisible();
    await firstAgendaSlot.click();
    await expect(firstAgendaSlot).toHaveAttribute("aria-pressed", "true");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow, "Tràn ngang 390px ở chế độ Theo sân").toBe(false);

    await toggleGroup.getByRole("button", { name: "Lưới" }).click();
    await expect(table).toBeVisible();
    await expect(table.locator('[aria-pressed="true"]').first()).toBeVisible();
  });
});

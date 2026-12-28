import { expect, test, type Page } from "@playwright/test";
import { coDuLieuMau, restGet } from "./helpers/local-supabase";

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
  test.skip(!coDuLieuMau, "Cần Supabase local hoặc URL demo đã nạp dữ liệu mẫu.");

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

  test("@local-destructive F6, I4–I7: Kế toán xem được Công nợ khách cố định, Báo cáo nâng cao và nhập chi phí I6", async ({
    page,
  }, testInfo) => {
    const moTaChiPhi = `Chi phí điện nước E2E ${testInfo.project.name} ${Date.now()}`;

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
    await expect(page.getByText(/Tỷ lệ vắng mặt/i)).toBeVisible();
    await expect(page.getByText(/Hàng dưới ngưỡng & Dụng cụ hư\/mất/i)).toBeVisible();
    await expect(page.getByText(/Tình trạng dụng cụ cho thuê:/i)).toBeVisible();
    await expect(page.getByText(/Doanh thu vs Chi phí bảo trì, điện nước/i)).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Báo cáo sự cố & Khiếu nại \/ Đánh giá/i }),
    ).toBeVisible();
    await expect(page.getByText(/Sự cố theo mức độ/i)).toBeVisible();
    await expect(page.getByText(/Sự cố theo trạng thái/i)).toBeVisible();
    await expect(page.getByText(/Xử lý khiếu nại & Đánh giá/i)).toBeVisible();

    await page.locator("#chi-phi-loai").selectOption("dien_nuoc");
    await page.locator("#chi-phi-so-tien").fill("120000");
    await page.locator("#chi-phi-mo-ta").fill(moTaChiPhi);
    await page.getByRole("button", { name: "Nhập chi phí vận hành" }).click();
    await expect(page.getByRole("status")).toContainText("Đã ghi nhận chi phí vận hành.");

    await kiemTraKhongTranNgang(page);
  });

  test("@local-destructive C7, G6, F2, H2: Chủ trung tâm truy cập Lịch lặp lại, Bảo trì (tạo, chặn trùng, hủy), Khuyến mãi và Giải đấu", async ({
    page,
  }, testInfo) => {
    const ngayBaoTri = testInfo.project.name.includes("mobile") ? "2027-06-16" : "2027-06-15";
    const moTaBaoTri = `Bảo trì đèn E2E ${testInfo.project.name} ${Date.now()}`;

    await dangNhapTaiKhoan(page, "chutrungtam@test.local");
    await page.waitForURL(/\/quan-ly/);

    await page.goto("/le-tan/lich-lap-lai");
    await expect(page.getByRole("heading", { name: /Đặt lịch lặp lại/i })).toBeVisible();

    await page.goto("/quan-ly/bao-tri", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Lịch bảo trì sân định kỳ/i })).toBeVisible();
    await expect(page.locator("#bt-ngay")).toBeVisible();

    await page.locator("#bt-ngay").fill(ngayBaoTri);
    await expect(page.locator("#bt-ngay")).toHaveValue(ngayBaoTri);
    await page.locator("#bt-bd").fill("08:00");
    await page.locator("#bt-kt").fill("09:00");
    await page.locator("#bt-mota").fill(moTaBaoTri);
    await page.locator("#bt-lap").fill("1");
    await page.locator("#bt-chiphi").fill("50000");
    await page.getByRole("button", { name: "Lên lịch bảo trì" }).click();
    await expect(page.getByRole("status")).toContainText(/Đã tạo 1 lịch bảo trì định kỳ/i);

    const dongBaoTri = page.locator("tr", { hasText: moTaBaoTri });
    await expect(dongBaoTri).toBeVisible();

    // Tạo trùng khung giờ bảo trì vừa đặt -> phải bị chặn
    await page.locator("#bt-ngay").fill(ngayBaoTri);
    await expect(page.locator("#bt-ngay")).toHaveValue(ngayBaoTri);
    await page.locator("#bt-bd").fill("08:00");
    await page.locator("#bt-kt").fill("09:00");
    await page.locator("#bt-mota").fill(`${moTaBaoTri} trùng`);
    await page.getByRole("button", { name: "Lên lịch bảo trì" }).click();
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toBeVisible();

    // Dọn dẹp lịch bảo trì vừa tạo (qua popup xác nhận)
    await dongBaoTri.getByRole("button", { name: "Hủy" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Xác nhận hủy" }).click();
    await expect(dongBaoTri).toContainText("Đã hủy");

    await page.goto("/quan-ly/khuyen-mai");
    await expect(page.getByRole("heading", { name: /Quản lý Voucher/i })).toBeVisible();

    await page.goto("/quan-ly/giai-dau");
    await expect(page.getByRole("heading", { name: /Quản lý Giải đấu/i })).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });

  test("@local-destructive G5, A2: Thông báo Realtime cho lễ tân khi có ticket mới, giao & hoàn thành nhiệm vụ vệ sinh, và chặn /ke-toan", async ({
    page,
    browser,
  }, testInfo) => {
    const suffix = `${testInfo.project.name}-${Date.now().toString().slice(-5)}`;
    const moTaSuCo = `Đèn mờ khu G5 ${suffix}`;
    const chiThiVeSinh = `Quét dọn sân G5 ${suffix}`;

    const contextLeTan = await browser.newContext();
    const pageLeTan = await contextLeTan.newPage();

    try {
      // Lễ tân đăng nhập và mở /ve-sinh (PortalShell gắn sẵn chuông ThongBaoNoiBoBell Realtime)
      await dangNhapTaiKhoan(pageLeTan, "letan@test.local");
      await pageLeTan.waitForURL(/\/quan-ly/);

      // Nhân viên vệ sinh đăng nhập tạo ticket sự cố (không khóa sân) -> lễ tân nhận Realtime
      await dangNhapTaiKhoan(page, "vesinh@test.local");
      await page.waitForURL(/\/quan-ly/);

      await page.goto("/su-co");
      await page.locator("#viTriSuCo").fill("Góc sân A");
      await page.getByLabel(/Chuyển sân sang Bảo trì/i).uncheck();
      await page.locator("#moTaSuCo").fill(moTaSuCo);
      await page.getByRole("button", { name: "Gửi ticket sự cố" }).click();
      await expect(page.getByText(/Đã tạo ticket SC-/i)).toBeVisible();

      // Chuông thông báo của lễ tân cập nhật Realtime
      await pageLeTan.getByRole("button", { name: "Thông báo nội bộ" }).click();
      await expect(pageLeTan.getByText(moTaSuCo)).toBeVisible({ timeout: 15_000 });

      // Lễ tân giao nhiệm vụ vệ sinh cho nhân viên vệ sinh
      await pageLeTan.goto("/ve-sinh");
      await pageLeTan.getByPlaceholder("Nội dung nhiệm vụ vệ sinh…").fill(chiThiVeSinh);
      await pageLeTan.getByRole("button", { name: "Giao nhiệm vụ" }).click();
      await expect(pageLeTan.getByRole("status")).toContainText(/Đã giao nhiệm vụ vệ sinh/i);
    } finally {
      await contextLeTan.close();
    }

    // Nhân viên vệ sinh xem lịch sân, nhận chỉ thị và cập nhật trạng thái
    await page.goto("/ve-sinh");
    await expect(
      page.getByRole("heading", { name: /Lịch vệ sinh và tình trạng sân/i }),
    ).toBeVisible();
    await expect(page.getByText(/Trạng thái các sân/i)).toBeVisible();
    await expect(page.getByText(/Khung giờ sân đang có lịch/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Nhiệm vụ vệ sinh/i })).toBeVisible();

    const dongNhiemVu = page
      .getByTestId("nhiem-vu-ve-sinh-item")
      .filter({ hasText: chiThiVeSinh })
      .first();
    await expect(dongNhiemVu).toBeVisible();
    await dongNhiemVu.getByRole("button", { name: "Bắt đầu làm" }).click();
    await expect(dongNhiemVu).toContainText("Đang thực hiện");
    await dongNhiemVu.getByRole("button", { name: "Hoàn thành" }).click();
    await expect(dongNhiemVu).toContainText("Hoàn thành");

    await page.goto("/ke-toan");
    await expect(page).toHaveURL(/\/khong-co-quyen/);
  });

  test("@local-destructive G2: Ticket khách báo chờ Lễ tân xác nhận rồi mới chuyển sân Bảo trì", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(90_000);
    const maSan = "TN-04";
    const moTa = `Khách báo lưới rách ${testInfo.project.name} ${Date.now()}`;
    const [san] = await restGet<{ id: string }>(`san?ma_san=eq.${maSan}&select=id`);
    expect(san, `Thiếu sân ${maSan} trong seed`).toBeTruthy();
    const trangThaiSan = async () =>
      (await restGet<{ trang_thai: string }>(`san?ma_san=eq.${maSan}&select=trang_thai`))[0]
        ?.trang_thai;

    await dangNhapTaiKhoan(page, "khach01@test.local");
    await page.waitForURL(/\/$/);
    await page.goto("/su-co");
    await expect(page.getByLabel(/Chuyển sân sang Bảo trì/i)).toHaveCount(0);
    await page.locator("#sanSuCo").selectOption(san!.id);
    await page.locator("#viTriSuCo").fill("Lưới giữa");
    await page.locator("#moTaSuCo").fill(moTa);
    await page.getByRole("button", { name: "Gửi ticket sự cố" }).click();
    await expect(
      page.getByText(/Lễ tân sẽ kiểm tra và xác nhận trước khi sân/i).last(),
    ).toBeVisible();
    expect(await trangThaiSan()).toBe("trong");

    const ctxLeTan = await browser.newContext();
    const leTan = await ctxLeTan.newPage();
    try {
      await dangNhapTaiKhoan(leTan, "letan@test.local");
      await leTan.waitForURL(/\/quan-ly/);
      await leTan.goto("/su-co");
      const dong = leTan.getByRole("row").filter({ hasText: moTa });
      await expect(dong.getByText("Chờ xác nhận chặn sân")).toBeVisible();
      await dong.getByRole("button", { name: "Xác nhận & chặn sân" }).click();
      await expect(leTan.getByText(/Đã xác nhận ticket, sân chuyển sang Bảo trì/i)).toBeVisible();
      await expect.poll(trangThaiSan).toBe("bao_tri");

      await leTan
        .getByRole("row")
        .filter({ hasText: moTa })
        .getByRole("button", { name: "Đã khắc phục" })
        .click();
      await expect.poll(trangThaiSan).toBe("trong");
    } finally {
      await ctxLeTan.close();
    }
  });
});

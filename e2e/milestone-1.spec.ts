import { expect, test, type Page } from "@playwright/test";
import { coDuLieuMau, damBaoLeTanDaMoCa, restDelete } from "./helpers/local-supabase";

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

test.describe("Nhóm 1 — Kiểm thử công khai, bảo mật webhook và RBAC máy chủ", () => {
  test("A4, W4, W6: Các trang giới thiệu, sân, bảng giá, quy định, pháp lý hiển thị đúng và không tràn ngang", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const publicRoutes: readonly {
      readonly path: string;
      readonly heading?: RegExp;
      readonly bodyText?: RegExp;
    }[] = [
      { path: "/", heading: /Tìm sân trống/i },
      { path: "/gioi-thieu", heading: /Trung tâm Thể thao Đa sân Fastfield/i },
      { path: "/san", heading: /Danh sách sân thể thao/i },
      { path: "/bang-gia", heading: /Bảng giá thuê sân theo khung giờ/i },
      { path: "/quy-dinh", heading: /Quy định trung tâm & Đặt sân/i },
      { path: "/chinh-sach-bao-mat", bodyText: /91\/2025\/QH15/ },
      { path: "/dieu-khoan", bodyText: /v1\.0-2026-12-01/ },
      { path: "/khong-co-quyen", heading: /Bạn không có quyền truy cập trang này/i },
    ];

    for (const route of publicRoutes) {
      const response = await page.goto(route.path);
      expect(response?.status(), `Route ${route.path} phải trả 2xx`).toBeLessThan(400);
      if (route.heading) {
        await expect(page.getByRole("heading", { name: route.heading }).first()).toBeVisible();
      }
      if (route.bodyText) {
        await expect(page.locator("body")).toContainText(route.bodyText);
      }
      await kiemTraKhongTranNgang(page);
    }
  });

  test("A4, N9, W6: Trang đăng nhập, đăng ký (checkbox điều khoản) và /lich-trong hiển thị đúng, không tràn ngang", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const loginRes = await page.goto("/dang-nhap");
    expect(loginRes?.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: /Đăng nhập/i }).first()).toBeVisible();
    await kiemTraKhongTranNgang(page);

    // Kiểm tra /dang-ky có checkbox xác nhận điều khoản (N9)
    const signupRes = await page.goto("/dang-ky");
    expect(signupRes?.status()).toBeLessThan(400);
    await expect(page.locator("#dong_y_dieu_khoan")).toBeVisible();
    await expect(page.locator("#dong_y_dieu_khoan")).toHaveAttribute("required", "");
    await kiemTraKhongTranNgang(page);

    // Kiểm tra /lich-trong hiển thị lưới & bộ lọc
    const gridRes = await page.goto("/lich-trong");
    expect(gridRes?.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: /^Đặt sân$/i })).toBeVisible();

    const boLocMon = page.getByRole("group", { name: "Lọc theo môn" });
    const fallbackBanner = page.getByText(/Chưa thể tải lịch sân/i);
    if (isLocalSupabase) {
      await expect(boLocMon).toBeVisible();
      await expect(boLocMon.getByRole("button", { name: /Tất cả/i })).toBeVisible();
      await expect(boLocMon.getByRole("button", { name: /Cầu lông/i })).toBeVisible();
      await expect(page.locator("table")).toBeVisible();
    } else {
      await expect(boLocMon.or(fallbackBanner)).toBeVisible();
    }
    await kiemTraKhongTranNgang(page);
  });

  test("N3, D1: Webhook thanh toán từ chối (401) khi thiếu hoặc sai x-webhook-signature", async ({
    request,
  }) => {
    const payload = {
      ma_giao_dich: "GD-TEST-UNAUTH-01",
      ma_dat: "LD-20261213-TEST01",
      so_tien: 100000,
      ket_qua: "thanh_cong",
    };

    const resMissing = await request.post("/api/thanh-toan/webhook", {
      data: payload,
    });
    expect(resMissing.status()).toBe(401);
    const bodyMissing = (await resMissing.json()) as { ma_loi?: string };
    expect(bodyMissing.ma_loi).toBe("CHU_KY_KHONG_HOP_LE");

    const resInvalid = await request.post("/api/thanh-toan/webhook", {
      headers: {
        "x-webhook-signature": "sha256=deadbeefdeadbeefdeadbeefdeadbeef",
      },
      data: payload,
    });
    expect(resInvalid.status()).toBe(401);
    const bodyInvalid = (await resInvalid.json()) as { ma_loi?: string };
    expect(bodyInvalid.ma_loi).toBe("CHU_KY_KHONG_HOP_LE");
  });

  test("N1, T12: Chưa đăng nhập truy cập route nội bộ bị chuyển hướng về /dang-nhap", async ({
    page,
  }) => {
    const protectedRoutes = [
      "/quan-ly",
      "/quan-ly/san",
      "/ke-toan",
      "/vat-tu",
      "/ve-sinh",
      "/le-tan/dat-ho",
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page, `Route ${route} phải chuyển về /dang-nhap`).toHaveURL(/\/dang-nhap/);
    }
  });
});

test.describe("Nhóm 2 — Luồng tích hợp đầy đủ trên Supabase local", () => {
  test.describe.configure({ mode: "serial" });
  test.skip(!coDuLieuMau, "Cần Supabase local hoặc URL demo đã nạp dữ liệu mẫu.");

  test("C3: tải lại lịch trước khi đặt hộ khách vãng lai", async ({ page }) => {
    await dangNhapTaiKhoan(page, "letan@test.local");
    await expect(page).toHaveURL(/\/quan-ly/);
    await page.goto("/le-tan/dat-ho");
    const holds = "**/rest/v1/lich_giu_cho**";
    await page.route(holds, (route) =>
      route.fulfill({ status: 403, json: { message: "Lỗi tải lịch" } }),
    );
    await page.getByRole("button", { name: "Ngày mai" }).click();
    const retry = page.getByRole("button", { name: "Thử tải lại" });
    await expect(retry).toBeVisible();
    await expect(page.locator("table")).toHaveCount(0);
    await expect(page.locator("#chon-san-nhanh")).toHaveCount(0);
    await page.unroute(holds);
    await retry.click();
    await expect(page.locator('[aria-busy="false"] table')).toBeVisible();
    await expect(page.locator("#khach-vang-lai-ten")).toHaveCount(0);
    await page.locator("tbody button").first().click();
    await expect(page.locator("#khach-vang-lai-ten")).toBeVisible();
    await expect(page.locator("#khach-vang-lai-sdt")).toBeVisible();
    await kiemTraKhongTranNgang(page);
  });

  test("A1, A2, T12: Lễ tân đăng nhập thấy menu đúng vai trò và bị chặn tại /ke-toan, /quan-ly/san", async ({
    page,
  }) => {
    await dangNhapTaiKhoan(page, "letan@test.local");
    await expect(page).toHaveURL(/\/quan-ly/);

    await expect(page.getByRole("link", { name: /Đặt sân tại quầy/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Kế toán & doanh thu/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Quản lý sân/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Nhân viên & phân quyền/i })).toHaveCount(0);

    await page.goto("/ke-toan");
    await expect(page).toHaveURL(/\/khong-co-quyen/);
    await expect(page.getByText(/Bạn không có quyền truy cập trang này/i)).toBeVisible();

    await page.goto("/quan-ly/san");
    await expect(page).toHaveURL(/\/khong-co-quyen/);
  });

  test("@local-destructive A3: Chủ trung tâm thu hồi quyền nhân viên, nhân viên bị thu hồi không thể đăng nhập", async ({
    page,
    browser,
  }, testInfo) => {
    const suffix = `${testInfo.project.name}-${Date.now().toString().slice(-5)}`;
    const maNv = `NV-E2E-${suffix.toUpperCase()}`;
    const tenDangNhap = `e2env_${suffix.toLowerCase()}`;
    const emailNv = `${tenDangNhap}@test.local`;

    await dangNhapTaiKhoan(page, "chutrungtam@test.local");
    await expect(page).toHaveURL(/\/quan-ly/);

    await page.goto("/quan-ly/nhan-vien");
    await page.locator("#ma_nhan_vien").fill(maNv);
    await page.locator("#ho_ten").fill(`Nhân viên Kiểm thử ${suffix}`);
    await page.locator("#so_dien_thoai").fill("0909888777");
    await page.locator("#cccd").fill("079099001122");
    await page.locator("#ten_dang_nhap").fill(tenDangNhap);
    await page.locator("#nv_email").fill(emailNv);
    await page.locator("#nv_password").fill(MAT_KHAU_MAU);
    await page.locator("#vai_tro").selectOption("le_tan");
    await page.getByRole("button", { name: "Tạo nhân viên" }).click();

    await expect(page.getByRole("status")).toContainText(maNv);

    const row = page.locator("tr", { hasText: maNv });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Thu hồi quyền" }).click();
    await row.getByRole("button", { name: "Xác nhận thu hồi" }).click();
    await expect(row).toContainText("Đã thu hồi");

    // Kiểm tra ở context mới rằng nhân viên đã thu hồi không thể đăng nhập
    const revokedContext = await browser.newContext();
    const revokedPage = await revokedContext.newPage();
    try {
      await dangNhapTaiKhoan(revokedPage, emailNv);
      await expect(revokedPage).toHaveURL(/\/dang-nhap/);
      await expect(
        revokedPage.locator('[role="alert"]:not(#__next-route-announcer__)'),
      ).toContainText(/Tài khoản nhân viên đã bị thu hồi quyền/i);
    } finally {
      await revokedContext.close();
    }
  });

  test("@local-destructive B1–B3, T4, T14: Chủ trung tâm quản lý sân (bảo trì), bảng giá và giờ mở cửa", async ({
    page,
  }, testInfo) => {
    const suffix = `${testInfo.project.name.includes("mobile") ? "M" : "D"}${Date.now().toString().slice(-4)}`;
    const maSanMoi = `CL-E2E-${suffix}`;
    const maGiaMoi = `BG-E2E-${suffix}`;

    try {
      await dangNhapTaiKhoan(page, "chutrungtam@test.local");
      await expect(page).toHaveURL(/\/quan-ly/);

      // B1: Thêm sân mới và chuyển trạng thái sang bảo trì
      await page.goto("/quan-ly/san");
      await page.locator("#ma_san").fill(maSanMoi);
      await page.locator("#ten_san").fill(`Sân Kiểm thử ${suffix}`);
      await page.locator("#vi_tri").fill("Nhà A - Khu E2E");
      await page.getByRole("button", { name: "Thêm sân" }).click();
      await expect(page.getByRole("status")).toContainText(maSanMoi);

      const sanRow = page.locator("tr", { hasText: maSanMoi });
      await sanRow.locator('select[name="trang_thai"]').selectOption("bao_tri");
      await sanRow.getByRole("button", { name: "Đổi trạng thái" }).click();
      await expect(sanRow).toContainText("Bảo trì");

      // B2 / T14: Kiểm tra trang bảng giá tạo quy tắc khung giờ không chồng (22:00-23:00)
      await page.goto("/quan-ly/bang-gia");
      await page.locator("#ma_bang_gia").fill(maGiaMoi);
      await page.locator("#bg_loai_mon").selectOption("cau_long");
      await page.locator("#bg_loai_ngay").selectOption("thuong");
      await page.locator("#don_gia_gio").fill("140000");
      await page.locator("#tu_gio").selectOption("22:00");
      await page.locator("#den_gio").selectOption("23:00");
      const namHieuLuc = testInfo.project.name.includes("mobile") ? "2028-01-01" : "2027-01-01";
      const namHetHan = testInfo.project.name.includes("mobile") ? "2028-12-31" : "2027-12-31";
      await page.locator("#hieu_luc_tu").fill(namHieuLuc);
      await page.locator("#het_han_tu").fill(namHetHan);
      await page.getByRole("button", { name: "Thêm quy tắc giá" }).click();
      await expect(page.getByRole("status")).toContainText(maGiaMoi);

      // Dọn dẹp quy tắc giá vừa thêm để tránh nhiễu lần chạy sau
      const giaRow = page.locator("tr", { hasText: maGiaMoi });
      await giaRow.getByRole("button", { name: "Xóa" }).click();

      // B3 / T4: Kiểm tra trang giờ mở cửa hiển thị cấu hình theo thứ
      await page.goto("/quan-ly/gio-mo-cua");
      await expect(page.getByRole("heading", { name: /Cấu hình giờ mở cửa/i })).toBeVisible();
      await expect(page.locator("table")).toContainText("06:00 – 22:00");
    } finally {
      // restDelete từ chối chạy khi không phải Supabase local hoặc có PLAYWRIGHT_BASE_URL.
      await restDelete(`san?ma_san=eq.${encodeURIComponent(maSanMoi)}`);
    }
  });

  test("@local-destructive C1, C2, T1, D1, N3, T7, C3, N4, T3: Đặt sân online, Realtime, thanh toán thử nghiệm idempotent và xung đột tại quầy", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSanChinh = isMobile ? "CL-04" : "CL-02";
    const maSanRealtime = isMobile ? "CL-05" : "CL-03";
    const gioSlotChinh = isMobile ? "15:00" : "13:00";
    const gioSlotRealtime = isMobile ? "11:00" : "09:00";

    // Mở context thứ 2 (khách hàng 2 kiểm thử Realtime) và context thứ 3 (lễ tân mô phỏng xung đột đồng thời T3)
    const contextKhach2 = await browser.newContext();
    const pageKhach2 = await contextKhach2.newPage();
    const contextLeTan = await browser.newContext();
    const pageLeTan = await contextLeTan.newPage();

    let maDatChinh = "";

    try {
      // Lễ tân chuẩn bị sẵn biểu mẫu đặt hộ vào đúng slot đang trống (mô phỏng 2 phiên cùng chọn 1 slot - T3/N4)
      await damBaoLeTanDaMoCa();
      await dangNhapTaiKhoan(pageLeTan, "letan@test.local");
      await expect(pageLeTan).toHaveURL(/\/quan-ly/);
      await pageLeTan.goto("/le-tan/dat-ho");
      await pageLeTan.getByRole("button", { name: "Ngày mai" }).click();

      const sanOptionValue = await pageLeTan
        .locator("#chon-san-nhanh option", { hasText: maSanChinh })
        .getAttribute("value");
      expect(sanOptionValue).toBeTruthy();
      if (await pageLeTan.locator("#chon-san-nhanh").isHidden())
        await pageLeTan.getByRole("button", { name: "Chọn sân và giờ" }).click();
      await pageLeTan.locator("#chon-san-nhanh").selectOption(sanOptionValue!);

      const gioPhut = String(
        Number.parseInt(gioSlotChinh.split(":")[0]!, 10) * 60 +
          Number.parseInt(gioSlotChinh.split(":")[1]!, 10),
      );
      await pageLeTan.locator("#chon-gio-bat-dau").selectOption(gioPhut);
      await pageLeTan.locator("#chon-thoi-luong").selectOption("60");
      await pageLeTan.locator("#khach-vang-lai-ten").fill("Khách Vãng Lai Kiểm Thử");
      await pageLeTan.getByRole("checkbox").check();

      // Khách 1 vào /lich-trong và chuyển sang Ngày mai để luôn có slot tương lai hợp lệ
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);
      await page.goto("/lich-trong");
      await page.getByRole("button", { name: "Ngày mai" }).click();
      await expect(page.locator('[data-realtime-status="da_ket_noi"]')).toBeAttached({
        timeout: 15_000,
      });

      // Khách 2 đặt một slot khác; Khách 1 thấy ô chuyển sang Đang giữ chỗ qua Realtime
      await dangNhapTaiKhoan(pageKhach2, "khach02@test.local");
      await expect(pageKhach2).toHaveURL(/\/$/);
      await pageKhach2.goto("/lich-trong");
      await pageKhach2.getByRole("button", { name: "Ngày mai" }).click();

      await expect(pageKhach2.locator('[data-realtime-status="da_ket_noi"]')).toBeAttached({
        timeout: 15_000,
      });
      const slotRealtimeKhach2 = pageKhach2.getByTestId(`slot-${maSanRealtime}-${gioSlotRealtime}`);
      await expect(slotRealtimeKhach2).toHaveAttribute("data-trang-thai", "trong");
      await slotRealtimeKhach2.click();
      await expect(slotRealtimeKhach2).toHaveAttribute("aria-pressed", "true");
      await pageKhach2.getByRole("checkbox").check();
      await pageKhach2.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
      await expect(pageKhach2).toHaveURL(/\/dat-san\/LD-/);

      const slotRealtimeKhach1 = page.getByTestId(`slot-${maSanRealtime}-${gioSlotRealtime}`);
      await expect(slotRealtimeKhach1).toHaveAttribute("data-trang-thai", "dang_giu_cho", {
        timeout: 15_000,
      });

      // C2, T1, N9: Khách 1 đặt khung giờ chính trên maSanChinh
      const slotChinh = page.getByTestId(`slot-${maSanChinh}-${gioSlotChinh}`);
      await expect(slotChinh).toHaveAttribute("data-trang-thai", "trong");
      await slotChinh.click();

      // Kiểm tra hiển thị giá, cọc 30% và chính sách hủy trước khi xác nhận
      await expect(page.getByText(/Tiền sân dự kiến/i)).toBeVisible();
      await expect(page.getByText(/Cọc tối thiểu \(30%\)/i)).toBeVisible();
      await expect(page.getByText(/Chính sách hủy & hoàn cọc/i)).toBeVisible();

      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();

      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDatChinh = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");
      expect(maDatChinh).toMatch(/^LD-/);

      // Kiểm tra trang chi tiết lượt đặt: đếm ngược 10 phút, cho_coc + chua_thu
      await expect(page.getByTestId("hold-countdown")).toBeVisible();
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Chờ cọc");
      await expect(page.getByTestId("trang-thai-thanh-toan")).toContainText("Chưa thu");

      // D1, N3, T7: Thanh toán thử nghiệm & gửi lại webhook cùng mã (idempotent)
      await page.getByRole("link", { name: /Thanh toán cọc \(Thanh toán thử nghiệm\)/i }).click();
      await expect(page).toHaveURL(/\/thanh-toan\/gia-lap\?maDat=/);
      await expect(page.getByText("Thanh toán thử nghiệm").first()).toBeVisible();

      await page.getByRole("button", { name: "Thanh toán thành công" }).click();
      await expect(page.getByRole("status")).toContainText("Đã xác nhận");
      await expect(page.getByText("Lượt đặt: Đã xác nhận", { exact: true })).toBeVisible();
      await expect(page.getByText("Thanh toán: Đã thu cọc", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Thanh toán thành công" })).toHaveCount(0);

      const lichSuGiaoDichHeading = page.getByRole("heading", {
        name: /Lịch sử giao dịch của lượt đặt/i,
      });
      await expect(lichSuGiaoDichHeading).toHaveText("Lịch sử giao dịch của lượt đặt (1)");

      await page.getByRole("button", { name: /Gửi lại webhook cùng mã/i }).click();
      await expect(page.getByRole("status")).toContainText(/không ghi tiền lần 2/i);
      await expect(lichSuGiaoDichHeading).toHaveText("Lịch sử giao dịch của lượt đặt (1)");
      await page.getByRole("link", { name: /Về chi tiết lượt đặt/ }).click();
      await expect(page.getByTestId("trang-thai-thanh-toan")).toContainText("Đã thu cọc");
      await expect(page.getByRole("link", { name: /Thanh toán cọc/ })).toHaveCount(0);
      const cancel = page.getByRole("button", { name: "Hủy lượt đặt" });
      await cancel.scrollIntoViewIfNeeded();
      await expect(cancel).toBeInViewport({ ratio: 1 });

      // C3, N4, T3: Lễ tân gửi yêu cầu đặt hộ vào đúng khung giờ đã xác nhận -> nhận XUNG_DOT + gợi ý
      await pageLeTan.getByRole("button", { name: "Tạo lượt đặt tại quầy" }).click();

      const alert = pageLeTan.locator('[role="alert"]:not(#__next-route-announcer__)');
      await expect(alert).toBeVisible();
      await expect(alert).toContainText(/đã có người đặt hoặc đang giữ chỗ/i);
      await expect(alert).toContainText(/Gợi ý sân hoặc khung giờ trống thay thế/i);
    } finally {
      await contextKhach2.close();
      await contextLeTan.close();
    }
  });
});

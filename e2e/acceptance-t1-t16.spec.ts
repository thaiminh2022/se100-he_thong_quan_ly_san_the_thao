import { expect, test } from "@playwright/test";
import {
  damBaoLeTanDaMoCa,
  dangNhapTaiKhoan,
  datSanVaThanhToanCocUI,
  isLocalSupabase,
  layNgayThuongTuongLaiVN,
  layNgayVN,
  restDelete,
  restGet,
  restPatch,
  restPost,
  rpcCall,
} from "./helpers/local-supabase";

async function giaiPhongLuotDatTest(maDatList: readonly string[]) {
  for (const maDat of maDatList) {
    if (!maDat) continue;
    const rows = await restGet<{ id: string }>(
      `luot_dat?ma_dat=eq.${encodeURIComponent(maDat)}&select=id`,
    );
    const id = rows[0]?.id;
    if (!id) continue;
    await restDelete(`lich_giu_cho?id=eq.${id}`);
    await restPatch(`luot_dat?id=eq.${id}`, { trang_thai: "da_huy" });
  }
}

async function chonSlotTrenLich(page: import("@playwright/test").Page, maSan: string, gio: string) {
  await expect(page.locator('[data-realtime-status="da_ket_noi"]')).toBeAttached({
    timeout: 15_000,
  });
  const slot = page.getByTestId(`slot-${maSan}-${gio}`);
  await expect(slot).toHaveAttribute("data-trang-thai", "trong", { timeout: 15_000 });
  await slot.click();
  await expect(slot).toHaveAttribute("aria-pressed", "true");
}

test.describe.configure({ mode: "serial" });

test.describe("Nghiệm thu Đặc tả P0 (T2, T4, T5, T6, T8, T10, T11, T13, T14)", () => {
  test.skip(!isLocalSupabase, "Yêu cầu Supabase local đang chạy.");

  test("@local-destructive T2: Đặt giữ chỗ quá 10 phút không trả cọc tự Hết hạn và giải phóng slot (C5)", async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "CL-06";
    const ngay = layNgayVN(isMobile ? 12 : 2);
    let maDat = "";

    try {
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);

      await page.goto(`/lich-trong?ngay=${ngay}`);
      const slot = page.getByTestId(`slot-${maSan}-07:00`);
      await expect(slot).toHaveAttribute("data-trang-thai", "trong");
      await slot.click();
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();

      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDat = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Chờ cọc");
      await expect(page.getByTestId("hold-countdown")).toBeVisible();

      await page.goto(`/lich-trong?ngay=${ngay}`);
      await expect(page.getByTestId(`slot-${maSan}-07:00`)).toHaveAttribute(
        "data-trang-thai",
        "dang_giu_cho",
      );

      // Giả lập quá hạn 10 phút bằng cách lùi het_han_giu_cho về quá khứ và chạy job hết hạn
      const hetHanMoi = new Date(Date.now() - 2 * 60_000).toISOString();
      const ldRows = await restGet<{ id: string }>(
        `luot_dat?ma_dat=eq.${encodeURIComponent(maDat)}&select=id`,
      );
      const luotDatId = ldRows[0]!.id;
      await restPatch(`luot_dat?id=eq.${luotDatId}`, { het_han_giu_cho: hetHanMoi });
      await restPatch(`lich_giu_cho?id=eq.${luotDatId}`, { het_han_giu_cho: hetHanMoi });

      await rpcCall("xu_ly_het_han_giu_cho");

      await page.goto(`/dat-san/${encodeURIComponent(maDat)}`);
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Hết hạn");

      await page.goto(`/lich-trong?ngay=${ngay}`);
      await expect(page.getByTestId(`slot-${maSan}-07:00`)).toHaveAttribute(
        "data-trang-thai",
        "trong",
      );
    } finally {
      await giaiPhongLuotDatTest([maDat]);
    }
  });

  test("@local-destructive T4: Đặt hoặc dời lịch ngoài giờ mở cửa và giờ bắt đầu >= giờ kết thúc bị từ chối kèm lý do (B3)", async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "CL-07";
    const ngay = layNgayVN(isMobile ? 12 : 2);
    let maDat = "";

    try {
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);

      // Tạo lượt đặt hợp lệ 21:00 - 22:00 (sát giờ đóng cửa 22:00)
      await page.goto(`/lich-trong?ngay=${ngay}`);
      await expect(page.locator('[data-realtime-status="da_ket_noi"]')).toBeAttached({
        timeout: 15_000,
      });
      const slot = page.getByTestId(`slot-${maSan}-21:00`);
      await expect(slot).toHaveAttribute("data-trang-thai", "trong");
      await slot.click();
      await expect(slot).toHaveAttribute("aria-pressed", "true");
      if (await page.locator("#chon-thoi-luong").isHidden())
        await page.getByRole("button", { name: "Chọn sân và giờ" }).click();
      await page.locator("#chon-thoi-luong").selectOption("60");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDat = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");

      await page.getByRole("link", { name: /Thanh toán cọc \(Thanh toán thử nghiệm\)/i }).click();
      await page.getByRole("button", { name: "Thanh toán thành công" }).click();
      await expect(page.getByText("Lượt đặt: Đã xác nhận", { exact: true })).toBeVisible();
      await page.getByRole("link", { name: /← Về chi tiết lượt đặt/i }).click();

      // 1) Dời lịch với giờ bắt đầu >= giờ kết thúc (10:00 -> 09:00) -> bị từ chối kèm lý do
      await page.locator("#tuPhutMoi").selectOption(String(10 * 60));
      await page.locator("#denPhutMoi").selectOption(String(9 * 60));
      await page.getByRole("button", { name: "Xác nhận dời lịch" }).click();
      await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText(
        /Giờ kết thúc mới phải lớn hơn giờ bắt đầu mới/i,
      );

      // 2) Gia hạn vượt giờ đóng cửa 22:00 (+30 phút -> 22:30) -> bị từ chối NGOAI_GIO_MO_CUA
      await page.getByRole("button", { name: "Gia hạn giờ chơi" }).click();
      await page.locator("#themPhut").selectOption("30");
      await page.getByRole("button", { name: "Xác nhận gia hạn" }).click();
      await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText(
        /vượt quá giờ đóng cửa|ngoài giờ mở cửa/i,
      );
    } finally {
      await giaiPhongLuotDatTest([maDat]);
    }
  });

  test("@local-destructive T5: Quá 15 phút không check-in tự chuyển Vắng mặt, trống sân và cộng đúng +1 điểm phạt (C6, F3)", async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "CL-08";
    const ngay = layNgayVN(isMobile ? 12 : 2);
    let maDat = "";

    const [khachBefore] = await restGet<{ id: string; diem_phat_no_show: number }>(
      `khach_hang?ma_khach=eq.KH-002&select=id,diem_phat_no_show`,
    );
    const diemTruoc = khachBefore!.diem_phat_no_show;

    try {
      await dangNhapTaiKhoan(page, "khach02@test.local");
      await expect(page).toHaveURL(/\/$/);

      maDat = await datSanVaThanhToanCocUI(page, {
        maSan,
        gioBatDau: "08:00",
        ngayYYYYMMDD: ngay,
      });

      // Dịch thời gian bắt đầu về quá khứ 20 phút để kích hoạt rule > 15 phút chưa check-in
      const bdMoi = new Date(Date.now() - 20 * 60_000).toISOString();
      const ktMoi = new Date(Date.now() + 40 * 60_000).toISOString();
      const [ldRow] = await restGet<{ id: string }>(
        `luot_dat?ma_dat=eq.${encodeURIComponent(maDat)}&select=id`,
      );
      await restPatch(`luot_dat?id=eq.${ldRow!.id}`, { bat_dau: bdMoi, ket_thuc: ktMoi });
      await restPatch(`lich_giu_cho?id=eq.${ldRow!.id}`, {
        bat_dau: bdMoi,
        ket_thuc: ktMoi,
      });

      // Chạy job 2 lần liên tiếp để kiểm chứng +1 điểm phạt duy nhất (idempotent)
      await rpcCall("xu_ly_vang_mat_tu_dong");
      await rpcCall("xu_ly_vang_mat_tu_dong");

      await page.goto(`/dat-san/${encodeURIComponent(maDat)}`);
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Vắng mặt");

      const [khachAfter] = await restGet<{ diem_phat_no_show: number }>(
        `khach_hang?id=eq.${khachBefore!.id}&select=diem_phat_no_show`,
      );
      expect(khachAfter!.diem_phat_no_show).toBe(diemTruoc + 1);

      const giuChoAfter = await restGet<{ id: string }>(
        `lich_giu_cho?id=eq.${ldRow!.id}&select=id`,
      );
      expect(giuChoAfter.length).toBe(0);
    } finally {
      await restPatch(`khach_hang?id=eq.${khachBefore!.id}`, {
        diem_phat_no_show: diemTruoc,
      });
      await giaiPhongLuotDatTest([maDat]);
    }
  });

  test("@local-destructive T6: Hủy trước >= 24h hoàn toàn bộ cọc; hủy muộn (< 24h) mất cọc (C4, D4)", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "CL-09";
    const ownerCtx = await browser.newContext();
    const ownerPage = await ownerCtx.newPage();
    let maDatSom = "";
    let maDatMuon = "";

    try {
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);

      // 1) Hủy sớm >= 24h -> hoàn toàn bộ cọc
      const ngaySom = layNgayVN(isMobile ? 14 : 4);
      maDatSom = await datSanVaThanhToanCocUI(page, {
        maSan,
        gioBatDau: "09:00",
        ngayYYYYMMDD: ngaySom,
      });

      await page.goto(`/dat-san/${encodeURIComponent(maDatSom)}`);
      await page.getByRole("button", { name: "Hủy lượt đặt" }).click();
      await page.locator("#lyDoHuy").fill("Hủy sớm >= 24h test T6");
      await page.getByRole("button", { name: "Xác nhận hủy lượt đặt" }).click();
      await expect(page.getByText(/Phí hủy: 0 đ\. Tiền hoàn dự kiến:/i)).toBeVisible();
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Đã hủy");

      // Chủ trung tâm duyệt và xác nhận hoàn tiền trên /quan-ly/hoan-tien
      await dangNhapTaiKhoan(ownerPage, "chutrungtam@test.local");
      await expect(ownerPage).toHaveURL(/\/quan-ly/);
      await ownerPage.goto("/quan-ly/hoan-tien");
      const dongYc = ownerPage.locator("tr", { hasText: maDatSom }).first();
      await expect(dongYc).toBeVisible();
      await dongYc.getByRole("button", { name: "Duyệt" }).click();
      await ownerPage.getByRole("dialog").getByRole("button", { name: "Xác nhận duyệt" }).click();
      await expect(dongYc).toContainText("Đã duyệt");
      await dongYc.getByPlaceholder("Mã chứng từ / UNC").fill(`UNC-T6-${isMobile ? "M" : "D"}`);
      await dongYc.getByRole("button", { name: "Xác nhận Đã hoàn" }).click();
      await ownerPage.getByRole("dialog").getByRole("button", { name: "Xác nhận đã hoàn" }).click();
      await expect(dongYc).toContainText("Đã hoàn");

      await page.reload();
      await expect(page.getByTestId("trang-thai-thanh-toan")).toContainText("Đã hoàn");

      // 2) Hủy muộn (< 24h) -> mất cọc (phí hủy = cọc, hoàn 0đ)
      const ngayMai = layNgayVN(isMobile ? 11 : 1);
      maDatMuon = await datSanVaThanhToanCocUI(page, {
        maSan,
        gioBatDau: "10:00",
        ngayYYYYMMDD: ngayMai,
      });

      const [ldMuon] = await restGet<{ id: string }>(
        `luot_dat?ma_dat=eq.${encodeURIComponent(maDatMuon)}&select=id`,
      );
      const bdMuon = new Date(Date.now() + 3 * 3600_000).toISOString();
      const ktMuon = new Date(Date.now() + 4 * 3600_000).toISOString();
      await restPatch(`luot_dat?id=eq.${ldMuon!.id}`, { bat_dau: bdMuon, ket_thuc: ktMuon });

      await page.goto(`/dat-san/${encodeURIComponent(maDatMuon)}`);
      await page.getByRole("button", { name: "Hủy lượt đặt" }).click();
      await page.locator("#lyDoHuy").fill("Hủy muộn < 24h test T6");
      await page.getByRole("button", { name: "Xác nhận hủy lượt đặt" }).click();
      await expect(page.getByText(/Tiền hoàn dự kiến: 0 đ/i)).toBeVisible();
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Đã hủy");
      await expect(page.getByTestId("trang-thai-thanh-toan")).toContainText("Đã thu cọc");
    } finally {
      await ownerCtx.close();
      await giaiPhongLuotDatTest([maDatSom, maDatMuon]);
    }
  });

  test("@local-destructive T8: Hóa đơn gộp sân + 2 nước + 1 vợt thuê + cọc + 1 voucher khớp công thức mục 6.3 (D3, E1, E2)", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const suffix = `${isMobile ? "M" : "D"}${Date.now().toString().slice(-4)}`;
    const maSan = "CL-05";
    const maVoucher = `VOUCHERT8${suffix}`.toUpperCase();
    const staffCtx = await browser.newContext();
    const staffPage = await staffCtx.newPage();
    let maDat = "";

    try {
      const [chuRow] = await restGet<{ id: string }>(`nhan_vien?ma_nhan_vien=eq.NV-001&select=id`);
      await restPost("voucher", {
        ma_voucher: maVoucher,
        ten_chuong_trinh: `Voucher test ${suffix}`,
        loai_giam: "so_tien",
        gia_tri: 15000,
        don_toi_thieu: 50000,
        so_luot_toi_da: 10,
        hieu_luc_tu: "2026-01-01",
        trang_thai: "da_duyet",
        nguoi_tao_id: chuRow!.id,
        nguoi_duyet_id: chuRow!.id,
        thoi_diem_duyet: new Date().toISOString(),
      });

      // Đặt sân ngày thường tương lai (09:00-10:00, đơn giá 80.000đ, cọc 24.000đ) và thanh toán cọc
      const ngayThuong = layNgayThuongTuongLaiVN(isMobile ? 13 : 5);
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);
      await page.goto(`/lich-trong?ngay=${ngayThuong}`);
      await chonSlotTrenLich(page, maSan, "09:00");
      if (await page.locator("#chon-thoi-luong").isHidden())
        await page.getByRole("button", { name: "Chọn sân và giờ" }).click();
      await page.locator("#chon-thoi-luong").selectOption("60");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDat = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");
      await page.getByRole("link", { name: /Thanh toán cọc \(Thanh toán thử nghiệm\)/i }).click();
      await page.getByRole("button", { name: "Thanh toán thành công" }).click();
      await expect(page.getByText("Lượt đặt: Đã xác nhận", { exact: true })).toBeVisible();

      // Lễ tân mở hóa đơn gộp và thêm 2 nước (2 x 10.000 = 20.000), 1 vợt thuê (40.000), 1 voucher (-15.000)
      await damBaoLeTanDaMoCa();
      await dangNhapTaiKhoan(staffPage, "letan@test.local");
      await expect(staffPage).toHaveURL(/\/quan-ly/);
      await staffPage.goto(`/le-tan/hoa-don/${encodeURIComponent(maDat)}`);

      await staffPage.getByRole("tab", { name: "F&B & Thuê" }).click();
      const fbForm = staffPage.locator("form", { hasText: "Thêm vào hóa đơn" });
      const fbSelect = fbForm.locator("select");
      const fbOption = await fbSelect
        .locator("option", { hasText: "Aquafina" })
        .getAttribute("value");
      await fbSelect.selectOption(fbOption!);
      await fbForm.locator('input[type="number"]').fill("2");
      await staffPage.getByRole("button", { name: "Thêm vào hóa đơn" }).click();
      await expect(
        staffPage.getByText(/Đã thêm F&B\/phụ kiện vào hóa đơn và trừ tồn kho/i),
      ).toBeVisible();

      const thueForm = staffPage.locator("form", { hasText: "Lập phiếu thuê" });
      const thueSelect = thueForm.locator("select");
      const thueOption = await thueSelect
        .locator("option", { hasText: "Astrox 77" })
        .getAttribute("value");
      await thueSelect.selectOption(thueOption!);
      await thueForm.locator('input[type="number"]').fill("1");
      await staffPage.getByRole("button", { name: "Lập phiếu thuê" }).click();
      await expect(
        staffPage.getByText(/Đã lập phiếu cho thuê dụng cụ và cộng phí thuê vào hóa đơn/i),
      ).toBeVisible();

      await staffPage.getByRole("tab", { name: "Thu tiền" }).click();
      await expect(staffPage.locator("#soTienThu")).toHaveValue("116000");

      await staffPage.getByRole("tab", { name: "Giảm giá & Điểm" }).click();
      await staffPage.getByPlaceholder("Nhập mã voucher…").fill(maVoucher);
      await staffPage.getByRole("button", { name: "Áp dụng", exact: true }).click();
      await expect(staffPage.getByText(/Đã áp dụng voucher hợp lệ vào hóa đơn/i)).toBeVisible();

      // Tiền sân (80.000) + 2 nước (20.000) + 1 vợt thuê (40.000) - Voucher (15.000) = 125.000 đ
      // Đã thu cọc = 24.000 đ -> Còn phải thu = 101.000 đ
      await expect(
        staffPage.locator("dl > div", { hasText: /^Tổng phải trả/ }).locator("dd"),
      ).toContainText("125.000 đ");
      await expect(
        staffPage.locator("dl > div", { hasText: /^Đã thu thành công/ }).locator("dd"),
      ).toContainText("24.000 đ");
      await expect(staffPage.getByTestId("con-phai-thu")).toContainText("101.000 đ");

      await staffPage.getByRole("tab", { name: "Thu tiền" }).click();
      await expect(staffPage.locator("#soTienThu")).toHaveValue("101000");
      await expect(staffPage.locator("#tienKhachDua")).toHaveValue("101000");
      await staffPage.locator("#tienKhachDua").fill("150000");
      await expect(staffPage.getByText(/Tiền trả lại khách:/)).toContainText("49.000 đ");
    } finally {
      await staffCtx.close();
      await giaiPhongLuotDatTest([maDat]);
      const vRows = await restGet<{ id: string }>(
        `voucher?ma_voucher=eq.${encodeURIComponent(maVoucher)}&select=id`,
      );
      if (vRows[0]?.id) {
        await restDelete(`luot_dung_voucher?voucher_id=eq.${vRows[0].id}`);
        await restDelete(`voucher?id=eq.${vRows[0].id}`);
      }
    }
  });

  test("@local-destructive T10: Báo sự cố sân đang có 3 lượt tương lai -> Bảo trì, chặn đặt mới, liệt kê & xử lý đủ 3 lượt (G2, G3)", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(150_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const suffix = `${isMobile ? "M" : "D"}${Date.now().toString().slice(-4)}`;
    const maSan = "CL-06";
    const ngay = layNgayVN(isMobile ? 13 : 3);
    const moTaSuCo = `Hỏng đèn sân T10 ${suffix}`;

    const [sanRow] = await restGet<{ id: string }>(
      `san?ma_san=eq.${encodeURIComponent(maSan)}&select=id`,
    );
    const khachCtx = await browser.newContext();
    const khachPage = await khachCtx.newPage();
    const maDats: string[] = [];

    try {
      // Tạo 3 lượt tương lai qua UI khách hàng
      await dangNhapTaiKhoan(khachPage, "khach01@test.local");
      await expect(khachPage).toHaveURL(/\/$/);
      for (const gio of ["08:00", "10:00", "14:00"]) {
        await khachPage.goto(`/lich-trong?ngay=${ngay}`);
        await chonSlotTrenLich(khachPage, maSan, gio);
        await khachPage.getByRole("checkbox").check();
        await khachPage.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
        await expect(khachPage).toHaveURL(/\/dat-san\/LD-/);
        maDats.push(decodeURIComponent(khachPage.url().split("/dat-san/")[1] ?? ""));
      }

      await dangNhapTaiKhoan(page, "letan@test.local");
      await expect(page).toHaveURL(/\/quan-ly/);
      await page.goto("/su-co");

      await page.locator("#sanSuCo").selectOption(sanRow!.id);
      await page.locator("#viTriSuCo").fill("Trụ đèn số 2");
      await page.getByLabel(/Chuyển sân sang Bảo trì/i).check();
      await page.locator("#moTaSuCo").fill(moTaSuCo);
      await page.getByRole("button", { name: "Gửi ticket sự cố" }).click();

      await expect(page.getByText(/Số lượt tương lai bị ảnh hưởng: 3/i)).toBeVisible();

      // Kiểm tra sân bị khóa đặt mới trên /lich-trong
      await page.goto(`/lich-trong?ngay=${ngay}`);
      await expect(page.getByTestId(`slot-${maSan}-16:00`)).toHaveAttribute(
        "data-trang-thai",
        "bao_tri",
      );

      // Quay lại /su-co, xác nhận cả 3 lượt được liệt kê và xử lý đủ 3 lượt
      await page.goto("/su-co");
      for (const md of maDats) {
        const dongAnhHuong = page.locator("tr", { hasText: md });
        await expect(dongAnhHuong).toBeVisible();
        await dongAnhHuong.getByRole("button", { name: "Hủy & Hoàn 100%" }).click();
        await expect(page.getByText(new RegExp(`Đã xử lý lượt ${md}`))).toBeVisible();
        await expect(dongAnhHuong).toHaveCount(0);
      }

      // Đóng ticket sự cố -> sân mở lại Trống
      const dongTicket = page.locator("tr", { hasText: moTaSuCo }).first();
      await dongTicket.getByRole("button", { name: "Đã khắc phục" }).click();
      await expect(dongTicket).toContainText("Đã khắc phục");
    } finally {
      await khachCtx.close();
      await restPatch(`su_co?san_id=eq.${sanRow!.id}&mo_ta=eq.${encodeURIComponent(moTaSuCo)}`, {
        trang_thai: "da_khac_phuc",
      });
      await restPatch(`san?id=eq.${sanRow!.id}`, { trang_thai: "trong" });
      await giaiPhongLuotDatTest(maDats);
    }
  });

  test("@local-destructive T11: Chốt ca có chênh lệch tiền mặt bắt buộc lý do và người phụ trách (D5)", async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const email = isMobile ? "chutrungtam@test.local" : "letan@test.local";
    const maNv = isMobile ? "NV-001" : "NV-002";

    const [nvRow] = await restGet<{ id: string }>(`nhan_vien?ma_nhan_vien=eq.${maNv}&select=id`);
    await restPatch(`ca_lam?nhan_vien_id=eq.${nvRow!.id}&trang_thai=eq.dang_mo`, {
      trang_thai: "da_chot",
      thoi_diem_chot: new Date().toISOString(),
    });

    try {
      await dangNhapTaiKhoan(page, email);
      await expect(page).toHaveURL(/\/quan-ly/);
      await page.goto("/le-tan/ca-lam");

      await page.locator("#tienMatDauCa").fill("500000");
      await page.locator("#ghiChuMoCa").fill(`Ca test T11 ${testInfo.project.name}`);
      await page.getByRole("button", { name: "Mở ca làm" }).click();
      await expect(page.getByText(/Đã mở ca CA-/i)).toBeVisible();

      // Nhập tiền mặt thực tế lệch -20.000đ so với dự kiến
      await page.locator("#thucTeTienMat").fill("480000");
      await expect(page.locator("#lyDoChenhLech")).toBeVisible();
      await expect(page.locator("#lyDoChenhLech")).toHaveAttribute("required", "");
      await expect(page.locator("#nguoiPhuTrachId")).toBeVisible();
      await expect(page.locator("#nguoiPhuTrachId")).toHaveAttribute("required", "");

      // Kiểm chứng server action từ chối khi lý do chỉ có khoảng trắng (thiếu lý do thực tế)
      await page.locator("#lyDoChenhLech").fill("   ");
      await page.locator("#nguoiPhuTrachId").selectOption(nvRow!.id);
      await page.getByRole("button", { name: "Xác nhận chốt ca" }).click();
      await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText(
        /lý do chênh lệch/i,
      );

      // Điền đủ lý do và người phụ trách trên UI rồi chốt ca thành công
      await page.locator("#lyDoChenhLech").fill("Thiếu 20k tiền lẻ khi thối khách");
      await page.locator("#nguoiPhuTrachId").selectOption(nvRow!.id);
      await page.getByRole("button", { name: "Xác nhận chốt ca" }).click();
      await expect(page.getByText(/Đã chốt ca CA-.*thành công/i)).toBeVisible();
    } finally {
      await restPatch(`ca_lam?nhan_vien_id=eq.${nvRow!.id}&trang_thai=eq.dang_mo`, {
        trang_thai: "da_chot",
        thoi_diem_chot: new Date().toISOString(),
      });
    }
  });

  test("@local-destructive T13: Dời lịch sang slot đã có người hoặc lỗi giữa chừng vẫn giữ nguyên lịch cũ (C4)", async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "CL-07";
    const ngay = layNgayVN(isMobile ? 13 : 3);
    let maDatA = "";
    let maDatB = "";

    try {
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);

      maDatA = await datSanVaThanhToanCocUI(page, {
        maSan,
        gioBatDau: "08:00",
        ngayYYYYMMDD: ngay,
      });
      maDatB = await datSanVaThanhToanCocUI(page, {
        maSan,
        gioBatDau: "10:00",
        ngayYYYYMMDD: ngay,
      });

      // Thử dời lượt A (08:00-08:30) sang 10:00-10:30 đang có lượt B -> XUNG_DOT
      await page.goto(`/dat-san/${encodeURIComponent(maDatA)}`);
      await page.locator("#tuPhutMoi").selectOption(String(10 * 60));
      await page.locator("#denPhutMoi").selectOption(String(10 * 60 + 30));
      await page.getByRole("button", { name: "Xác nhận dời lịch" }).click();

      await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText(
        /đã có người đặt|trùng/i,
      );

      // Tải lại trang để xác minh lịch cũ (08:00 - 08:30) được giữ nguyên nguyên vẹn
      await page.reload();
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Đã xác nhận");
      await expect(page.locator("body")).toContainText("08:00");
    } finally {
      await giaiPhongLuotDatTest([maDatA, maDatB]);
    }
  });

  test("@local-destructive T14: Đổi bảng giá sau khi có lượt đã xác nhận -> lượt cũ giữ giá cũ, lượt mới dùng giá mới (B2)", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "TN-02";
    const ngayThuong = layNgayThuongTuongLaiVN(isMobile ? 14 : 6);
    const ownerCtx = await browser.newContext();
    const ownerPage = await ownerCtx.newPage();
    let maDatCu = "";
    let maDatMoi = "";

    try {
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);

      // Lượt 1 đặt trước khi đổi giá (đơn giá Tennis ngày thường 200.000đ/giờ -> 1 giờ = 200.000đ)
      await page.goto(`/lich-trong?ngay=${ngayThuong}&mon=tennis`);
      await chonSlotTrenLich(page, maSan, "09:00");
      if (await page.locator("#chon-thoi-luong").isHidden())
        await page.getByRole("button", { name: "Chọn sân và giờ" }).click();
      await page.locator("#chon-thoi-luong").selectOption("60");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDatCu = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");
      await page.getByRole("link", { name: /Thanh toán cọc \(Thanh toán thử nghiệm\)/i }).click();
      await page.getByRole("button", { name: "Thanh toán thành công" }).click();
      await expect(page.getByText("Lượt đặt: Đã xác nhận", { exact: true })).toBeVisible();

      // Chủ trung tâm sửa đơn giá BG-TN-THUONG-TD từ 200.000đ lên 240.000đ trên /quan-ly/bang-gia
      await dangNhapTaiKhoan(ownerPage, "chutrungtam@test.local");
      await expect(ownerPage).toHaveURL(/\/quan-ly/);
      await ownerPage.goto("/quan-ly/bang-gia");
      const dongGia = ownerPage.locator("tr", { hasText: "BG-TN-THUONG-TD" });
      await dongGia.getByRole("button", { name: "Sửa" }).click();
      const formSua = ownerPage.locator("form", {
        has: ownerPage.locator('input[name="ma_bang_gia"][value="BG-TN-THUONG-TD"]'),
      });
      await formSua.locator('input[name="don_gia_gio"]').fill("240000");
      await formSua.getByRole("button", { name: "Lưu quy tắc giá" }).click();
      await expect(dongGia).toContainText("240.000 đ/giờ");

      // Lượt 2 đặt sau khi đổi giá -> phải tính 240.000đ/giờ
      await page.goto(`/lich-trong?ngay=${ngayThuong}&mon=tennis`);
      await chonSlotTrenLich(page, maSan, "11:00");
      if (await page.locator("#chon-thoi-luong").isHidden())
        await page.getByRole("button", { name: "Chọn sân và giờ" }).click();
      await page.locator("#chon-thoi-luong").selectOption("60");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDatMoi = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");

      await expect(page.locator("body")).toContainText("240.000 đ");
      await page.goto(`/dat-san/${encodeURIComponent(maDatCu)}`);
      await expect(page.locator("body")).toContainText("200.000 đ");
      expect(maDatMoi).not.toBe(maDatCu);
    } finally {
      await restPatch("bang_gia?ma_bang_gia=eq.BG-TN-THUONG-TD", { don_gia_gio: 200000 });
      await ownerCtx.close();
      await giaiPhongLuotDatTest([maDatCu, maDatMoi]);
    }
  });
});

test.describe("Nghiệm thu Đặc tả P1 (T9, T15)", () => {
  test.skip(!isLocalSupabase, "Yêu cầu Supabase local đang chạy.");

  test("@local-destructive T9: Trả vợt bị hỏng giảm tồn kho, lập phiếu báo hỏng và bắt buộc nhân viên xác nhận trước khi tính đền bù (E5)", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(120_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "CL-09";
    const ngay = layNgayVN(isMobile ? 15 : 5);
    const staffCtx = await browser.newContext();
    const staffPage = await staffCtx.newPage();
    const vatTuCtx = await browser.newContext();
    const vatTuPage = await vatTuCtx.newPage();
    let maDat = "";

    const [dcBefore] = await restGet<{ id: string; ton_kho: number; so_luong_kha_dung: number }>(
      `hang_hoa_dung_cu?ma_hang=eq.DC-01&select=id,ton_kho,so_luong_kha_dung`,
    );

    try {
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);
      maDat = await datSanVaThanhToanCocUI(page, {
        maSan,
        gioBatDau: "11:00",
        ngayYYYYMMDD: ngay,
      });

      // Lễ tân lập phiếu cho thuê 1 vợt DC-01 (Yonex Astrox 77)
      await damBaoLeTanDaMoCa();
      await dangNhapTaiKhoan(staffPage, "letan@test.local");
      await expect(staffPage).toHaveURL(/\/quan-ly/);
      await staffPage.goto(`/le-tan/hoa-don/${encodeURIComponent(maDat)}`);
      await staffPage.getByRole("tab", { name: "F&B & Thuê" }).click();

      const thueForm = staffPage.locator("form", { hasText: "Lập phiếu thuê" });
      const thueSelect = thueForm.locator("select");
      const thueOption = await thueSelect
        .locator("option", { hasText: "Astrox 77" })
        .getAttribute("value");
      await thueSelect.selectOption(thueOption!);
      await thueForm.locator('input[type="number"]').fill("1");
      await staffPage.getByRole("button", { name: "Lập phiếu thuê" }).click();
      await expect(
        staffPage.getByText(/Đã lập phiếu cho thuê dụng cụ và cộng phí thuê vào hóa đơn/i),
      ).toBeVisible();

      const [ldRow] = await restGet<{ id: string }>(
        `luot_dat?ma_dat=eq.${encodeURIComponent(maDat)}&select=id`,
      );
      const [ptRow] = await restGet<{ ma_phieu_thue: string }>(
        `phieu_thue_dung_cu?luot_dat_id=eq.${ldRow!.id}&select=ma_phieu_thue`,
      );

      // Quản lý vật tư xử lý trả vợt hỏng trên /vat-tu
      await dangNhapTaiKhoan(vatTuPage, "vattu@test.local");
      await expect(vatTuPage).toHaveURL(/\/quan-ly/);
      await vatTuPage.goto("/vat-tu");

      const dongThue = vatTuPage
        .locator("tr", { hasText: ptRow!.ma_phieu_thue })
        .filter({ has: vatTuPage.getByRole("button", { name: "Hư hỏng / Mất" }) })
        .first();
      await expect(dongThue).toBeVisible();
      await dongThue.getByRole("button", { name: "Hư hỏng / Mất" }).click();

      await expect(vatTuPage.getByText(/Xử lý dụng cụ hư hỏng \/ mất/i)).toBeVisible();

      // Nút xác nhận phải bị vô hiệu hóa khi chưa nhập lý do và chưa tích xác nhận đền bù
      const nutXacNhan = vatTuPage.getByRole("button", {
        name: "Xác nhận lập phiếu báo hỏng & cộng hóa đơn",
      });
      await expect(nutXacNhan).toBeDisabled();

      await vatTuPage.getByPlaceholder(/Gãy khung vợt/i).fill("Gãy khung vợt test T9");
      await vatTuPage.getByPlaceholder(/Ảnh biên bản/i).fill("Biên bản hiện trường T9");
      await expect(nutXacNhan).toBeDisabled();

      await vatTuPage.getByLabel(/Nhân viên xác nhận mức đền bù này/i).check();
      await expect(nutXacNhan).toBeEnabled();
      await nutXacNhan.click();

      // Xác minh tồn kho giảm 1, có phiếu báo hỏng và hóa đơn được cộng phí phát sinh
      await expect(vatTuPage.getByText(/Đã lập phiếu báo hỏng/i)).toBeVisible();
      const [dcAfter] = await restGet<{ ton_kho: number }>(
        `hang_hoa_dung_cu?id=eq.${dcBefore!.id}&select=ton_kho`,
      );
      expect(dcAfter!.ton_kho).toBe(dcBefore!.ton_kho - 1);

      const baoHongRows = await restGet<{ id: string }>(
        `phieu_bao_hong_tai_san?ly_do=eq.${encodeURIComponent("Gãy khung vợt test T9")}&select=id`,
      );
      expect(baoHongRows.length).toBeGreaterThanOrEqual(1);

      await staffPage.reload();
      await expect(staffPage.locator("body")).toContainText(/Bồi thường dụng cụ/i);
    } finally {
      await staffCtx.close();
      await vatTuCtx.close();
      await restPatch(`hang_hoa_dung_cu?id=eq.${dcBefore!.id}`, {
        ton_kho: dcBefore!.ton_kho,
        so_luong_kha_dung: dcBefore!.so_luong_kha_dung,
      });
      await giaiPhongLuotDatTest([maDat]);
    }
  });

  test("@local-destructive T15: Mô phỏng cổng thanh toán lỗi ẩn phương thức online, giữ chỗ & thu tiền mặt tại quầy + đồng bộ giao dịch treo (D6)", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(150_000);
    const isMobile = testInfo.project.name.includes("mobile");
    const maSan = "CL-06";
    const ngay = layNgayVN(isMobile ? 16 : 6);
    const staffCtx = await browser.newContext();
    const staffPage = await staffCtx.newPage();
    let maDatTreo = "";
    let maDatLoi = "";

    const [nvRow] = await restGet<{ id: string }>(`nhan_vien?ma_nhan_vien=eq.NV-002&select=id`);

    try {
      await dangNhapTaiKhoan(page, "khach01@test.local");
      await expect(page).toHaveURL(/\/$/);

      // Phần A: Tạo giao dịch treo (cho_xu_ly) và lễ tân đồng bộ giao dịch trên /le-tan/hoa-don
      await page.goto(`/lich-trong?ngay=${ngay}`);
      await chonSlotTrenLich(page, maSan, "13:00");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDatTreo = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");

      await page.getByRole("link", { name: /Thanh toán cọc \(Thanh toán thử nghiệm\)/i }).click();
      await page.getByRole("button", { name: "Giao dịch treo" }).click();
      await expect(page.getByRole("status")).toContainText(/cho_xu_ly|Chờ xử lý/i);

      await damBaoLeTanDaMoCa();
      await dangNhapTaiKhoan(staffPage, "letan@test.local");
      await expect(staffPage).toHaveURL(/\/quan-ly/);
      await staffPage.goto(`/le-tan/hoa-don/${encodeURIComponent(maDatTreo)}`);
      await staffPage.getByRole("button", { name: "Đồng bộ giao dịch" }).click();
      await expect(staffPage.getByText(/Đã đồng bộ giao dịch/i)).toBeVisible();
      // Sau đồng bộ, dòng gốc vẫn "cho_xu_ly" (sổ chỉ thêm) nhưng nút không còn hiện.
      await expect(staffPage.getByRole("button", { name: "Đồng bộ giao dịch" })).toHaveCount(0);

      // Phần B: Tạo lượt đặt thứ 2 -> bật mô phỏng cổng lỗi -> ẩn online -> giữ chỗ & thu tiền mặt tại quầy
      await page.goto(`/lich-trong?ngay=${ngay}`);
      await chonSlotTrenLich(page, maSan, "15:00");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Xác nhận đặt sân/i }).click();
      await expect(page).toHaveURL(/\/dat-san\/LD-/);
      maDatLoi = decodeURIComponent(page.url().split("/dat-san/")[1] ?? "");

      // Lễ tân bật mô phỏng cổng lỗi (T15)
      await staffPage.goto(`/thanh-toan/gia-lap?maDat=${encodeURIComponent(maDatLoi)}`);
      await staffPage.getByRole("button", { name: /Bật mô phỏng cổng lỗi/i }).click();
      await expect(staffPage.getByText(/Cổng thanh toán online tạm thời gặp sự cố/i)).toBeVisible();

      // Khách mở trang thanh toán -> phương thức online bị ẩn, được giữ chỗ để trả tiền mặt tại quầy
      await page.goto(`/thanh-toan/gia-lap?maDat=${encodeURIComponent(maDatLoi)}`);
      await expect(
        page.getByText(
          /Cổng thanh toán online tạm thời gặp sự cố \(phương thức online đã được ẩn\)/i,
        ),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Thanh toán thành công" })).toHaveCount(0);
      await page.getByRole("button", { name: "Giữ chỗ & trả tiền mặt tại quầy" }).click();
      await expect(page.getByRole("status")).toBeVisible();

      // Lễ tân mở ca (nếu chưa mở) và thu tiền mặt tại quầy cho maDatLoi
      await restPatch(`ca_lam?nhan_vien_id=eq.${nvRow!.id}&trang_thai=eq.dang_mo`, {
        trang_thai: "da_chot",
        thoi_diem_chot: new Date().toISOString(),
      });
      await staffPage.goto("/le-tan/ca-lam");
      await staffPage.locator("#tienMatDauCa").fill("500000");
      await staffPage.getByRole("button", { name: "Mở ca làm" }).click();
      await expect(staffPage.getByText(/Đã mở ca CA-/i)).toBeVisible();

      await staffPage.goto(`/le-tan/hoa-don/${encodeURIComponent(maDatLoi)}`);
      await staffPage.getByRole("button", { name: "Xác nhận thu tiền" }).click();
      await expect(staffPage.getByText(/Đã thu .* thành công/i)).toBeVisible();

      await page.goto(`/dat-san/${encodeURIComponent(maDatLoi)}`);
      await expect(page.getByTestId("trang-thai-luot-dat")).toContainText("Đã xác nhận");

      // Lễ tân khôi phục cổng thanh toán
      await staffPage.goto(`/thanh-toan/gia-lap?maDat=${encodeURIComponent(maDatLoi)}`);
      await staffPage.getByRole("button", { name: "Khôi phục cổng thanh toán" }).click();
      await expect(staffPage.getByRole("button", { name: "Thanh toán thành công" })).toBeVisible();
    } finally {
      await restPatch("tham_so_he_thong?khoa=eq.cong_thanh_toan_dang_loi", {
        gia_tri: "false",
      });
      await restPatch(`ca_lam?nhan_vien_id=eq.${nvRow!.id}&trang_thai=eq.dang_mo`, {
        trang_thai: "da_chot",
        thoi_diem_chot: new Date().toISOString(),
      });
      await staffCtx.close();
      await giaiPhongLuotDatTest([maDatTreo, maDatLoi]);
    }
  });
});

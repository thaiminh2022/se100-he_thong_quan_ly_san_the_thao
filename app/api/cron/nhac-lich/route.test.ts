import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockLayNguoiDungHienTai = vi.fn();
const mockXuLyHangDoiNhacLich = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  layNguoiDungHienTai: () => mockLayNguoiDungHienTai(),
}));

vi.mock("@/lib/email/mailer", () => ({
  xuLyHangDoiNhacLich: () => mockXuLyHangDoiNhacLich(),
}));

import { xacThucCronSecret } from "@/lib/email/cron-auth";
import { GET, POST } from "./route";

describe("/api/cron/nhac-lich", () => {
  const originalCronSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "se100-super-secret-cron-token";
    mockLayNguoiDungHienTai.mockResolvedValue(null);
    mockXuLyHangDoiNhacLich.mockResolvedValue({
      ok: true,
      soHangDoiMoi: 1,
      soDaHuyCu: 0,
      soDaGui: 1,
      soThatBai: 0,
      soChoCauHinh: 0,
    });
  });

  afterEach(() => {
    if (originalCronSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalCronSecret;
    }
  });

  it("xác thực CRON_SECRET chặt chẽ và chống chuỗi rỗng hoặc sai định dạng", () => {
    expect(xacThucCronSecret(null, "abc")).toBe(false);
    expect(xacThucCronSecret("Bearer abc", undefined)).toBe(false);
    expect(xacThucCronSecret("Bearer abc", "   ")).toBe(false);
    expect(xacThucCronSecret("Basic abc", "abc")).toBe(false);
    expect(xacThucCronSecret("Bearer wrong", "abc")).toBe(false);
    expect(xacThucCronSecret("Bearer abc", "abc")).toBe(true);
  });

  it("từ chối 401 với yêu cầu POST/GET không có secret và chưa đăng nhập", async () => {
    const reqPost = new NextRequest("http://localhost:3000/api/cron/nhac-lich", {
      method: "POST",
    });
    const resPost = await POST(reqPost);
    expect(resPost.status).toBe(401);
    expect(mockXuLyHangDoiNhacLich).not.toHaveBeenCalled();

    const reqGet = new NextRequest("http://localhost:3000/api/cron/nhac-lich", {
      method: "GET",
      headers: { Authorization: "Bearer sai-secret" },
    });
    const resGet = await GET(reqGet);
    expect(resGet.status).toBe(401);
    expect(mockXuLyHangDoiNhacLich).not.toHaveBeenCalled();
  });

  it("từ chối 403 đối với khách hàng hoặc nhân viên không có quyền (kế toán, vệ sinh, vật tư)", async () => {
    for (const nguoiDung of [
      { loai: "khach_hang", id: "kh-1" },
      { loai: "nhan_vien", vaiTro: "ke_toan", id: "nv-1" },
      { loai: "nhan_vien", vaiTro: "ve_sinh", id: "nv-2" },
      { loai: "nhan_vien", vaiTro: "quan_ly_vat_tu", id: "nv-3" },
    ]) {
      mockLayNguoiDungHienTai.mockResolvedValueOnce(nguoiDung);
      const req = new NextRequest("http://localhost:3000/api/cron/nhac-lich", {
        method: "POST",
      });
      const res = await POST(req);
      expect(res.status).toBe(403);
    }

    expect(mockXuLyHangDoiNhacLich).not.toHaveBeenCalled();
  });

  it("cho phép thực thi POST và GET khi có Bearer CRON_SECRET hợp lệ", async () => {
    const reqPost = new NextRequest("http://localhost:3000/api/cron/nhac-lich", {
      method: "POST",
      headers: { Authorization: "Bearer se100-super-secret-cron-token" },
    });
    const resPost = await POST(reqPost);
    expect(resPost.status).toBe(200);
    expect(await resPost.json()).toEqual({
      ok: true,
      soHangDoiMoi: 1,
      soDaHuyCu: 0,
      soDaGui: 1,
      soThatBai: 0,
      soChoCauHinh: 0,
    });

    const reqGet = new NextRequest("http://localhost:3000/api/cron/nhac-lich", {
      method: "GET",
      headers: { Authorization: "Bearer se100-super-secret-cron-token" },
    });
    const resGet = await GET(reqGet);
    expect(resGet.status).toBe(200);
    expect(mockXuLyHangDoiNhacLich).toHaveBeenCalledTimes(2);
    expect(mockLayNguoiDungHienTai).not.toHaveBeenCalled();
  });

  it("giữ nguyên quyền kích hoạt thủ công cho chủ trung tâm và lễ tân", async () => {
    mockLayNguoiDungHienTai.mockResolvedValueOnce({
      loai: "nhan_vien",
      vaiTro: "chu_trung_tam",
      id: "nv-chu",
    });
    const resChu = await POST(
      new NextRequest("http://localhost:3000/api/cron/nhac-lich", { method: "POST" }),
    );
    expect(resChu.status).toBe(200);

    mockLayNguoiDungHienTai.mockResolvedValueOnce({
      loai: "nhan_vien",
      vaiTro: "le_tan",
      id: "nv-lt",
    });
    const resLeTan = await POST(
      new NextRequest("http://localhost:3000/api/cron/nhac-lich", { method: "POST" }),
    );
    expect(resLeTan.status).toBe(200);
    expect(mockXuLyHangDoiNhacLich).toHaveBeenCalledTimes(2);
  });

  it("GET không chấp nhận phiên cookie (chống CSRF qua liên kết điều hướng)", async () => {
    mockLayNguoiDungHienTai.mockResolvedValue({
      loai: "nhan_vien",
      vaiTro: "chu_trung_tam",
      id: "nv-chu",
    });
    const res = await GET(
      new NextRequest("http://localhost:3000/api/cron/nhac-lich", { method: "GET" }),
    );
    expect(res.status).toBe(401);
    expect(mockXuLyHangDoiNhacLich).not.toHaveBeenCalled();
  });
});

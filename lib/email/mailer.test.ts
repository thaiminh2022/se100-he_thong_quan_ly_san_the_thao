import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockRpc = vi.fn();
const mockUpdateEq = vi.fn();
const mockUpdate = vi.fn(() => ({ eq: mockUpdateEq }));
const mockSelectLt = vi.fn();
const mockSelectIn = vi.fn(() => ({ lt: mockSelectLt }));
const mockSelectEq = vi.fn(() => ({ in: mockSelectIn }));
const mockSelect = vi.fn(() => ({ eq: mockSelectEq }));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  update: mockUpdate,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: mockRpc,
    from: mockFrom,
  }),
}));

import { taoMaChongTrungEmail, xuLyHangDoiNhacLich } from "./mailer";

describe("mailer", () => {
  const originalResendKey = process.env.RESEND_API_KEY;
  const originalEmailFrom = process.env.EMAIL_FROM;
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", mockFetch);
    process.env.RESEND_API_KEY = "re_test_mock_key";
    process.env.EMAIL_FROM = "San The Thao SE100 <onboarding@resend.dev>";
    mockUpdateEq.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalResendKey === undefined) {
      delete process.env.RESEND_API_KEY;
    } else {
      process.env.RESEND_API_KEY = originalResendKey;
    }
    if (originalEmailFrom === undefined) {
      delete process.env.EMAIL_FROM;
    } else {
      process.env.EMAIL_FROM = originalEmailFrom;
    }
  });

  it("tạo mã chống trùng email nhất quán cho từng loại thông báo và lượt đặt", () => {
    expect(taoMaChongTrungEmail("xac_nhan_dat_san", "abc-123")).toBe("xac_nhan_dat_san:abc-123");
    expect(taoMaChongTrungEmail(" thong_bao_dong_san ", " ld-1:doi_san_gio ")).toBe(
      "thong_bao_dong_san:ld-1:doi_san_gio",
    );
    expect(taoMaChongTrungEmail("nhac_lich_60p", "ld-1:1765000000")).toBe(
      "nhac_lich_60p:ld-1:1765000000",
    );
  });

  it("xử lý hàng đợi nhắc lịch thành công, gửi Idempotency-Key và ghi nhận da_gui trung thực", async () => {
    mockRpc.mockImplementation(async (fnName: string) => {
      if (fnName === "tao_hang_doi_nhac_lich_60_phut") {
        return { data: { ok: true, so_hang_doi_moi: 1, so_da_huy_cu: 0 }, error: null };
      }
      if (fnName === "nhan_hang_doi_nhac_lich") {
        return {
          data: [
            {
              id: "log-1",
              ma_chong_trung: "nhac_lich_60p:ld-1:1765000000",
              nguoi_nhan_email: "khach1@example.com",
              tieu_de: "Nhắc lịch chơi sân CL-01",
              noi_dung_html: "<p>Nhắc lịch</p>",
              noi_dung_tom_tat: "Nhắc lịch",
              so_lan_thu: 1,
            },
          ],
          error: null,
        };
      }
      return { data: null, error: null };
    });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ id: "resend-msg-001" }),
    });

    const ketQua = await xuLyHangDoiNhacLich(20);

    expect(ketQua).toEqual({
      ok: true,
      soHangDoiMoi: 1,
      soDaHuyCu: 0,
      soDaGui: 1,
      soThatBai: 0,
      soChoCauHinh: 0,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe(
      "nhac_lich_60p:ld-1:1765000000",
    );

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        trang_thai: "da_gui",
        nha_cung_cap: "resend",
        ma_phan_hoi: "resend-msg-001",
        loi: null,
        dang_xu_ly_den: null,
      }),
    );
    expect(mockUpdateEq).toHaveBeenCalledWith("id", "log-1");
  });

  it("chống gửi trùng khi chạy đồng thời hoặc chạy lặp (hàng đợi đã bị khóa trả về rỗng)", async () => {
    mockRpc.mockImplementation(async (fnName: string) => {
      if (fnName === "tao_hang_doi_nhac_lich_60_phut") {
        return { data: { ok: true, so_hang_doi_moi: 0, so_da_huy_cu: 0 }, error: null };
      }
      if (fnName === "nhan_hang_doi_nhac_lich") {
        return { data: [], error: null };
      }
      return { data: null, error: null };
    });

    const ketQua = await xuLyHangDoiNhacLich();

    expect(ketQua).toEqual({
      ok: true,
      soHangDoiMoi: 0,
      soDaHuyCu: 0,
      soDaGui: 0,
      soThatBai: 0,
      soChoCauHinh: 0,
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("ghi nhận that_bai khi Resend lỗi và cho phép thử lại an toàn ở lượt sau", async () => {
    const row = {
      id: "log-retry-1",
      ma_chong_trung: "nhac_lich_60p:ld-2:1765003600",
      nguoi_nhan_email: "khach2@example.com",
      tieu_de: "Nhắc lịch chơi sân CL-02",
      noi_dung_html: "<p>Nhắc lịch</p>",
      noi_dung_tom_tat: "Nhắc lịch",
      so_lan_thu: 1,
    };

    mockRpc.mockImplementation(async (fnName: string) => {
      if (fnName === "tao_hang_doi_nhac_lich_60_phut") {
        return { data: { ok: true, so_hang_doi_moi: 0, so_da_huy_cu: 1 }, error: null };
      }
      if (fnName === "nhan_hang_doi_nhac_lich") {
        return { data: [row], error: null };
      }
      return { data: null, error: null };
    });

    // Lần 1: Resend trả HTTP 500
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ message: "Resend upstream error" }),
    });

    const lan1 = await xuLyHangDoiNhacLich();
    expect(lan1).toEqual({
      ok: true,
      soHangDoiMoi: 0,
      soDaHuyCu: 1,
      soDaGui: 0,
      soThatBai: 1,
      soChoCauHinh: 0,
    });
    expect(mockUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        trang_thai: "that_bai",
        nha_cung_cap: "resend",
        ma_phan_hoi: null,
        loi: "Resend upstream error",
        thoi_diem_gui: null,
        dang_xu_ly_den: null,
      }),
    );

    // Lần 2: thử lại thành công với cùng Idempotency-Key
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ id: "resend-msg-retry-ok" }),
    });

    const lan2 = await xuLyHangDoiNhacLich();
    expect(lan2).toEqual({
      ok: true,
      soHangDoiMoi: 0,
      soDaHuyCu: 1,
      soDaGui: 1,
      soThatBai: 0,
      soChoCauHinh: 0,
    });
    expect(mockUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        trang_thai: "da_gui",
        ma_phan_hoi: "resend-msg-retry-ok",
        loi: null,
        dang_xu_ly_den: null,
      }),
    );
  });

  it("không tiêu hao so_lan_thu và báo soChoCauHinh khi thiếu RESEND_API_KEY", async () => {
    delete process.env.RESEND_API_KEY;
    mockRpc.mockResolvedValueOnce({
      data: { ok: true, so_hang_doi_moi: 2, so_da_huy_cu: 0 },
      error: null,
    });
    mockSelectLt.mockResolvedValueOnce({ count: 2, error: null });

    const ketQua = await xuLyHangDoiNhacLich();

    expect(ketQua).toEqual({
      ok: true,
      soHangDoiMoi: 2,
      soDaHuyCu: 0,
      soDaGui: 0,
      soThatBai: 0,
      soChoCauHinh: 2,
    });
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith("tao_hang_doi_nhac_lich_60_phut");
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

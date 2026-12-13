import { describe, expect, it } from "vitest";
import { QuanLySuCoSan } from "./su-co";

describe("QuanLySuCoSan", () => {
  it("T10: tạo ticket chặn đặt sân tự chuyển sân sang bao_tri và không mở lại khi còn ticket khác", () => {
    const ql = new QuanLySuCoSan([{ id: "CL-01", trangThai: "trong" }]);
    expect(ql.sanNhanDatMoi("CL-01")).toBe(true);

    ql.taoTicket({
      maTicket: "SC-01",
      sanId: "CL-01",
      viTriChiTiet: "Lưới giữa sân",
      mucDo: "nghiem_trong",
      moTa: "Đứt cáp căng lưới",
      chanDatSan: true,
    });

    expect(ql.layTrangThaiSan("CL-01")).toBe("bao_tri");
    expect(ql.sanNhanDatMoi("CL-01")).toBe(false);

    ql.taoTicket({
      maTicket: "SC-02",
      sanId: "CL-01",
      viTriChiTiet: "Đèn số 2",
      mucDo: "trung_binh",
      moTa: "Đèn nhấp nháy",
      chanDatSan: true,
    });

    ql.capNhatTrangThai("SC-01", "da_khac_phuc");
    expect(ql.layTrangThaiSan("CL-01")).toBe("bao_tri");
    expect(ql.sanNhanDatMoi("CL-01")).toBe(false);

    ql.capNhatTrangThai("SC-02", "dang_xu_ly");
    ql.capNhatTrangThai("SC-02", "da_khac_phuc");
    expect(ql.layTrangThaiSan("CL-01")).toBe("trong");
    expect(ql.sanNhanDatMoi("CL-01")).toBe(true);
  });

  it("từ chối chuyển ngược từ da_khac_phuc", () => {
    const ql = new QuanLySuCoSan([{ id: "CL-02", trangThai: "trong" }]);
    ql.taoTicket({
      maTicket: "SC-03",
      sanId: "CL-02",
      viTriChiTiet: "Mặt sân",
      mucDo: "thap",
      moTa: "Trơn trượt nhẹ",
      chanDatSan: false,
    });
    ql.capNhatTrangThai("SC-03", "da_khac_phuc");
    expect(() => ql.capNhatTrangThai("SC-03", "dang_xu_ly")).toThrow(/Không thể chuyển/);
  });
});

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

  it("ticket không chặn đặt sân giữ sân mở nhận đặt mới", () => {
    const ql = new QuanLySuCoSan([{ id: "CL-03", trangThai: "trong" }]);
    ql.taoTicket({
      maTicket: "SC-04",
      sanId: "CL-03",
      viTriChiTiet: "Ghế chờ",
      mucDo: "thap",
      moTa: "Lỏng ốc nhẹ",
      chanDatSan: false,
    });

    expect(ql.layTrangThaiSan("CL-03")).toBe("trong");
    expect(ql.sanNhanDatMoi("CL-03")).toBe(true);
  });

  it("từ chối mã ticket rỗng/trùng, vị trí/mô tả rỗng và cập nhật ticket không tồn tại", () => {
    const ql = new QuanLySuCoSan([{ id: "CL-04", trangThai: "trong" }]);
    expect(() =>
      ql.taoTicket({
        maTicket: "   ",
        sanId: "CL-04",
        viTriChiTiet: "Lưới",
        mucDo: "thap",
        moTa: "Lỏng dây",
        chanDatSan: false,
      }),
    ).toThrow(/không được để trống/i);

    expect(() =>
      ql.taoTicket({
        maTicket: "SC-05",
        sanId: "CL-04",
        viTriChiTiet: "",
        mucDo: "thap",
        moTa: "Mô tả",
        chanDatSan: false,
      }),
    ).toThrow(/Vị trí và mô tả/i);

    ql.taoTicket({
      maTicket: "SC-05",
      sanId: "CL-04",
      viTriChiTiet: "Cột lưới",
      mucDo: "thap",
      moTa: "Lỏng vít",
      chanDatSan: false,
    });
    expect(() =>
      ql.taoTicket({
        maTicket: "SC-05",
        sanId: "CL-04",
        viTriChiTiet: "Cột lưới",
        mucDo: "thap",
        moTa: "Trùng mã",
        chanDatSan: false,
      }),
    ).toThrow(/đã tồn tại/i);

    expect(() => ql.capNhatTrangThai("KHONG-CO", "dang_xu_ly")).toThrow(/Không tìm thấy/i);
  });

  it("sân không tồn tại hoặc đang bảo trì không nhận đặt mới", () => {
    const ql = new QuanLySuCoSan([{ id: "BT-01", trangThai: "bao_tri" }]);
    expect(ql.sanNhanDatMoi("BT-01")).toBe(false);
    expect(ql.layTrangThaiSan("KHONG-TON-TAI")).toBeUndefined();
    expect(ql.sanNhanDatMoi("KHONG-TON-TAI")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { Kho, type MatHangKho } from "./kho";

const taoKhoMau = (boSung: readonly MatHangKho[] = []) =>
  new Kho([
    {
      maHang: "NUOC-01",
      tenHang: "Nước suối 500ml",
      loai: "ban_dut",
      tonKho: 20,
      soLuongKhaDung: 20,
      mucCanhBao: 5,
    },
    {
      maHang: "VOT-01",
      tenHang: "Vợt cầu lông tập luyện",
      loai: "cho_thue",
      tonKho: 10,
      soLuongKhaDung: 10,
      mucCanhBao: 3,
    },
    ...boSung,
  ]);

describe("Kho", () => {
  it("nhập kho tăng cả tồn kho và số lượng khả dụng, đồng thời lưu phiếu biến động", () => {
    const kho = taoKhoMau();
    const thoiDiem = new Date("2026-12-01T08:00:00+07:00");

    kho.nhapKho({
      maPhieu: "PN-001",
      loaiPhieu: "nhap",
      thoiDiem,
      cacDong: [
        { maHang: "NUOC-01", soLuong: 10, donGia: 5_000 },
        { maHang: "VOT-01", soLuong: 2, donGia: 250_000 },
      ],
      ghiChu: "Nhập bổ sung đầu ngày",
    });

    expect(kho.layMatHang("NUOC-01")).toMatchObject({
      tonKho: 30,
      soLuongKhaDung: 30,
    });
    expect(kho.layMatHang("VOT-01")).toMatchObject({
      tonKho: 12,
      soLuongKhaDung: 12,
    });
    expect(kho.cacPhieu).toHaveLength(1);
    expect(kho.cacPhieu[0]).toMatchObject({
      maPhieu: "PN-001",
      loaiPhieu: "nhap",
      thoiDiem,
    });
  });

  it("xuất kho giảm tồn và số lượng khả dụng; từ chối nếu xuất vượt tồn khả dụng (nguyên vẹn cả phiếu)", () => {
    const kho = taoKhoMau();

    kho.xuatKho({
      maPhieu: "PX-001",
      loaiPhieu: "xuat",
      thoiDiem: new Date("2026-12-01T09:00:00+07:00"),
      cacDong: [{ maHang: "NUOC-01", soLuong: 5, donGia: 15_000 }],
    });
    expect(kho.layMatHang("NUOC-01")).toMatchObject({
      tonKho: 15,
      soLuongKhaDung: 15,
    });

    // Phiếu có dòng 1 hợp lệ nhưng dòng 2 vượt tồn -> không được trừ dòng 1
    expect(() =>
      kho.xuatKho({
        maPhieu: "PX-002",
        loaiPhieu: "xuat",
        thoiDiem: new Date("2026-12-01T09:30:00+07:00"),
        cacDong: [
          { maHang: "VOT-01", soLuong: 1 },
          { maHang: "NUOC-01", soLuong: 16 },
        ],
      }),
    ).toThrow(/không đủ/i);

    expect(kho.layMatHang("VOT-01")?.tonKho).toBe(10);
    expect(kho.layMatHang("NUOC-01")?.tonKho).toBe(15);
    expect(kho.cacPhieu).toHaveLength(1);
  });

  it("E2: cho thuê giảm số lượng khả dụng nhưng giữ nguyên tổng tồn; nhận trả tăng khả dụng lại", () => {
    const kho = taoKhoMau();

    kho.choThue({
      maPhieu: "CT-001",
      loaiPhieu: "cho_thue",
      thoiDiem: new Date("2026-12-01T10:00:00+07:00"),
      cacDong: [{ maHang: "VOT-01", soLuong: 4, donGia: 40_000 }],
    });

    expect(kho.layMatHang("VOT-01")).toMatchObject({
      tonKho: 10,
      soLuongKhaDung: 6,
    });

    kho.nhanTra({
      maPhieu: "NT-001",
      loaiPhieu: "tra",
      thoiDiem: new Date("2026-12-01T12:00:00+07:00"),
      cacDong: [{ maHang: "VOT-01", soLuong: 3 }],
    });

    expect(kho.layMatHang("VOT-01")).toMatchObject({
      tonKho: 10,
      soLuongKhaDung: 9,
    });
    expect(kho.cacPhieu).toHaveLength(2);
  });

  it("không cho thuê hàng bán đứt, không cho thuê vượt khả dụng và không nhận trả vượt số đang thuê", () => {
    const kho = taoKhoMau();

    expect(() =>
      kho.choThue({
        maPhieu: "CT-ERR-1",
        loaiPhieu: "cho_thue",
        thoiDiem: new Date("2026-12-01T10:00:00+07:00"),
        cacDong: [{ maHang: "NUOC-01", soLuong: 1 }],
      }),
    ).toThrow(/bán đứt/i);

    kho.choThue({
      maPhieu: "CT-002",
      loaiPhieu: "cho_thue",
      thoiDiem: new Date("2026-12-01T10:05:00+07:00"),
      cacDong: [{ maHang: "VOT-01", soLuong: 2 }],
    });

    expect(() =>
      kho.choThue({
        maPhieu: "CT-ERR-2",
        loaiPhieu: "cho_thue",
        thoiDiem: new Date("2026-12-01T10:10:00+07:00"),
        cacDong: [{ maHang: "VOT-01", soLuong: 9 }],
      }),
    ).toThrow(/khả dụng/i);

    expect(() =>
      kho.nhanTra({
        maPhieu: "NT-ERR-1",
        loaiPhieu: "tra",
        thoiDiem: new Date("2026-12-01T11:00:00+07:00"),
        cacDong: [{ maHang: "VOT-01", soLuong: 3 }],
      }),
    ).toThrow(/vượt quá/i);

    expect(() =>
      kho.nhanTra({
        maPhieu: "NT-ERR-2",
        loaiPhieu: "tra",
        thoiDiem: new Date("2026-12-01T11:05:00+07:00"),
        cacDong: [{ maHang: "NUOC-01", soLuong: 1 }],
      }),
    ).toThrow(/bán đứt/i);
  });

  it("T9: báo hỏng giảm tồn kho, giữ bất biến 0 <= soLuongKhaDung <= tonKho và lưu phiếu báo hỏng", () => {
    const kho = taoKhoMau();

    // Cho thuê 2 vợt: tonKho=10, khaDung=8
    kho.choThue({
      maPhieu: "CT-010",
      loaiPhieu: "cho_thue",
      thoiDiem: new Date("2026-12-01T14:00:00+07:00"),
      cacDong: [{ maHang: "VOT-01", soLuong: 2 }],
    });

    // Trả 1 vợt lành (ton=10, khaDung=9), báo hỏng 1 vợt đang thuê (ton=9, khaDung=9)
    kho.nhanTra({
      maPhieu: "NT-010",
      loaiPhieu: "tra",
      thoiDiem: new Date("2026-12-01T16:00:00+07:00"),
      cacDong: [{ maHang: "VOT-01", soLuong: 1 }],
    });
    kho.baoHong({
      maPhieu: "BH-010",
      loaiPhieu: "bao_hong",
      thoiDiem: new Date("2026-12-01T16:01:00+07:00"),
      cacDong: [{ maHang: "VOT-01", soLuong: 1 }],
      ghiChu: "Gãy khung khi trả vợt",
    });

    expect(kho.layMatHang("VOT-01")).toMatchObject({
      tonKho: 9,
      soLuongKhaDung: 9,
    });

    // Báo hỏng hàng nằm tại kho phải kéo giảm cả khả dụng để 0 <= soLuongKhaDung <= tonKho
    kho.baoHong({
      maPhieu: "BH-011",
      loaiPhieu: "bao_hong",
      thoiDiem: new Date("2026-12-01T16:30:00+07:00"),
      cacDong: [{ maHang: "VOT-01", soLuong: 2 }],
    });

    expect(kho.layMatHang("VOT-01")).toMatchObject({
      tonKho: 7,
      soLuongKhaDung: 7,
    });

    // Không cho báo hỏng vượt tồn kho
    expect(() =>
      kho.baoHong({
        maPhieu: "BH-ERR",
        loaiPhieu: "bao_hong",
        thoiDiem: new Date("2026-12-01T16:35:00+07:00"),
        cacDong: [{ maHang: "VOT-01", soLuong: 8 }],
      }),
    ).toThrow(/vượt quá/i);
  });

  it("E4: danh sách cảnh báo liệt kê các mặt hàng chạm hoặc dưới mức tồn tối thiểu", () => {
    const kho = taoKhoMau();
    expect(kho.danhSachCanhBao()).toEqual([]);

    kho.xuatKho({
      maPhieu: "PX-CB",
      loaiPhieu: "xuat",
      thoiDiem: new Date("2026-12-01T17:00:00+07:00"),
      cacDong: [{ maHang: "NUOC-01", soLuong: 15 }], // còn 5 == mucCanhBao(5)
    });

    const canhBao = kho.danhSachCanhBao();
    expect(canhBao).toHaveLength(1);
    expect(canhBao[0]?.maHang).toBe("NUOC-01");
  });

  it("từ chối trùng mã phiếu, số lượng không hợp lệ, mã hàng không tồn tại và dữ liệu khởi tạo sai", () => {
    const kho = taoKhoMau();

    kho.nhapKho({
      maPhieu: "PN-DUP",
      loaiPhieu: "nhap",
      thoiDiem: new Date("2026-12-01T08:00:00+07:00"),
      cacDong: [{ maHang: "NUOC-01", soLuong: 1 }],
    });

    expect(() =>
      kho.xuatKho({
        maPhieu: "PN-DUP",
        loaiPhieu: "xuat",
        thoiDiem: new Date("2026-12-01T08:05:00+07:00"),
        cacDong: [{ maHang: "NUOC-01", soLuong: 1 }],
      }),
    ).toThrow(/tồn tại/i);

    expect(() =>
      kho.nhapKho({
        maPhieu: "PN-0",
        loaiPhieu: "nhap",
        thoiDiem: new Date("2026-12-01T08:10:00+07:00"),
        cacDong: [{ maHang: "NUOC-01", soLuong: 0 }],
      }),
    ).toThrow(/số nguyên lớn hơn 0/i);

    expect(() =>
      kho.nhapKho({
        maPhieu: "PN-FLOAT",
        loaiPhieu: "nhap",
        thoiDiem: new Date("2026-12-01T08:12:00+07:00"),
        cacDong: [{ maHang: "NUOC-01", soLuong: 1.5 }],
      }),
    ).toThrow(/số nguyên lớn hơn 0/i);

    expect(() =>
      kho.nhapKho({
        maPhieu: "PN-UNKNOWN",
        loaiPhieu: "nhap",
        thoiDiem: new Date("2026-12-01T08:15:00+07:00"),
        cacDong: [{ maHang: "KHONG-CO", soLuong: 1 }],
      }),
    ).toThrow(/không tìm thấy/i);

    expect(() =>
      kho.nhapKho({
        maPhieu: "PN-MISMATCH",
        loaiPhieu: "xuat",
        thoiDiem: new Date("2026-12-01T08:20:00+07:00"),
        cacDong: [{ maHang: "NUOC-01", soLuong: 1 }],
      }),
    ).toThrow(/loại phiếu/i);

    expect(
      () =>
        new Kho([
          {
            maHang: "ERR-01",
            tenHang: "Lỗi tồn âm",
            loai: "ban_dut",
            tonKho: -1,
            soLuongKhaDung: 0,
            mucCanhBao: 0,
          },
        ]),
    ).toThrow(/tồn kho/i);

    expect(
      () =>
        new Kho([
          {
            maHang: "ERR-02",
            tenHang: "Lỗi khả dụng vượt tồn",
            loai: "cho_thue",
            tonKho: 3,
            soLuongKhaDung: 4,
            mucCanhBao: 1,
          },
        ]),
    ).toThrow(/khả dụng/i);

    expect(kho.layMatHang("KHONG-CO")).toBeUndefined();
  });
});

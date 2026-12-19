import { describe, expect, it } from "vitest";
import {
  chuanHoaDuongDanAnToan,
  docLuaChonLichTuSearchParams,
  docMonHopLe,
  taoDuongDanLichTrong,
  timNgayMoCuaGanNhat,
} from "./booking-url";
import type { GioMoCuaItem } from "./types";

describe("chuanHoaDuongDanAnToan", () => {
  it("chấp nhận đường dẫn nội bộ hợp lệ", () => {
    expect(chuanHoaDuongDanAnToan("/lich-trong?ngay=2026-11-20&sanId=s1&tu=480&den=540")).toBe(
      "/lich-trong?ngay=2026-11-20&sanId=s1&tu=480&den=540",
    );
    expect(chuanHoaDuongDanAnToan("  /quan-ly  ")).toBe("/quan-ly");
  });

  it("chặn URL ngoài, protocol-relative và ký tự điều khiển", () => {
    expect(chuanHoaDuongDanAnToan("https://evil.com")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan("//evil.com/phish")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan("/\\evil.com")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan("javascript:alert(1)")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan("/lich-trong\r\nSet-Cookie:a=1")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan(null)).toBeUndefined();
  });

  it("chặn tab/ký tự điều khiển mà trình duyệt bỏ qua khi phân giải URL (open redirect)", () => {
    // Trình duyệt xóa \t trước khi phân giải: "/\t/evil.com" thành "//evil.com".
    expect(chuanHoaDuongDanAnToan("/\t/evil.com")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan("/\t\\evil.com")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan("/\u007f/evil.com")).toBeUndefined();
    expect(chuanHoaDuongDanAnToan("/quan-ly\\..\\evil")).toBeUndefined();
  });
});

describe("docMonHopLe & docLuaChonLichTuSearchParams", () => {
  it("chuẩn hóa môn thể thao hợp lệ và fallback tat_ca", () => {
    expect(docMonHopLe("cau_long")).toBe("cau_long");
    expect(docMonHopLe("pickleball")).toBe("pickleball");
    expect(docMonHopLe("tennis")).toBe("tennis");
    expect(docMonHopLe("bong_da")).toBe("tat_ca");
  });

  it("khôi phục lựa chọn đặt sân hợp lệ từ searchParams", () => {
    expect(
      docLuaChonLichTuSearchParams(
        {
          ngay: "2026-11-20",
          mon: "pickleball",
          sanId: "san-p1",
          tu: "540",
          den: "600",
        },
        "2026-11-18",
      ),
    ).toEqual({
      ngay: "2026-11-20",
      mon: "pickleball",
      sanId: "san-p1",
      tuPhut: 540,
      denPhut: 600,
    });
  });

  it("bỏ qua lựa chọn giờ/sân không hợp lệ nhưng vẫn giữ ngày/môn hợp lệ", () => {
    expect(
      docLuaChonLichTuSearchParams(
        {
          ngay: "2026-11-20",
          mon: "cau_long",
          sanId: "san-c1",
          tu: "600",
          den: "540",
        },
        "2026-11-18",
      ),
    ).toEqual({
      ngay: "2026-11-20",
      mon: "cau_long",
      sanId: null,
      tuPhut: null,
      denPhut: null,
    });

    expect(
      docLuaChonLichTuSearchParams({ ngay: "invalid-date", mon: "unknown" }, "2026-11-18"),
    ).toEqual({
      ngay: "2026-11-18",
      mon: "tat_ca",
      sanId: null,
      tuPhut: null,
      denPhut: null,
    });
  });

  it("tạo URL lịch trống giữ trạng thái chọn sân", () => {
    expect(
      taoDuongDanLichTrong({
        ngay: "2026-11-20",
        mon: "tennis",
        sanId: "san-t1",
        tuPhut: 480,
        denPhut: 570,
      }),
    ).toBe("/lich-trong?ngay=2026-11-20&mon=tennis&sanId=san-t1&tu=480&den=570");
  });
});

describe("timNgayMoCuaGanNhat", () => {
  const mauGioMoCua: GioMoCuaItem[] = [
    {
      id: "cn",
      thu_trong_tuan: 0,
      mua: "mac_dinh",
      hieu_luc_tu: "2026-01-01",
      het_han_tu: null,
      gio_mo_phut: 360,
      gio_dong_phut: 1320,
      dang_mo_cua: false,
    },
    {
      id: "t2",
      thu_trong_tuan: 1,
      mua: "mac_dinh",
      hieu_luc_tu: "2026-01-01",
      het_han_tu: null,
      gio_mo_phut: 360,
      gio_dong_phut: 1320,
      dang_mo_cua: true,
    },
  ];

  it("tìm thấy ngày mở cửa tiếp theo sau ngày đóng cửa", () => {
    // 2026-11-22 là Chủ Nhật (thu=0, đóng cửa) -> thứ Hai 2026-11-23 mở cửa
    expect(timNgayMoCuaGanNhat({ gioMoCua: mauGioMoCua, ngayBatDau: "2026-11-22" })).toBe(
      "2026-11-23",
    );
  });

  it("trả về null khi toàn bộ khung tìm kiếm đều đóng cửa", () => {
    expect(
      timNgayMoCuaGanNhat({
        gioMoCua: [mauGioMoCua[0]],
        ngayBatDau: "2026-11-22",
      }),
    ).toBeNull();
  });
});

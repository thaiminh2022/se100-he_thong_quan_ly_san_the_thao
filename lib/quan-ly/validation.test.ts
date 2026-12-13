import { describe, expect, it } from "vitest";
import {
  chuanHoaVaKiemTraBangGia,
  chuanHoaVaKiemTraGioMoCua,
  chuanHoaVaKiemTraSan,
  formatPhutSangGio,
  parseGioSangPhut,
  phanTichLoiPostgresQuanLy,
  type CauHinhGioMoCua,
  type DongBangGia,
} from "./validation";

describe("lib/quan-ly validation", () => {
  it("chuẩn hóa giờ HH:MM <-> phút chính xác kể cả 24:00", () => {
    expect(parseGioSangPhut("06:00")).toBe(360);
    expect(parseGioSangPhut("22:30")).toBe(1350);
    expect(parseGioSangPhut("24:00")).toBe(1440);
    expect(parseGioSangPhut("24:30")).toBeNull();
    expect(parseGioSangPhut("invalid")).toBeNull();
    expect(formatPhutSangGio(360)).toBe("06:00");
    expect(formatPhutSangGio(1440)).toBe("24:00");
  });

  it("kiểm tra dữ liệu sân hợp lệ và từ chối dữ liệu sai", () => {
    const hopLe = chuanHoaVaKiemTraSan({
      maSan: " cl-11 ",
      tenSan: "Sân Cầu lông 11",
      loaiMon: "cau_long",
      sucChua: 4,
      viTri: "Nhà A - Tầng 2",
      anhUrl: null,
      trangThai: "trong",
      demVeSinhPhut: 15,
      ghiChu: "  Mới lắp thảm  ",
    });

    expect(hopLe).toEqual({
      ok: true,
      data: {
        ma_san: "CL-11",
        ten_san: "Sân Cầu lông 11",
        loai_mon: "cau_long",
        suc_chua: 4,
        vi_tri: "Nhà A - Tầng 2",
        anh_url: null,
        trang_thai: "trong",
        dem_ve_sinh_phut: 15,
        ghi_chu: "Mới lắp thảm",
      },
    });

    const loiSucChua = chuanHoaVaKiemTraSan({
      maSan: "CL-12",
      tenSan: "Sân 12",
      loaiMon: "cau_long",
      sucChua: 0,
      viTri: "Nhà A",
      anhUrl: null,
      trangThai: "trong",
      demVeSinhPhut: 0,
      ghiChu: null,
    });
    expect(loiSucChua.ok).toBe(false);
  });

  it("tái sử dụng BangGia để phát hiện chồng khung giờ và ngày hiệu lực", () => {
    const hienCo: DongBangGia[] = [
      {
        id: "bg-1",
        maBangGia: "BG-CL-THUONG-TD",
        loaiMon: "cau_long",
        loaiNgay: "thuong",
        tuPhut: 360,
        denPhut: 1020,
        donGiaGio: 80000,
        hieuLucTu: "2026-01-01",
        hetHanTu: null,
      },
    ];

    const biChong = chuanHoaVaKiemTraBangGia(
      {
        maBangGia: "BG-CL-THUONG-TEST",
        loaiMon: "cau_long",
        loaiNgay: "thuong",
        tuPhut: 960,
        denPhut: 1200,
        donGiaGio: 100000,
        hieuLucTu: "2026-06-01",
        hetHanTu: null,
      },
      hienCo,
    );
    expect(biChong.ok).toBe(false);

    // Cho phép sửa chính bản ghi đó hoặc thêm dòng khác loại ngày / không chồng khung giờ
    const suaChinhNo = chuanHoaVaKiemTraBangGia(
      {
        maBangGia: "BG-CL-THUONG-TD",
        loaiMon: "cau_long",
        loaiNgay: "thuong",
        tuPhut: 360,
        denPhut: 1020,
        donGiaGio: 90000,
        hieuLucTu: "2026-01-01",
        hetHanTu: null,
      },
      hienCo,
      "bg-1",
    );
    expect(suaChinhNo.ok).toBe(true);

    const khongChong = chuanHoaVaKiemTraBangGia(
      {
        maBangGia: "BG-CL-THUONG-CD",
        loaiMon: "cau_long",
        loaiNgay: "thuong",
        tuPhut: 1020,
        denPhut: 1320,
        donGiaGio: 120000,
        hieuLucTu: "2026-01-01",
        hetHanTu: null,
      },
      hienCo,
    );
    expect(khongChong.ok).toBe(true);
  });

  it("kiểm tra giờ mở cửa và phát hiện chồng ngày hiệu lực theo thứ", () => {
    const hienCo: CauHinhGioMoCua[] = [
      {
        id: "gmc-1",
        thuTrongTuan: 1,
        mua: "mac_dinh",
        hieuLucTu: "2026-01-01",
        hetHanTu: "2026-06-01",
        gioMoPhut: 360,
        gioDongPhut: 1320,
        dangMoCua: true,
      },
    ];

    const biChong = chuanHoaVaKiemTraGioMoCua(
      {
        thuTrongTuan: 1,
        mua: "he",
        hieuLucTu: "2026-05-01",
        hetHanTu: "2026-09-01",
        gioMoPhut: 330,
        gioDongPhut: 1380,
        dangMoCua: true,
      },
      hienCo,
    );
    expect(biChong.ok).toBe(false);

    const noiTiep = chuanHoaVaKiemTraGioMoCua(
      {
        thuTrongTuan: 1,
        mua: "he",
        hieuLucTu: "2026-06-01",
        hetHanTu: "2026-09-01",
        gioMoPhut: 330,
        gioDongPhut: 1380,
        dangMoCua: true,
      },
      hienCo,
    );
    expect(noiTiep.ok).toBe(true);
  });

  it("chuyển mã lỗi Postgres 23P01 và 23505 sang thông báo tiếng Việt", () => {
    expect(phanTichLoiPostgresQuanLy({ code: "23P01", message: "exclusion" }, "bang_gia")).toMatch(
      /chồng/i,
    );
    expect(
      phanTichLoiPostgresQuanLy({ code: "23P01", message: "exclusion" }, "gio_mo_cua"),
    ).toMatch(/chồng/i);
    expect(phanTichLoiPostgresQuanLy({ code: "23505", message: "unique" }, "san")).toMatch(
      /tồn tại/i,
    );
  });
});

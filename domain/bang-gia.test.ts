import { describe, expect, it } from "vitest";
import { BangGia, type DongGia } from "./bang-gia";

// Giờ Asia/Ho_Chi_Minh = UTC+7. Helper tạo Date từ giờ địa phương.
const gio = (ngay: string, hhmm: string) => new Date(`${ngay}T${hhmm}:00+07:00`);

const dong = (
  ghiDe: Partial<DongGia> & Pick<DongGia, "tuPhut" | "denPhut" | "donGiaGio">,
): DongGia => ({
  loaiNgay: "thuong",
  hieuLucTu: "2026-01-01",
  hetHanTu: null,
  ...ghiDe,
});

// 2026-12-09 là thứ Tư, 2026-12-12 là thứ Bảy.
const bangGia = new BangGia(
  [
    dong({ tuPhut: 6 * 60, denPhut: 17 * 60, donGiaGio: 100_000 }),
    dong({ tuPhut: 17 * 60, denPhut: 22 * 60, donGiaGio: 150_000 }),
    dong({ tuPhut: 6 * 60, denPhut: 22 * 60, donGiaGio: 180_000, loaiNgay: "cuoi_tuan" }),
    dong({ tuPhut: 6 * 60, denPhut: 22 * 60, donGiaGio: 250_000, loaiNgay: "le" }),
  ],
  { ngayLe: ["2026-12-10"] },
);

describe("BangGia", () => {
  it("giờ thường và giờ vàng cho giá khác nhau", () => {
    expect(bangGia.tinhGia(gio("2026-12-09", "08:00"), gio("2026-12-09", "09:00"))).toBe(100_000);
    expect(bangGia.tinhGia(gio("2026-12-09", "18:00"), gio("2026-12-09", "19:00"))).toBe(150_000);
  });

  it("tính theo bước 30 phút", () => {
    expect(bangGia.tinhGia(gio("2026-12-09", "08:00"), gio("2026-12-09", "08:30"))).toBe(50_000);
    expect(bangGia.tinhGia(gio("2026-12-09", "08:00"), gio("2026-12-09", "09:30"))).toBe(150_000);
  });

  it("lượt đặt vắt qua hai khung giờ cộng giá từng phần", () => {
    // 16:00–18:00: 1 giờ thường + 1 giờ vàng
    expect(bangGia.tinhGia(gio("2026-12-09", "16:00"), gio("2026-12-09", "18:00"))).toBe(250_000);
  });

  it("cuối tuần dùng giá cuối tuần", () => {
    expect(bangGia.tinhGia(gio("2026-12-12", "08:00"), gio("2026-12-12", "09:00"))).toBe(180_000);
  });

  it("ngày lễ ưu tiên hơn ngày thường", () => {
    expect(bangGia.tinhGia(gio("2026-12-10", "08:00"), gio("2026-12-10", "09:00"))).toBe(250_000);
  });

  it("ngày lễ rơi vào cuối tuần vẫn dùng giá lễ", () => {
    const b = new BangGia(bangGia.cacDong, { ngayLe: ["2026-12-12"] });
    expect(b.tinhGia(gio("2026-12-12", "08:00"), gio("2026-12-12", "09:00"))).toBe(250_000);
  });

  it("xác định loại ngày theo múi giờ Asia/Ho_Chi_Minh", () => {
    // 2026-12-12 20:00 UTC = 03:00 ngày 13/12 (Chủ nhật) giờ VN
    expect(bangGia.loaiNgay(new Date("2026-12-12T20:00:00Z"))).toBe("cuoi_tuan");
    expect(bangGia.loaiNgay(new Date("2026-12-08T20:00:00Z"))).toBe("thuong");
  });

  it("chỉ dùng dòng giá còn hiệu lực tại ngày chơi", () => {
    const b = new BangGia([
      dong({ tuPhut: 0, denPhut: 1440, donGiaGio: 100_000, hetHanTu: "2026-12-10" }),
      dong({ tuPhut: 0, denPhut: 1440, donGiaGio: 120_000, hieuLucTu: "2026-12-10" }),
    ]);
    expect(b.tinhGia(gio("2026-12-09", "08:00"), gio("2026-12-09", "09:00"))).toBe(100_000);
    expect(b.tinhGia(gio("2026-12-10", "08:00"), gio("2026-12-10", "09:00"))).toBe(120_000);
  });

  it("đổi bảng giá không đổi giá lượt đã tính (bản chụp giá)", () => {
    const giaCu = bangGia.tinhGia(gio("2026-12-09", "08:00"), gio("2026-12-09", "09:00"));
    const bangMoi = new BangGia([dong({ tuPhut: 0, denPhut: 1440, donGiaGio: 999_000 })]);
    expect(bangMoi.tinhGia(gio("2026-12-09", "08:00"), gio("2026-12-09", "09:00"))).toBe(999_000);
    expect(giaCu).toBe(100_000);
  });

  it("từ chối khoảng giờ không hợp lệ", () => {
    expect(() => bangGia.tinhGia(gio("2026-12-09", "09:00"), gio("2026-12-09", "09:00"))).toThrow(
      /Giờ bắt đầu phải nhỏ hơn giờ kết thúc/,
    );
    expect(() => bangGia.tinhGia(gio("2026-12-09", "09:00"), gio("2026-12-09", "09:20"))).toThrow(
      /bội số của 30 phút/,
    );
    expect(() => bangGia.tinhGia(gio("2026-12-09", "23:00"), gio("2026-12-10", "00:30"))).toThrow(
      /trong cùng một ngày/,
    );
  });

  it("từ chối khi có khoảng giờ chưa có giá", () => {
    expect(() => bangGia.tinhGia(gio("2026-12-09", "05:00"), gio("2026-12-09", "06:00"))).toThrow(
      /Chưa có bảng giá/,
    );
  });

  it("từ chối dòng giá sai: đơn giá không phải số nguyên không âm, khung giờ ngược, hiệu lực ngược", () => {
    expect(() => new BangGia([dong({ tuPhut: 0, denPhut: 60, donGiaGio: -1 })])).toThrow(/đơn giá/);
    expect(() => new BangGia([dong({ tuPhut: 0, denPhut: 60, donGiaGio: 1.5 })])).toThrow(
      /đơn giá/,
    );
    expect(() => new BangGia([dong({ tuPhut: 60, denPhut: 60, donGiaGio: 1 })])).toThrow(
      /khung giờ/,
    );
    expect(
      () =>
        new BangGia([
          dong({
            tuPhut: 0,
            denPhut: 60,
            donGiaGio: 1,
            hieuLucTu: "2026-12-10",
            hetHanTu: "2026-12-01",
          }),
        ]),
    ).toThrow(/ngày hiệu lực/);
  });

  it("từ chối hai dòng giá chồng khung giờ cùng loại ngày và cùng thời gian hiệu lực", () => {
    expect(
      () =>
        new BangGia([
          dong({ tuPhut: 0, denPhut: 600, donGiaGio: 1 }),
          dong({ tuPhut: 300, denPhut: 900, donGiaGio: 2 }),
        ]),
    ).toThrow(/chồng/);
  });

  it("tiền luôn là số nguyên", () => {
    const b = new BangGia([dong({ tuPhut: 0, denPhut: 1440, donGiaGio: 99_999 })]);
    expect(
      Number.isInteger(b.tinhGia(gio("2026-12-09", "08:00"), gio("2026-12-09", "08:30"))),
    ).toBe(true);
  });
});

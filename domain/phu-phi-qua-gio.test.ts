import { describe, expect, it } from "vitest";
import { PhuPhiQuaGio } from "./phu-phi-qua-gio";

describe("domain/phu-phi-qua-gio", () => {
  const boTinh = new PhuPhiQuaGio({ nguongPhut: 15, buocPhut: 30 });
  const batDau = new Date("2026-12-27T08:00:00+07:00");
  const ketThuc = new Date("2026-12-27T10:00:00+07:00");

  it("không cảnh báo khi chưa vượt ngưỡng 15 phút", () => {
    const kq = boTinh.tinhDeXuat({
      batDau,
      ketThuc,
      thoiDiemKiemTra: new Date("2026-12-27T10:15:00+07:00"),
      tienSan: 160_000,
      sanKeTiepTrong: true,
    });
    expect(kq.canCanhBao).toBe(false);
    expect(kq.phuPhiDeXuat).toBe(0);
  });

  it("đề xuất phụ phí theo bội số 30 phút khi quá ngưỡng và sân kế trống", () => {
    const kq = boTinh.tinhDeXuat({
      batDau,
      ketThuc,
      thoiDiemKiemTra: new Date("2026-12-27T10:20:00+07:00"),
      tienSan: 160_000, // 80.000đ/giờ => 1 block 30p = 40.000đ
      sanKeTiepTrong: true,
    });
    expect(kq.canCanhBao).toBe(true);
    expect(kq.soPhutQuaGio).toBe(20);
    expect(kq.phuPhiDeXuat).toBe(40_000);
  });

  it("cảnh báo trả sân ngay khi sân kế tiếp đã có người đặt", () => {
    const kq = boTinh.tinhDeXuat({
      batDau,
      ketThuc,
      thoiDiemKiemTra: new Date("2026-12-27T10:25:00+07:00"),
      tienSan: 160_000,
      sanKeTiepTrong: false,
    });
    expect(kq.canCanhBao).toBe(true);
    expect(kq.sanKeTiepTrong).toBe(false);
    expect(kq.phuPhiDeXuat).toBe(0);
    expect(kq.thongDiep).toMatch(/sân kế tiếp đã có lịch/);
  });
});

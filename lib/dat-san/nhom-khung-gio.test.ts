import { describe, expect, it } from "vitest";
import {
  daoTrangThaiOChon,
  gomOChonThanhCacKhoang,
  tachKhoangThanhCacO,
  xoaKhoangKhoiOChon,
} from "./nhom-khung-gio";

describe("nhom-khung-gio", () => {
  it("gom các ô liền kề cùng sân thành 1 khoảng duy nhất", () => {
    const cacO = [
      { sanId: "s1", phut: 510 },
      { sanId: "s1", phut: 480 },
      { sanId: "s1", phut: 540 },
    ];
    expect(gomOChonThanhCacKhoang(cacO, 30)).toEqual([{ sanId: "s1", tuPhut: 480, denPhut: 570 }]);
  });

  it("tách các ô không liên tiếp cùng sân thành nhiều khoảng riêng", () => {
    const cacO = [
      { sanId: "s1", phut: 480 },
      { sanId: "s1", phut: 510 },
      { sanId: "s1", phut: 600 },
      { sanId: "s1", phut: 630 },
    ];
    expect(gomOChonThanhCacKhoang(cacO, 30)).toEqual([
      { sanId: "s1", tuPhut: 480, denPhut: 540 },
      { sanId: "s1", tuPhut: 600, denPhut: 660 },
    ]);
  });

  it("hỗ trợ chọn đồng thời nhiều sân khác nhau", () => {
    const cacO = [
      { sanId: "s1", phut: 480 },
      { sanId: "s2", phut: 480 },
      { sanId: "s2", phut: 510 },
    ];
    expect(gomOChonThanhCacKhoang(cacO, 30)).toEqual([
      { sanId: "s1", tuPhut: 480, denPhut: 510 },
      { sanId: "s2", tuPhut: 480, denPhut: 540 },
    ]);
  });

  it("bỏ chọn ô giữa sẽ tự tách thành 2 khoảng không liên tiếp", () => {
    const banDau = tachKhoangThanhCacO("s1", 480, 570, 30);
    const sauKhiBo = daoTrangThaiOChon(banDau, "s1", 510);
    expect(gomOChonThanhCacKhoang(sauKhiBo, 30)).toEqual([
      { sanId: "s1", tuPhut: 480, denPhut: 510 },
      { sanId: "s1", tuPhut: 540, denPhut: 570 },
    ]);
  });

  it("xóa đúng 1 khoảng ra khỏi danh sách chọn nhiều khoảng", () => {
    const cacO = [
      ...tachKhoangThanhCacO("s1", 480, 540, 30),
      ...tachKhoangThanhCacO("s1", 600, 660, 30),
    ];
    const conLai = xoaKhoangKhoiOChon(cacO, { sanId: "s1", tuPhut: 480, denPhut: 540 });
    expect(gomOChonThanhCacKhoang(conLai, 30)).toEqual([
      { sanId: "s1", tuPhut: 600, denPhut: 660 },
    ]);
  });
});

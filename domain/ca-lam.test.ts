import { describe, expect, it } from "vitest";
import { CaLam } from "./ca-lam";

describe("CaLam", () => {
  it("chốt ca khớp số dự kiến không yêu cầu lý do và có trạng thái khong_chenh_lech", () => {
    const ca = new CaLam({
      maCa: "CA-20261213-01",
      nhanVienId: "NV-002",
      tienMatDauCa: 500_000,
    });

    ca.ghiNhanGiaoDich({ loai: "thu", phuongThuc: "tien_mat", soTien: 300_000 });
    ca.ghiNhanGiaoDich({ loai: "thu", phuongThuc: "pos_gia_lap", soTien: 200_000 });
    ca.ghiNhanGiaoDich({ loai: "thu", phuongThuc: "qr_tinh_gia_lap", soTien: 150_000 });

    const ketQua = ca.chotCa({
      thucTeTienMat: 800_000,
      thucTePos: 200_000,
      thucTeQr: 150_000,
    });

    expect(ketQua.tongChenhLech).toBe(0);
    expect(ketQua.trangThaiXuLy).toBe("khong_chenh_lech");
    expect(ca.trangThai).toBe("da_chot");
  });

  it("T11: chốt ca có chênh lệch tiền mặt bắt buộc nhập lý do và người phụ trách", () => {
    const ca = new CaLam({
      maCa: "CA-20261213-02",
      nhanVienId: "NV-002",
      tienMatDauCa: 500_000,
    });

    ca.ghiNhanGiaoDich({ loai: "thu", phuongThuc: "tien_mat", soTien: 400_000 });

    expect(() =>
      ca.chotCa({
        thucTeTienMat: 850_000,
        thucTePos: 0,
        thucTeQr: 0,
      }),
    ).toThrow(/lý do/i);

    expect(() =>
      ca.chotCa({
        thucTeTienMat: 850_000,
        thucTePos: 0,
        thucTeQr: 0,
        lyDoChenhLech: "Thối nhầm tiền mặt",
      }),
    ).toThrow(/người phụ trách/i);

    const ketQua = ca.chotCa({
      thucTeTienMat: 850_000,
      thucTePos: 0,
      thucTeQr: 0,
      lyDoChenhLech: "Thối nhầm tiền mặt",
      nguoiPhuTrachId: "NV-002",
    });

    expect(ketQua.chenhLechTienMat).toBe(-50_000);
    expect(ketQua.trangThaiXuLy).toBe("cho_xu_ly");

    ca.danhDauDaXuLyChenhLech();
    expect(ca.trangThaiXuLy).toBe("da_xu_ly");
  });

  it("không cho ghi giao dịch hoặc chốt lại sau khi ca đã chốt", () => {
    const ca = new CaLam({
      maCa: "CA-20261213-03",
      nhanVienId: "NV-002",
      tienMatDauCa: 0,
    });

    ca.chotCa({ thucTeTienMat: 0, thucTePos: 0, thucTeQr: 0 });

    expect(() =>
      ca.ghiNhanGiaoDich({ loai: "thu", phuongThuc: "tien_mat", soTien: 100_000 }),
    ).toThrow(/đã chốt/i);
    expect(() => ca.chotCa({ thucTeTienMat: 0, thucTePos: 0, thucTeQr: 0 })).toThrow(
      /đã được chốt/i,
    );
  });

  it("hoàn tiền trong ca trừ vào số dự kiến đúng kênh (tiền mặt hoàn ra khỏi két)", () => {
    const ca = new CaLam({ maCa: "CA-20261219-01", nhanVienId: "NV-002", tienMatDauCa: 500_000 });

    ca.ghiNhanGiaoDich({ loai: "thu", phuongThuc: "tien_mat", soTien: 300_000 });
    ca.ghiNhanGiaoDich({ loai: "thu", phuongThuc: "pos_gia_lap", soTien: 200_000 });
    ca.ghiNhanGiaoDich({ loai: "hoan", phuongThuc: "tien_mat", soTien: 100_000 });
    ca.ghiNhanGiaoDich({ loai: "hoan", phuongThuc: "pos_gia_lap", soTien: 50_000 });

    expect(ca.tongTienMatDuKienTrongKet).toBe(700_000);
    expect(ca.duKienPos).toBe(200_000); // số thu gộp; hoàn trừ khi đối soát
    expect(ca.duKienHoanTien).toBe(150_000);

    const ketQua = ca.chotCa({ thucTeTienMat: 700_000, thucTePos: 150_000, thucTeQr: 0 });
    expect(ketQua.tongChenhLech).toBe(0);
    expect(ketQua.trangThaiXuLy).toBe("khong_chenh_lech");
  });
});

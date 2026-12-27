import { describe, expect, it } from "vitest";
import {
  DANH_MUC_THAM_SO,
  kiemTraGiaTriThamSo,
  kiemTraRangBuocCheoThamSo,
  taoBanGhiDongBoThamSo,
  timDinhNghiaThamSo,
} from "./tham-so";

describe("domain/tham-so", () => {
  it("chấp nhận các giá trị hợp lệ theo kiểu dữ liệu và miền giá trị", () => {
    expect(kiemTraGiaTriThamSo("buoc_thoi_gian_phut", "30")).toMatchObject({
      ok: true,
      giaTri: "30",
    });
    expect(kiemTraGiaTriThamSo("ty_le_coc_toi_thieu", "45")).toMatchObject({
      ok: true,
      giaTri: "45",
    });
    expect(kiemTraGiaTriThamSo("cong_thanh_toan_dang_loi", "true")).toMatchObject({
      ok: true,
      giaTri: "true",
    });
    expect(kiemTraGiaTriThamSo("phien_ban_dieu_khoan", " v2.0-2027-01-01 ")).toMatchObject({
      ok: true,
      giaTri: "v2.0-2027-01-01",
    });
  });

  it("từ chối khóa lạ, số thực, vượt ngưỡng và boolean sai", () => {
    expect(kiemTraGiaTriThamSo("khoa_khong_ton_tai", "1").ok).toBe(false);
    expect(kiemTraGiaTriThamSo("buoc_thoi_gian_phut", "25").ok).toBe(false);
    expect(kiemTraGiaTriThamSo("ty_le_coc_toi_thieu", "105").ok).toBe(false);
    expect(kiemTraGiaTriThamSo("ty_le_coc_toi_thieu", "-5").ok).toBe(false);
    expect(kiemTraGiaTriThamSo("thoi_gian_giu_cho_phut", "10.5").ok).toBe(false);
    expect(kiemTraGiaTriThamSo("cong_thanh_toan_dang_loi", "yes").ok).toBe(false);
    expect(kiemTraGiaTriThamSo("phien_ban_dieu_khoan", "   ").ok).toBe(false);
  });

  it("cưỡng chế thứ tự ngưỡng hạng hội viên và tỷ lệ khấu hao", () => {
    const hopLe = new Map([
      ["nguong_hang_dong", "100"],
      ["nguong_hang_bac", "500"],
      ["nguong_hang_vang", "1500"],
      ["khau_hao_hu_hong_nhe_pct", "30"],
      ["khau_hao_hu_hong_nang_pct", "70"],
      ["khau_hao_mat_pct", "100"],
    ]);
    expect(kiemTraRangBuocCheoThamSo(hopLe)).toBeNull();

    const saiHang = new Map(hopLe);
    saiHang.set("nguong_hang_bac", "100");
    expect(kiemTraRangBuocCheoThamSo(saiHang)).toMatch(/Đồng < Bạc < Vàng/);

    const saiKhauHao = new Map(hopLe);
    saiKhauHao.set("khau_hao_hu_hong_nhe_pct", "80");
    expect(kiemTraRangBuocCheoThamSo(saiKhauHao)).toMatch(/Hỏng nhẹ ≤ Hỏng nặng ≤ Mất/);
  });

  it("tạo thêm bản ghi đồng bộ cho các khóa có tên bí danh cũ trong RPC SQL", () => {
    const treCheckIn = timDinhNghiaThamSo("tre_check_in_vang_mat_phut")!;
    expect(taoBanGhiDongBoThamSo(treCheckIn, "20").map((r) => [r.khoa, r.gia_tri])).toEqual([
      ["tre_check_in_vang_mat_phut", "20"],
      ["tre_check_in_phut", "20"],
    ]);

    const diemPhat = timDinhNghiaThamSo("nguong_diem_phat_ep_coc")!;
    expect(taoBanGhiDongBoThamSo(diemPhat, "4").map((r) => [r.khoa, r.gia_tri])).toEqual([
      ["nguong_diem_phat_ep_coc", "4"],
      ["diem_phat_khoa_khong_coc", "4"],
    ]);

    const giuCho = timDinhNghiaThamSo("thoi_gian_giu_cho_phut")!;
    expect(taoBanGhiDongBoThamSo(giuCho, "15")).toHaveLength(1);
    expect(DANH_MUC_THAM_SO).toHaveLength(20);
  });
});

// BaoCao – tính toán doanh thu, tỷ lệ lấp đầy, giờ cao điểm/thấp điểm và dòng tiền thực thu (đặc tả I1–I3, T16).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export interface LuotDatBaoCao {
  readonly loaiMon: "cau_long" | "pickleball" | "tennis";
  readonly trangThai: string;
  readonly batDau: Date;
  readonly ketThuc: Date;
  readonly tienSan: number;
}

export interface GiaoDichBaoCao {
  readonly loai: "thu" | "hoan" | "dieu_chinh";
  readonly trangThai: "thanh_cong" | "cho_xu_ly" | "that_bai";
  readonly phuongThuc: string;
  readonly soTien: number;
}

export interface KetQuaBaoCaoKy {
  readonly soLuotHoanThanh: number;
  readonly doanhThuSan: number;
  readonly tongGioBan: number;
  readonly tyLeLapDayTatCaSan: number;
  readonly tyLeLapDaySanHoatDong: number;
  readonly gioThapDiem: number;
  readonly gioCaoDiem: number;
  readonly doanhThuThapDiem: number;
  readonly doanhThuCaoDiem: number;
}

export interface KetQuaDongTien {
  readonly tongThu: number;
  readonly tongHoan: number;
  readonly thucThuRong: number;
}

const OFFSET_VN_MS = 7 * 60 * 60 * 1000;

function layPhutTrongNgayVN(date: Date): number {
  const vn = new Date(date.getTime() + OFFSET_VN_MS);
  return vn.getUTCHours() * 60 + vn.getUTCMinutes();
}

function lamTron2(so: number): number {
  return Math.round(so * 100) / 100;
}

export class BaoCao {
  static tinhBaoCaoKy(dauVao: {
    readonly cacLuotDat: readonly LuotDatBaoCao[];
    readonly tongSan: number;
    readonly sanHoatDong: number;
    readonly gioMoMoiSanMoiNgay: number;
    readonly soNgay: number;
  }): KetQuaBaoCaoKy {
    const hoanThanh = dauVao.cacLuotDat.filter((ld) => ld.trangThai === "hoan_thanh");

    let doanhThuSan = 0;
    let tongPhutBan = 0;
    let phutThapDiem = 0;
    let phutCaoDiem = 0;
    let doanhThuThapDiem = 0;
    let doanhThuCaoDiem = 0;

    for (const ld of hoanThanh) {
      const tuPhut = layPhutTrongNgayVN(ld.batDau);
      const thoiLuongPhut = Math.round((ld.ketThuc.getTime() - ld.batDau.getTime()) / 60_000);
      const denPhut = tuPhut + thoiLuongPhut;

      const td = Math.max(0, Math.min(denPhut, 17 * 60) - Math.max(tuPhut, 6 * 60));
      const cd = Math.max(0, Math.min(denPhut, 22 * 60) - Math.max(tuPhut, 17 * 60));

      doanhThuSan += ld.tienSan;
      tongPhutBan += thoiLuongPhut;
      phutThapDiem += td;
      phutCaoDiem += cd;

      if (cd === 0) {
        doanhThuThapDiem += ld.tienSan;
      } else if (td === 0) {
        doanhThuCaoDiem += ld.tienSan;
      } else {
        const phanTd = Math.round((ld.tienSan * td) / thoiLuongPhut);
        doanhThuThapDiem += phanTd;
        doanhThuCaoDiem += ld.tienSan - phanTd;
      }
    }

    const tongGioBan = lamTron2(tongPhutBan / 60);
    const gioMoTatCa = dauVao.tongSan * dauVao.gioMoMoiSanMoiNgay * dauVao.soNgay;
    const gioMoHoatDong = dauVao.sanHoatDong * dauVao.gioMoMoiSanMoiNgay * dauVao.soNgay;

    return {
      soLuotHoanThanh: hoanThanh.length,
      doanhThuSan,
      tongGioBan,
      tyLeLapDayTatCaSan: gioMoTatCa > 0 ? lamTron2((tongGioBan / gioMoTatCa) * 100) : 0,
      tyLeLapDaySanHoatDong: gioMoHoatDong > 0 ? lamTron2((tongGioBan / gioMoHoatDong) * 100) : 0,
      gioThapDiem: lamTron2(phutThapDiem / 60),
      gioCaoDiem: lamTron2(phutCaoDiem / 60),
      doanhThuThapDiem,
      doanhThuCaoDiem,
    };
  }

  static tinhDongTien(cacGiaoDich: readonly GiaoDichBaoCao[]): KetQuaDongTien {
    let tongThu = 0;
    let tongHoan = 0;

    for (const gd of cacGiaoDich) {
      if (gd.trangThai !== "thanh_cong") continue;
      if (gd.loai === "thu") tongThu += gd.soTien;
      if (gd.loai === "hoan") tongHoan += gd.soTien;
    }

    return {
      tongThu,
      tongHoan,
      thucThuRong: tongThu - tongHoan,
    };
  }

  static tinhTyLeHuyVaVangMat(dauVao: {
    readonly tongLuotMauSo: number;
    readonly soLuotHuy: number;
    readonly soLuotVangMat: number;
  }): { readonly tyLeHuyPct: number; readonly tyLeVangMatPct: number } {
    const mau = Math.max(0, dauVao.tongLuotMauSo);
    if (mau === 0) {
      return { tyLeHuyPct: 0, tyLeVangMatPct: 0 };
    }
    return {
      tyLeHuyPct: lamTron2((dauVao.soLuotHuy / mau) * 100),
      tyLeVangMatPct: lamTron2((dauVao.soLuotVangMat / mau) * 100),
    };
  }

  static tinhBienLoiNhuan(dauVao: { readonly tongDoanhThu: number; readonly tongChiPhi: number }): {
    readonly loiNhuan: number;
    readonly bienLoiNhuanPct: number;
  } {
    const loiNhuan = dauVao.tongDoanhThu - dauVao.tongChiPhi;
    const bienLoiNhuanPct =
      dauVao.tongDoanhThu > 0 ? lamTron2((loiNhuan / dauVao.tongDoanhThu) * 100) : 0;
    return { loiNhuan, bienLoiNhuanPct };
  }
}

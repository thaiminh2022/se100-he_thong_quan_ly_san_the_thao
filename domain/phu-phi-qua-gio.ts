// PhuPhiQuaGio – đề xuất phụ phí khi khách chơi quá giờ (đặc tả mục 6.1).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export interface KetQuaPhuPhiQuaGio {
  readonly canCanhBao: boolean;
  readonly soPhutQuaGio: number;
  readonly sanKeTiepTrong: boolean;
  readonly phuPhiDeXuat: number;
  readonly thongDiep: string | null;
}

export class PhuPhiQuaGio {
  readonly nguongPhut: number;
  readonly buocPhut: number;

  constructor(tuyChon: { readonly nguongPhut?: number; readonly buocPhut?: number } = {}) {
    const nguongPhut = tuyChon.nguongPhut ?? 15;
    const buocPhut = tuyChon.buocPhut ?? 30;
    if (!Number.isInteger(nguongPhut) || nguongPhut < 0) {
      throw new Error("Ngưỡng quá giờ phải là số nguyên phút không âm.");
    }
    if (!Number.isInteger(buocPhut) || buocPhut <= 0) {
      throw new Error("Bước thời gian tính phụ phí phải là số nguyên dương.");
    }
    this.nguongPhut = nguongPhut;
    this.buocPhut = buocPhut;
  }

  /**
   * Tính đề xuất phụ phí quá giờ (nhân viên xác nhận, không tự cộng ngầm vào hóa đơn).
   * Đơn giá mỗi bước = làm tròn theo đơn giá giờ suy ra từ lượt đặt.
   */
  tinhDeXuat(input: {
    readonly batDau: Date;
    readonly ketThuc: Date;
    readonly thoiDiemKiemTra: Date;
    readonly tienSan: number;
    readonly sanKeTiepTrong: boolean;
  }): KetQuaPhuPhiQuaGio {
    const thoiLuongPhut = Math.round((input.ketThuc.getTime() - input.batDau.getTime()) / 60_000);
    const soPhutQuaGio = Math.floor(
      (input.thoiDiemKiemTra.getTime() - input.ketThuc.getTime()) / 60_000,
    );

    if (thoiLuongPhut <= 0 || soPhutQuaGio <= this.nguongPhut) {
      return {
        canCanhBao: false,
        soPhutQuaGio: Math.max(0, soPhutQuaGio),
        sanKeTiepTrong: input.sanKeTiepTrong,
        phuPhiDeXuat: 0,
        thongDiep: null,
      };
    }

    if (!input.sanKeTiepTrong) {
      return {
        canCanhBao: true,
        soPhutQuaGio,
        sanKeTiepTrong: false,
        phuPhiDeXuat: 0,
        thongDiep: `Quá giờ ${soPhutQuaGio} phút nhưng sân kế tiếp đã có lịch — cần mời khách trả sân ngay.`,
      };
    }

    const soBuocTinhPhi = Math.ceil(soPhutQuaGio / this.buocPhut);
    const donGiaGioSuyRa = (input.tienSan * 60) / thoiLuongPhut;
    const phuPhiDeXuat = Math.round((donGiaGioSuyRa * soBuocTinhPhi * this.buocPhut) / 60);

    return {
      canCanhBao: true,
      soPhutQuaGio,
      sanKeTiepTrong: true,
      phuPhiDeXuat,
      thongDiep: `Quá giờ ${soPhutQuaGio} phút (sân kế trống) — đề xuất phụ phí ${phuPhiDeXuat.toLocaleString("vi-VN")} đ (${soBuocTinhPhi * this.buocPhut} phút).`,
    };
  }
}

// BangGia – tính tiền sân theo khung giờ và loại ngày (đặc tả B2, mục 6.1–6.3).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type LoaiNgay = "thuong" | "cuoi_tuan" | "le";

export interface DongGia {
  /** Khung giờ [tuPhut, denPhut) tính bằng phút từ 00:00 giờ Asia/Ho_Chi_Minh. */
  readonly tuPhut: number;
  readonly denPhut: number;
  readonly loaiNgay: LoaiNgay;
  /** Đơn giá cho một giờ, số nguyên VNĐ. */
  readonly donGiaGio: number;
  /** Ngày hiệu lực (YYYY-MM-DD, bao gồm). */
  readonly hieuLucTu: string;
  /** Ngày hết hạn (YYYY-MM-DD, không bao gồm); null nếu chưa hết hạn. */
  readonly hetHanTu: string | null;
}

export interface TuyChonBangGia {
  /** Các ngày lễ (YYYY-MM-DD, giờ Asia/Ho_Chi_Minh). */
  readonly ngayLe?: readonly string[];
  /** Bước thời gian đặt sân, mặc định 30 phút (mục 6.1). */
  readonly buocPhut?: number;
}

const GIO_VN_MS = 7 * 60 * 60 * 1000;
const PHUT_MOT_NGAY = 24 * 60;

/** Chuyển một thời điểm sang (ngày YYYY-MM-DD, phút trong ngày, thứ 0=CN) theo giờ Asia/Ho_Chi_Minh. */
function theoGioVN(thoiDiem: Date): { ngay: string; phut: number; thu: number } {
  const vn = new Date(thoiDiem.getTime() + GIO_VN_MS);
  return {
    ngay: vn.toISOString().slice(0, 10),
    phut: vn.getUTCHours() * 60 + vn.getUTCMinutes(),
    thu: vn.getUTCDay(),
  };
}

export class BangGia {
  readonly cacDong: readonly DongGia[];
  readonly #ngayLe: ReadonlySet<string>;
  readonly #buocPhut: number;

  constructor(cacDong: readonly DongGia[], tuyChon: TuyChonBangGia = {}) {
    this.#buocPhut = tuyChon.buocPhut ?? 30;
    this.#ngayLe = new Set(tuyChon.ngayLe ?? []);
    cacDong.forEach(BangGia.#kiemTraDong);
    BangGia.#kiemTraChong(cacDong);
    this.cacDong = [...cacDong];
  }

  /** Loại ngày của thời điểm: lễ ưu tiên hơn cuối tuần, cuối tuần ưu tiên hơn thường. */
  loaiNgay(thoiDiem: Date): LoaiNgay {
    const { ngay, thu } = theoGioVN(thoiDiem);
    if (this.#ngayLe.has(ngay)) return "le";
    return thu === 0 || thu === 6 ? "cuoi_tuan" : "thuong";
  }

  /** Tổng tiền sân (số nguyên VNĐ) cho lượt từ `batDau` đến trước `ketThuc`, trong cùng một ngày. */
  tinhGia(batDau: Date, ketThuc: Date): number {
    if (batDau.getTime() >= ketThuc.getTime()) {
      throw new Error("Giờ bắt đầu phải nhỏ hơn giờ kết thúc.");
    }
    const dau = theoGioVN(batDau);
    const cuoi = theoGioVN(new Date(ketThuc.getTime() - 1));
    if (dau.ngay !== cuoi.ngay) {
      throw new Error("Lượt đặt phải nằm trong cùng một ngày.");
    }
    const tuPhut = dau.phut;
    const denPhut = tuPhut + (ketThuc.getTime() - batDau.getTime()) / 60_000;
    if (
      !Number.isInteger(denPhut) ||
      tuPhut % this.#buocPhut !== 0 ||
      denPhut % this.#buocPhut !== 0
    ) {
      throw new Error(`Thời lượng và giờ đặt phải là bội số của ${this.#buocPhut} phút.`);
    }

    const loai = this.loaiNgay(batDau);
    let tong = 0;
    for (let phut = tuPhut; phut < denPhut; phut += this.#buocPhut) {
      const dong = this.#timDong(dau.ngay, loai, phut);
      if (!dong) {
        throw new Error("Chưa có bảng giá cho khung giờ đã chọn.");
      }
      tong += Math.round((dong.donGiaGio * this.#buocPhut) / 60);
    }
    return tong;
  }

  #timDong(ngay: string, loai: LoaiNgay, phut: number): DongGia | undefined {
    return this.cacDong.find(
      (d) =>
        d.loaiNgay === loai &&
        d.hieuLucTu <= ngay &&
        (d.hetHanTu === null || ngay < d.hetHanTu) &&
        d.tuPhut <= phut &&
        phut < d.denPhut,
    );
  }

  static #kiemTraDong(d: DongGia): void {
    if (!Number.isInteger(d.donGiaGio) || d.donGiaGio < 0) {
      throw new Error("Giá không hợp lệ: đơn giá phải là số nguyên VNĐ không âm.");
    }
    if (
      !Number.isInteger(d.tuPhut) ||
      !Number.isInteger(d.denPhut) ||
      d.tuPhut < 0 ||
      d.denPhut > PHUT_MOT_NGAY ||
      d.tuPhut >= d.denPhut
    ) {
      throw new Error("Giá không hợp lệ: khung giờ phải có giờ bắt đầu nhỏ hơn giờ kết thúc.");
    }
    if (d.hetHanTu !== null && d.hetHanTu <= d.hieuLucTu) {
      throw new Error("Giá không hợp lệ: ngày hiệu lực phải trước ngày hết hạn.");
    }
  }

  static #kiemTraChong(cacDong: readonly DongGia[]): void {
    for (let i = 0; i < cacDong.length; i++) {
      for (let j = i + 1; j < cacDong.length; j++) {
        const a = cacDong[i]!;
        const b = cacDong[j]!;
        const chongGio = a.tuPhut < b.denPhut && b.tuPhut < a.denPhut;
        const chongNgay =
          (a.hetHanTu === null || b.hieuLucTu < a.hetHanTu) &&
          (b.hetHanTu === null || a.hieuLucTu < b.hetHanTu);
        if (a.loaiNgay === b.loaiNgay && chongGio && chongNgay) {
          throw new Error(
            "Bảng giá có hai dòng chồng khung giờ cùng loại ngày và thời gian hiệu lực.",
          );
        }
      }
    }
  }
}

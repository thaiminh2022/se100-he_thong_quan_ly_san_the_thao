export interface OChonSlot {
  readonly sanId: string;
  readonly phut: number;
}

export interface KhoangChonSlot {
  readonly sanId: string;
  readonly tuPhut: number;
  readonly denPhut: number;
}

export function khoaOChon(sanId: string, phut: number): string {
  return `${sanId}::${phut}`;
}

/** Chuyển 1 khoảng [tuPhut, denPhut) thành danh sách các ô bước `buocPhut`. */
export function tachKhoangThanhCacO(
  sanId: string,
  tuPhut: number,
  denPhut: number,
  buocPhut: number,
): OChonSlot[] {
  if (!sanId || buocPhut <= 0 || tuPhut >= denPhut) return [];
  const ketQua: OChonSlot[] = [];
  for (let p = tuPhut; p < denPhut; p += buocPhut) {
    ketQua.push({ sanId, phut: p });
  }
  return ketQua;
}

/** Bật / tắt một ô (sanId, phut) trong danh sách ô đang chọn. */
export function daoTrangThaiOChon(
  cacO: readonly OChonSlot[],
  sanId: string,
  phut: number,
): OChonSlot[] {
  const tonTai = cacO.some((o) => o.sanId === sanId && o.phut === phut);
  if (tonTai) {
    return cacO.filter((o) => !(o.sanId === sanId && o.phut === phut));
  }
  return [...cacO, { sanId, phut }];
}

/** Xóa toàn bộ các ô thuộc một khoảng [tuPhut, denPhut) của sân `sanId`. */
export function xoaKhoangKhoiOChon(
  cacO: readonly OChonSlot[],
  khoang: KhoangChonSlot,
): OChonSlot[] {
  return cacO.filter(
    (o) => !(o.sanId === khoang.sanId && o.phut >= khoang.tuPhut && o.phut < khoang.denPhut),
  );
}

/**
 * Gom các ô 30 phút đã chọn thành các khoảng liên tiếp theo từng sân.
 * Các ô không liền kề hoặc thuộc sân khác nhau sẽ tạo thành các khoảng riêng biệt.
 */
export function gomOChonThanhCacKhoang(
  cacO: readonly OChonSlot[],
  buocPhut: number,
): KhoangChonSlot[] {
  if (cacO.length === 0 || buocPhut <= 0) return [];

  const theoSan = new Map<string, number[]>();
  const thuTuSan: string[] = [];

  for (const o of cacO) {
    let list = theoSan.get(o.sanId);
    if (!list) {
      list = [];
      theoSan.set(o.sanId, list);
      thuTuSan.push(o.sanId);
    }
    if (!list.includes(o.phut)) {
      list.push(o.phut);
    }
  }

  const ketQua: KhoangChonSlot[] = [];
  for (const sanId of thuTuSan) {
    const cacPhut = theoSan.get(sanId)!.sort((a, b) => a - b);
    let tuPhut = cacPhut[0]!;
    let denPhut = tuPhut + buocPhut;

    for (let i = 1; i < cacPhut.length; i += 1) {
      const p = cacPhut[i]!;
      if (p === denPhut) {
        denPhut = p + buocPhut;
      } else {
        ketQua.push({ sanId, tuPhut, denPhut });
        tuPhut = p;
        denPhut = p + buocPhut;
      }
    }
    ketQua.push({ sanId, tuPhut, denPhut });
  }

  return ketQua;
}

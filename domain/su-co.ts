// SuCo – quản lý ticket sự cố và trạng thái bảo trì sân (đặc tả G2, G3, T10).
// Lớp thuần TypeScript: không phụ thuộc React, Next.js hay Supabase.

export type MucDoSuCo = "thap" | "trung_binh" | "nghiem_trong";
export type TrangThaiSuCo = "moi" | "dang_xu_ly" | "da_khac_phuc";
export type TrangThaiSan = "trong" | "dang_dung" | "bao_tri";

export interface TicketSuCo {
  readonly maTicket: string;
  readonly sanId: string;
  readonly viTriChiTiet: string;
  readonly mucDo: MucDoSuCo;
  readonly moTa: string;
  readonly chanDatSan: boolean;
  readonly trangThai: TrangThaiSuCo;
}

const CHUYEN_HOP_LE: Record<TrangThaiSuCo, readonly TrangThaiSuCo[]> = {
  moi: ["dang_xu_ly", "da_khac_phuc"],
  dang_xu_ly: ["da_khac_phuc"],
  da_khac_phuc: [],
};

export class QuanLySuCoSan {
  readonly #tickets = new Map<string, TicketSuCo>();
  readonly #trangThaiSan = new Map<string, TrangThaiSan>();

  constructor(
    cacSanBanDau: readonly { readonly id: string; readonly trangThai: TrangThaiSan }[] = [],
  ) {
    for (const san of cacSanBanDau) {
      this.#trangThaiSan.set(san.id, san.trangThai);
    }
  }

  layTrangThaiSan(sanId: string): TrangThaiSan | undefined {
    return this.#trangThaiSan.get(sanId);
  }

  sanNhanDatMoi(sanId: string): boolean {
    const tt = this.#trangThaiSan.get(sanId);
    if (!tt || tt === "bao_tri") {
      return false;
    }
    for (const ticket of this.#tickets.values()) {
      if (ticket.sanId === sanId && ticket.chanDatSan && ticket.trangThai !== "da_khac_phuc") {
        return false;
      }
    }
    return true;
  }

  taoTicket(dauVao: Omit<TicketSuCo, "trangThai">): TicketSuCo {
    if (dauVao.maTicket.trim().length === 0) {
      throw new Error("Mã ticket sự cố không được để trống.");
    }
    if (this.#tickets.has(dauVao.maTicket)) {
      throw new Error(`Mã ticket "${dauVao.maTicket}" đã tồn tại.`);
    }
    if (dauVao.viTriChiTiet.trim().length === 0 || dauVao.moTa.trim().length === 0) {
      throw new Error("Vị trí và mô tả sự cố không được để trống.");
    }

    const ticket: TicketSuCo = {
      ...dauVao,
      trangThai: "moi",
    };
    this.#tickets.set(ticket.maTicket, ticket);

    if (ticket.chanDatSan) {
      this.#trangThaiSan.set(ticket.sanId, "bao_tri");
    }

    return ticket;
  }

  capNhatTrangThai(maTicket: string, trangThaiMoi: TrangThaiSuCo): TicketSuCo {
    const hienTai = this.#tickets.get(maTicket);
    if (!hienTai) {
      throw new Error(`Không tìm thấy ticket "${maTicket}".`);
    }
    const hopLe = CHUYEN_HOP_LE[hienTai.trangThai];
    if (!hopLe.includes(trangThaiMoi)) {
      throw new Error(`Không thể chuyển ticket từ "${hienTai.trangThai}" sang "${trangThaiMoi}".`);
    }

    const daCapNhat: TicketSuCo = { ...hienTai, trangThai: trangThaiMoi };
    this.#tickets.set(maTicket, daCapNhat);

    if (trangThaiMoi === "da_khac_phuc") {
      const conTicketChan = Array.from(this.#tickets.values()).some(
        (t) => t.sanId === daCapNhat.sanId && t.chanDatSan && t.trangThai !== "da_khac_phuc",
      );
      if (!conTicketChan && this.#trangThaiSan.get(daCapNhat.sanId) === "bao_tri") {
        this.#trangThaiSan.set(daCapNhat.sanId, "trong");
      }
    }

    return daCapNhat;
  }
}

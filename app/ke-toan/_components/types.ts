export type BaoCaoTab = "doanh-thu" | "cong-no-ca" | "chi-phi-kho" | "so-cai";

export interface BaoCaoTongHopData {
  readonly tu_ngay: string;
  readonly den_ngay: string;
  readonly loai_ky: string;
  readonly tong_quan: {
    readonly so_luot_hoan_thanh: number;
    readonly doanh_thu_san: number;
    readonly tong_gio_ban: number;
    readonly tong_gio_mo_tat_ca_san: number;
    readonly tong_gio_mo_san_hoat_dong: number;
    readonly ty_le_lap_day_tat_ca_san: number;
    readonly ty_le_lap_day_san_hoat_dong: number;
    readonly gio_thap_diem: number;
    readonly gio_cao_diem: number;
    readonly doanh_thu_thap_diem: number;
    readonly doanh_thu_cao_diem: number;
    readonly tong_thu: number;
    readonly tong_hoan: number;
    readonly thuc_thu_rong: number;
  };
  readonly theo_ky: readonly {
    readonly ky: string;
    readonly so_luot: number;
    readonly gio_ban: number;
    readonly doanh_thu_san: number;
  }[];
  readonly theo_mon: readonly {
    readonly loai_mon: string;
    readonly so_luot: number;
    readonly gio_ban: number;
    readonly doanh_thu_san: number;
  }[];
  readonly theo_san: readonly {
    readonly san_id: string;
    readonly ma_san: string;
    readonly ten_san: string;
    readonly loai_mon: string;
    readonly so_luot: number;
    readonly gio_ban: number;
    readonly doanh_thu_san: number;
  }[];
  readonly theo_phuong_thuc: readonly {
    readonly phuong_thuc: string;
    readonly tong_thu: number;
    readonly tong_hoan: number;
    readonly thuc_thu_rong: number;
  }[];
  readonly theo_nhan_vien: readonly {
    readonly ten_nhan_vien: string;
    readonly ma_nhan_vien: string;
    readonly tong_thu: number;
    readonly tong_hoan: number;
  }[];
  readonly doi_soat_ca: readonly {
    readonly id: string;
    readonly ma_ca: string;
    readonly nhan_vien_ten: string;
    readonly thoi_diem_mo: string;
    readonly thoi_diem_chot: string | null;
    readonly trang_thai: string;
    readonly tien_mat_dau_ca: number;
    readonly du_kien_tien_mat: number;
    readonly du_kien_pos: number;
    readonly du_kien_qr: number;
    readonly thuc_te_tien_mat: number | null;
    readonly thuc_te_pos: number | null;
    readonly thuc_te_qr: number | null;
    readonly chenh_lech_tien_mat: number;
    readonly chenh_lech_pos: number;
    readonly chenh_lech_qr: number;
    readonly ly_do_chenh_lech: string | null;
    readonly trang_thai_xu_ly: string;
  }[];
}

export interface CongNoKhachCoDinhData {
  readonly tong_con_no: number;
  readonly tong_cho_hoan: number;
  readonly danh_sach: readonly {
    readonly khach_hang_id: string;
    readonly ma_khach: string;
    readonly ho_ten: string;
    readonly so_dien_thoai: string | null;
    readonly tong_con_no: number;
    readonly tong_cho_hoan: number;
    readonly so_luot_chua_tat_toan: number;
    readonly cac_luot: readonly {
      readonly luot_dat_id: string;
      readonly ma_dat: string;
      readonly bat_dau: string;
      readonly trang_thai: string;
      readonly trang_thai_thanh_toan: string;
      readonly tong_phai_tra: number;
      readonly thuc_thu_rong: number;
      readonly con_no: number;
      readonly tien_cho_hoan: number;
    }[];
  }[];
}

export interface BaoCaoNangCaoData {
  readonly i4_huy_vang_mat: {
    readonly tong_luot_mau_so: number;
    readonly so_luot_hoan_thanh: number;
    readonly so_luot_huy: number;
    readonly so_luot_vang_mat: number;
    readonly ty_le_huy_pct: number;
    readonly ty_le_vang_mat_pct: number;
  };
  readonly i5_kho_dung_cu: {
    readonly hang_duoi_nguong: readonly {
      readonly id: string;
      readonly ma_hang: string;
      readonly ten_hang: string;
      readonly so_luong_kha_dung: number;
      readonly muc_canh_bao: number;
    }[];
    readonly dung_cu_cho_thue: readonly {
      readonly id: string;
      readonly ma_hang: string;
      readonly ten_hang: string;
      readonly ton_kho: number;
      readonly so_luong_kha_dung: number;
      readonly tinh_trang: string;
    }[];
    readonly bao_hong_trong_ky: readonly {
      readonly ma_phieu: string;
      readonly ten_hang: string;
      readonly so_luong: number;
      readonly tinh_trang: string;
      readonly muc_den_xac_nhan: number;
      readonly ly_do: string;
    }[];
  };
  readonly i6_chi_phi_loi_nhuan: {
    readonly doanh_thu_san: number;
    readonly doanh_thu_dich_vu: number;
    readonly giam_gia: number;
    readonly tong_doanh_thu: number;
    readonly chi_phi_bao_tri: number;
    readonly chi_phi_dien_nuoc: number;
    readonly chi_phi_khac: number;
    readonly tong_chi_phi: number;
    readonly loi_nhuan: number;
    readonly bien_loi_nhuan_pct: number;
  };
  readonly i7_su_co_danh_gia: {
    readonly tong_su_co: number;
    readonly theo_muc_do: readonly { readonly muc_do: string; readonly so_luong: number }[];
    readonly theo_trang_thai: readonly { readonly trang_thai: string; readonly so_luong: number }[];
    readonly tong_danh_gia: number;
    readonly diem_trung_binh: number;
    readonly cho_xu_ly: number;
    readonly da_phan_hoi: number;
  };
}

export interface KhachHangKhuyenMaiData {
  readonly tong_khach_trong_ky: number;
  readonly so_khach_moi: number;
  readonly so_khach_quen: number;
  readonly tong_giam_voucher: number;
  readonly tong_chi_tieu_hop_le: number;
  readonly theo_chien_dich: readonly {
    readonly voucher_id: string;
    readonly ma_voucher: string;
    readonly ten_chuong_trinh: string;
    readonly so_luot_dung: number;
    readonly tong_giam: number;
    readonly tong_chi_tieu_hop_le: number;
  }[];
}

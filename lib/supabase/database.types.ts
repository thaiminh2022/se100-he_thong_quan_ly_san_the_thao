export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      bang_gia: {
        Row: {
          created_at: string;
          den_phut: number;
          don_gia_gio: number;
          het_han_tu: string | null;
          hieu_luc_tu: string;
          id: string;
          loai_mon: Database["public"]["Enums"]["loai_mon_the_thao"];
          loai_ngay: Database["public"]["Enums"]["loai_ngay"];
          ma_bang_gia: string;
          tu_phut: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          den_phut: number;
          don_gia_gio: number;
          het_han_tu?: string | null;
          hieu_luc_tu: string;
          id?: string;
          loai_mon: Database["public"]["Enums"]["loai_mon_the_thao"];
          loai_ngay: Database["public"]["Enums"]["loai_ngay"];
          ma_bang_gia: string;
          tu_phut: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          den_phut?: number;
          don_gia_gio?: number;
          het_han_tu?: string | null;
          hieu_luc_tu?: string;
          id?: string;
          loai_mon?: Database["public"]["Enums"]["loai_mon_the_thao"];
          loai_ngay?: Database["public"]["Enums"]["loai_ngay"];
          ma_bang_gia?: string;
          tu_phut?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      ca_lam: {
        Row: {
          chenh_lech_pos: number;
          chenh_lech_qr: number;
          chenh_lech_tien_mat: number;
          created_at: string;
          du_kien_hoan_tien: number;
          du_kien_online: number;
          du_kien_pos: number;
          du_kien_qr: number;
          du_kien_tien_mat: number;
          ghi_chu: string | null;
          id: string;
          ly_do_chenh_lech: string | null;
          ma_ca: string;
          nguoi_phu_trach_id: string | null;
          nhan_vien_id: string;
          thoi_diem_chot: string | null;
          thoi_diem_mo: string;
          thuc_te_pos: number | null;
          thuc_te_qr: number | null;
          thuc_te_tien_mat: number | null;
          tien_mat_dau_ca: number;
          trang_thai: Database["public"]["Enums"]["trang_thai_ca_lam"];
          trang_thai_xu_ly: Database["public"]["Enums"]["trang_thai_xu_ly_chenh_lech"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chenh_lech_pos?: number;
          chenh_lech_qr?: number;
          chenh_lech_tien_mat?: number;
          created_at?: string;
          du_kien_hoan_tien?: number;
          du_kien_online?: number;
          du_kien_pos?: number;
          du_kien_qr?: number;
          du_kien_tien_mat?: number;
          ghi_chu?: string | null;
          id?: string;
          ly_do_chenh_lech?: string | null;
          ma_ca: string;
          nguoi_phu_trach_id?: string | null;
          nhan_vien_id: string;
          thoi_diem_chot?: string | null;
          thoi_diem_mo?: string;
          thuc_te_pos?: number | null;
          thuc_te_qr?: number | null;
          thuc_te_tien_mat?: number | null;
          tien_mat_dau_ca?: number;
          trang_thai?: Database["public"]["Enums"]["trang_thai_ca_lam"];
          trang_thai_xu_ly?: Database["public"]["Enums"]["trang_thai_xu_ly_chenh_lech"];
          updated_at?: string;
        };
        Update: {
          chenh_lech_pos?: number;
          chenh_lech_qr?: number;
          chenh_lech_tien_mat?: number;
          created_at?: string;
          du_kien_hoan_tien?: number;
          du_kien_online?: number;
          du_kien_pos?: number;
          du_kien_qr?: number;
          du_kien_tien_mat?: number;
          ghi_chu?: string | null;
          id?: string;
          ly_do_chenh_lech?: string | null;
          ma_ca?: string;
          nguoi_phu_trach_id?: string | null;
          nhan_vien_id?: string;
          thoi_diem_chot?: string | null;
          thoi_diem_mo?: string;
          thuc_te_pos?: number | null;
          thuc_te_qr?: number | null;
          thuc_te_tien_mat?: number | null;
          tien_mat_dau_ca?: number;
          trang_thai?: Database["public"]["Enums"]["trang_thai_ca_lam"];
          trang_thai_xu_ly?: Database["public"]["Enums"]["trang_thai_xu_ly_chenh_lech"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ca_lam_nguoi_phu_trach_id_fkey";
            columns: ["nguoi_phu_trach_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ca_lam_nhan_vien_id_fkey";
            columns: ["nhan_vien_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
        ];
      };
      chi_phi_van_hanh: {
        Row: {
          created_at: string;
          id: string;
          loai_chi_phi: string;
          mo_ta: string;
          ngay_chi: string;
          nhan_vien_id: string;
          so_tien: number;
          su_co_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          loai_chi_phi: string;
          mo_ta: string;
          ngay_chi: string;
          nhan_vien_id: string;
          so_tien: number;
          su_co_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          loai_chi_phi?: string;
          mo_ta?: string;
          ngay_chi?: string;
          nhan_vien_id?: string;
          so_tien?: number;
          su_co_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chi_phi_van_hanh_nhan_vien_id_fkey";
            columns: ["nhan_vien_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chi_phi_van_hanh_su_co_id_fkey";
            columns: ["su_co_id"];
            isOneToOne: false;
            referencedRelation: "su_co";
            referencedColumns: ["id"];
          },
        ];
      };
      chi_tiet_hoa_don: {
        Row: {
          created_at: string;
          don_gia: number;
          ghi_chu: string | null;
          hang_hoa_id: string | null;
          id: string;
          loai: Database["public"]["Enums"]["loai_dong_hoa_don"];
          luot_dat_id: string;
          ma_giam_gia: string | null;
          nhan_vien_id: string | null;
          phieu_kho_id: string | null;
          so_luong: number;
          ten_muc: string;
          thanh_tien: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          don_gia: number;
          ghi_chu?: string | null;
          hang_hoa_id?: string | null;
          id?: string;
          loai: Database["public"]["Enums"]["loai_dong_hoa_don"];
          luot_dat_id: string;
          ma_giam_gia?: string | null;
          nhan_vien_id?: string | null;
          phieu_kho_id?: string | null;
          so_luong?: number;
          ten_muc: string;
          thanh_tien?: never;
        };
        Update: {
          created_at?: string;
          don_gia?: number;
          ghi_chu?: string | null;
          hang_hoa_id?: string | null;
          id?: string;
          loai?: Database["public"]["Enums"]["loai_dong_hoa_don"];
          luot_dat_id?: string;
          ma_giam_gia?: string | null;
          nhan_vien_id?: string | null;
          phieu_kho_id?: string | null;
          so_luong?: number;
          ten_muc?: string;
          thanh_tien?: never;
        };
        Relationships: [
          {
            foreignKeyName: "chi_tiet_hoa_don_hang_hoa_id_fkey";
            columns: ["hang_hoa_id"];
            isOneToOne: false;
            referencedRelation: "hang_hoa_dung_cu";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chi_tiet_hoa_don_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chi_tiet_hoa_don_nhan_vien_id_fkey";
            columns: ["nhan_vien_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chi_tiet_hoa_don_phieu_kho_id_fkey";
            columns: ["phieu_kho_id"];
            isOneToOne: false;
            referencedRelation: "phieu_kho";
            referencedColumns: ["id"];
          },
        ];
      };
      chi_tiet_phieu_kho: {
        Row: {
          created_at: string;
          don_gia: number;
          hang_hoa_id: string;
          id: string;
          phieu_kho_id: string;
          so_luong: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          don_gia?: number;
          hang_hoa_id: string;
          id?: string;
          phieu_kho_id: string;
          so_luong: number;
        };
        Update: {
          created_at?: string;
          don_gia?: number;
          hang_hoa_id?: string;
          id?: string;
          phieu_kho_id?: string;
          so_luong?: number;
        };
        Relationships: [
          {
            foreignKeyName: "chi_tiet_phieu_kho_hang_hoa_id_fkey";
            columns: ["hang_hoa_id"];
            isOneToOne: false;
            referencedRelation: "hang_hoa_dung_cu";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chi_tiet_phieu_kho_phieu_kho_id_fkey";
            columns: ["phieu_kho_id"];
            isOneToOne: false;
            referencedRelation: "phieu_kho";
            referencedColumns: ["id"];
          },
        ];
      };
      chiem_cho_san: {
        Row: {
          bat_dau: string;
          created_at: string;
          dem_ve_sinh_phut: number;
          id: string;
          ket_thuc: string;
          ket_thuc_co_dem: string;
          khung_chiem: unknown;
          loai_nguon: string;
          nguon_id: string;
          san_id: string;
        };
        ComputedFields: never;
        Insert: {
          bat_dau: string;
          created_at?: string;
          dem_ve_sinh_phut?: number;
          id?: string;
          ket_thuc: string;
          ket_thuc_co_dem: string;
          khung_chiem?: never;
          loai_nguon: string;
          nguon_id: string;
          san_id: string;
        };
        Update: {
          bat_dau?: string;
          created_at?: string;
          dem_ve_sinh_phut?: number;
          id?: string;
          ket_thuc?: string;
          ket_thuc_co_dem?: string;
          khung_chiem?: never;
          loai_nguon?: string;
          nguon_id?: string;
          san_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chiem_cho_san_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      dang_ky_giai_dau: {
        Row: {
          created_at: string;
          giai_dau_id: string;
          id: string;
          khach_hang_id: string;
          ma_giao_dich_thu: string | null;
          so_dien_thoai: string | null;
          so_tien_da_thu: number;
          ten_doi_hoac_vdv: string;
          trang_thai_dang_ky: string;
          trang_thai_thanh_toan: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          giai_dau_id: string;
          id?: string;
          khach_hang_id: string;
          ma_giao_dich_thu?: string | null;
          so_dien_thoai?: string | null;
          so_tien_da_thu?: number;
          ten_doi_hoac_vdv: string;
          trang_thai_dang_ky?: string;
          trang_thai_thanh_toan?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          giai_dau_id?: string;
          id?: string;
          khach_hang_id?: string;
          ma_giao_dich_thu?: string | null;
          so_dien_thoai?: string | null;
          so_tien_da_thu?: number;
          ten_doi_hoac_vdv?: string;
          trang_thai_dang_ky?: string;
          trang_thai_thanh_toan?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dang_ky_giai_dau_giai_dau_id_fkey";
            columns: ["giai_dau_id"];
            isOneToOne: false;
            referencedRelation: "giai_dau";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "dang_ky_giai_dau_khach_hang_id_fkey";
            columns: ["khach_hang_id"];
            isOneToOne: false;
            referencedRelation: "khach_hang";
            referencedColumns: ["id"];
          },
        ];
      };
      giai_dau: {
        Row: {
          created_at: string;
          id: string;
          le_phi: number;
          loai_mon: Database["public"]["Enums"]["loai_mon_the_thao"];
          ma_giai: string;
          mo_ta: string | null;
          ngay_bat_dau: string;
          ngay_ket_thuc: string;
          nguoi_tao_id: string;
          so_luong_toi_da: number;
          ten_giai: string;
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          le_phi?: number;
          loai_mon: Database["public"]["Enums"]["loai_mon_the_thao"];
          ma_giai: string;
          mo_ta?: string | null;
          ngay_bat_dau: string;
          ngay_ket_thuc: string;
          nguoi_tao_id: string;
          so_luong_toi_da: number;
          ten_giai: string;
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          le_phi?: number;
          loai_mon?: Database["public"]["Enums"]["loai_mon_the_thao"];
          ma_giai?: string;
          mo_ta?: string | null;
          ngay_bat_dau?: string;
          ngay_ket_thuc?: string;
          nguoi_tao_id?: string;
          so_luong_toi_da?: number;
          ten_giai?: string;
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "giai_dau_nguoi_tao_id_fkey";
            columns: ["nguoi_tao_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
        ];
      };
      giai_dau_lich: {
        Row: {
          bat_dau: string;
          created_at: string;
          giai_dau_id: string;
          id: string;
          ket_thuc: string;
          san_id: string;
          ten_tran_dau: string;
        };
        ComputedFields: never;
        Insert: {
          bat_dau: string;
          created_at?: string;
          giai_dau_id: string;
          id?: string;
          ket_thuc: string;
          san_id: string;
          ten_tran_dau: string;
        };
        Update: {
          bat_dau?: string;
          created_at?: string;
          giai_dau_id?: string;
          id?: string;
          ket_thuc?: string;
          san_id?: string;
          ten_tran_dau?: string;
        };
        Relationships: [
          {
            foreignKeyName: "giai_dau_lich_giai_dau_id_fkey";
            columns: ["giai_dau_id"];
            isOneToOne: false;
            referencedRelation: "giai_dau";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "giai_dau_lich_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      gio_mo_cua: {
        Row: {
          created_at: string;
          dang_mo_cua: boolean;
          gio_dong_phut: number;
          gio_mo_phut: number;
          het_han_tu: string | null;
          hieu_luc_tu: string;
          id: string;
          mua: string;
          thu_trong_tuan: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dang_mo_cua?: boolean;
          gio_dong_phut: number;
          gio_mo_phut: number;
          het_han_tu?: string | null;
          hieu_luc_tu?: string;
          id?: string;
          mua?: string;
          thu_trong_tuan: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          dang_mo_cua?: boolean;
          gio_dong_phut?: number;
          gio_mo_phut?: number;
          het_han_tu?: string | null;
          hieu_luc_tu?: string;
          id?: string;
          mua?: string;
          thu_trong_tuan?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      hang_hoa_dung_cu: {
        Row: {
          created_at: string;
          don_vi: string;
          gia_ban: number;
          gia_thue: number;
          gia_tri_mua_moi: number;
          id: string;
          loai: Database["public"]["Enums"]["loai_hang_hoa"];
          ma_hang: string;
          muc_canh_bao: number;
          so_luong_kha_dung: number;
          ten_hang: string;
          tien_coc_mac_dinh: number;
          tinh_trang: Database["public"]["Enums"]["tinh_trang_dung_cu"];
          ton_kho: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          don_vi: string;
          gia_ban?: number;
          gia_thue?: number;
          gia_tri_mua_moi?: number;
          id?: string;
          loai: Database["public"]["Enums"]["loai_hang_hoa"];
          ma_hang: string;
          muc_canh_bao?: number;
          so_luong_kha_dung?: number;
          ten_hang: string;
          tien_coc_mac_dinh?: number;
          tinh_trang?: Database["public"]["Enums"]["tinh_trang_dung_cu"];
          ton_kho?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          don_vi?: string;
          gia_ban?: number;
          gia_thue?: number;
          gia_tri_mua_moi?: number;
          id?: string;
          loai?: Database["public"]["Enums"]["loai_hang_hoa"];
          ma_hang?: string;
          muc_canh_bao?: number;
          so_luong_kha_dung?: number;
          ten_hang?: string;
          tien_coc_mac_dinh?: number;
          tinh_trang?: Database["public"]["Enums"]["tinh_trang_dung_cu"];
          ton_kho?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      khach_hang: {
        Row: {
          created_at: string;
          diem_phat_no_show: number;
          diem_tich_luy: number;
          dong_y_nhac_lich: boolean;
          dong_y_quang_ba: boolean;
          email: string | null;
          hang_hoi_vien: Database["public"]["Enums"]["hang_hoi_vien"];
          ho_ten: string;
          id: string;
          la_khach_co_dinh: boolean;
          ma_khach: string;
          so_dien_thoai: string | null;
          trang_thai: Database["public"]["Enums"]["trang_thai_khach_hang"];
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          diem_phat_no_show?: number;
          diem_tich_luy?: number;
          dong_y_nhac_lich?: boolean;
          dong_y_quang_ba?: boolean;
          email?: string | null;
          hang_hoi_vien?: Database["public"]["Enums"]["hang_hoi_vien"];
          ho_ten: string;
          id?: string;
          la_khach_co_dinh?: boolean;
          ma_khach: string;
          so_dien_thoai?: string | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_khach_hang"];
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          diem_phat_no_show?: number;
          diem_tich_luy?: number;
          dong_y_nhac_lich?: boolean;
          dong_y_quang_ba?: boolean;
          email?: string | null;
          hang_hoi_vien?: Database["public"]["Enums"]["hang_hoi_vien"];
          ho_ten?: string;
          id?: string;
          la_khach_co_dinh?: boolean;
          ma_khach?: string;
          so_dien_thoai?: string | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_khach_hang"];
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      lich_bao_tri: {
        Row: {
          bat_dau: string;
          chi_phi: number;
          created_at: string;
          dinh_ky_tuan: number;
          id: string;
          ket_thuc: string;
          lich_goc_id: string | null;
          ma_bao_tri: string;
          mo_ta: string;
          nhan_vien_phu_trach_id: string | null;
          nhan_vien_tao_id: string | null;
          san_id: string;
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bat_dau: string;
          chi_phi?: number;
          created_at?: string;
          dinh_ky_tuan?: number;
          id?: string;
          ket_thuc: string;
          lich_goc_id?: string | null;
          ma_bao_tri: string;
          mo_ta: string;
          nhan_vien_phu_trach_id?: string | null;
          nhan_vien_tao_id?: string | null;
          san_id: string;
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          bat_dau?: string;
          chi_phi?: number;
          created_at?: string;
          dinh_ky_tuan?: number;
          id?: string;
          ket_thuc?: string;
          lich_goc_id?: string | null;
          ma_bao_tri?: string;
          mo_ta?: string;
          nhan_vien_phu_trach_id?: string | null;
          nhan_vien_tao_id?: string | null;
          san_id?: string;
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lich_bao_tri_lich_goc_id_fkey";
            columns: ["lich_goc_id"];
            isOneToOne: false;
            referencedRelation: "lich_bao_tri";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lich_bao_tri_nhan_vien_phu_trach_id_fkey";
            columns: ["nhan_vien_phu_trach_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lich_bao_tri_nhan_vien_tao_id_fkey";
            columns: ["nhan_vien_tao_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lich_bao_tri_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      lich_giu_cho: {
        Row: {
          bat_dau: string;
          dem_ve_sinh_phut: number;
          het_han_giu_cho: string | null;
          id: string;
          ket_thuc: string;
          loai_nguon: string;
          san_id: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_luot_dat"];
        };
        ComputedFields: never;
        Insert: {
          bat_dau: string;
          dem_ve_sinh_phut?: number;
          het_han_giu_cho?: string | null;
          id: string;
          ket_thuc: string;
          loai_nguon?: string;
          san_id: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_luot_dat"];
        };
        Update: {
          bat_dau?: string;
          dem_ve_sinh_phut?: number;
          het_han_giu_cho?: string | null;
          id?: string;
          ket_thuc?: string;
          loai_nguon?: string;
          san_id?: string;
          trang_thai?: Database["public"]["Enums"]["trang_thai_luot_dat"];
        };
        Relationships: [
          {
            foreignKeyName: "lich_giu_cho_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      lich_lap_lai: {
        Row: {
          created_at: string;
          den_phut: number;
          ghi_chu: string | null;
          id: string;
          khach_hang_id: string;
          ma_chuoi: string;
          ngay_bat_dau: string;
          nhan_vien_tao_id: string | null;
          san_id: string;
          so_tuan: number;
          thu_trong_tuan: number;
          trang_thai: string;
          tu_phut: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          den_phut: number;
          ghi_chu?: string | null;
          id?: string;
          khach_hang_id: string;
          ma_chuoi: string;
          ngay_bat_dau: string;
          nhan_vien_tao_id?: string | null;
          san_id: string;
          so_tuan: number;
          thu_trong_tuan: number;
          trang_thai?: string;
          tu_phut: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          den_phut?: number;
          ghi_chu?: string | null;
          id?: string;
          khach_hang_id?: string;
          ma_chuoi?: string;
          ngay_bat_dau?: string;
          nhan_vien_tao_id?: string | null;
          san_id?: string;
          so_tuan?: number;
          thu_trong_tuan?: number;
          trang_thai?: string;
          tu_phut?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lich_lap_lai_khach_hang_id_fkey";
            columns: ["khach_hang_id"];
            isOneToOne: false;
            referencedRelation: "khach_hang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lich_lap_lai_nhan_vien_tao_id_fkey";
            columns: ["nhan_vien_tao_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lich_lap_lai_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      luot_dat: {
        Row: {
          access_token: string | null;
          ban_chup_bang_gia: NonNullable<Json>;
          ban_chup_chinh_sach: NonNullable<Json>;
          bat_dau: string;
          created_at: string;
          da_ghi_diem_phat_no_show: boolean;
          dem_ve_sinh_phut_chup: number;
          ghi_chu: string | null;
          het_han_giu_cho: string | null;
          id: string;
          kenh_dat: Database["public"]["Enums"]["kenh_dat"];
          ket_thuc: string;
          khach_hang_id: string;
          khung_gio: unknown;
          lich_lap_lai_id: string | null;
          ly_do_huy: string | null;
          ma_dat: string;
          ma_nhom_dat: string | null;
          nhan_vien_tao_id: string | null;
          phi_huy: number;
          phien_ban_dieu_khoan: string;
          san_id: string;
          thoi_diem_check_in: string | null;
          thoi_diem_check_out: string | null;
          thoi_diem_xac_nhan_dieu_khoan: string;
          tien_coc_yeu_cau: number;
          tien_san: number;
          tong_du_kien: number;
          trang_thai: Database["public"]["Enums"]["trang_thai_luot_dat"];
          trang_thai_thanh_toan: Database["public"]["Enums"]["trang_thai_thanh_toan"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          access_token?: string | null;
          ban_chup_bang_gia?: NonNullable<Json>;
          ban_chup_chinh_sach?: NonNullable<Json>;
          bat_dau: string;
          created_at?: string;
          da_ghi_diem_phat_no_show?: boolean;
          dem_ve_sinh_phut_chup?: number;
          ghi_chu?: string | null;
          het_han_giu_cho?: string | null;
          id?: string;
          kenh_dat?: Database["public"]["Enums"]["kenh_dat"];
          ket_thuc: string;
          khach_hang_id: string;
          khung_gio?: never;
          lich_lap_lai_id?: string | null;
          ly_do_huy?: string | null;
          ma_dat: string;
          ma_nhom_dat?: string | null;
          nhan_vien_tao_id?: string | null;
          phi_huy?: number;
          phien_ban_dieu_khoan: string;
          san_id: string;
          thoi_diem_check_in?: string | null;
          thoi_diem_check_out?: string | null;
          thoi_diem_xac_nhan_dieu_khoan?: string;
          tien_coc_yeu_cau: number;
          tien_san: number;
          tong_du_kien: number;
          trang_thai?: Database["public"]["Enums"]["trang_thai_luot_dat"];
          trang_thai_thanh_toan?: Database["public"]["Enums"]["trang_thai_thanh_toan"];
          updated_at?: string;
        };
        Update: {
          access_token?: string | null;
          ban_chup_bang_gia?: NonNullable<Json>;
          ban_chup_chinh_sach?: NonNullable<Json>;
          bat_dau?: string;
          created_at?: string;
          da_ghi_diem_phat_no_show?: boolean;
          dem_ve_sinh_phut_chup?: number;
          ghi_chu?: string | null;
          het_han_giu_cho?: string | null;
          id?: string;
          kenh_dat?: Database["public"]["Enums"]["kenh_dat"];
          ket_thuc?: string;
          khach_hang_id?: string;
          khung_gio?: never;
          lich_lap_lai_id?: string | null;
          ly_do_huy?: string | null;
          ma_dat?: string;
          ma_nhom_dat?: string | null;
          nhan_vien_tao_id?: string | null;
          phi_huy?: number;
          phien_ban_dieu_khoan?: string;
          san_id?: string;
          thoi_diem_check_in?: string | null;
          thoi_diem_check_out?: string | null;
          thoi_diem_xac_nhan_dieu_khoan?: string;
          tien_coc_yeu_cau?: number;
          tien_san?: number;
          tong_du_kien?: number;
          trang_thai?: Database["public"]["Enums"]["trang_thai_luot_dat"];
          trang_thai_thanh_toan?: Database["public"]["Enums"]["trang_thai_thanh_toan"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_luot_dat_lich_lap_lai";
            columns: ["lich_lap_lai_id"];
            isOneToOne: false;
            referencedRelation: "lich_lap_lai";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "luot_dat_khach_hang_id_fkey";
            columns: ["khach_hang_id"];
            isOneToOne: false;
            referencedRelation: "khach_hang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "luot_dat_nhan_vien_tao_id_fkey";
            columns: ["nhan_vien_tao_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "luot_dat_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      luot_dung_voucher: {
        Row: {
          chi_tiet_hoa_don_id: string | null;
          created_at: string;
          id: string;
          khach_hang_id: string;
          luot_dat_id: string;
          so_tien_giam: number;
          voucher_id: string;
        };
        ComputedFields: never;
        Insert: {
          chi_tiet_hoa_don_id?: string | null;
          created_at?: string;
          id?: string;
          khach_hang_id: string;
          luot_dat_id: string;
          so_tien_giam: number;
          voucher_id: string;
        };
        Update: {
          chi_tiet_hoa_don_id?: string | null;
          created_at?: string;
          id?: string;
          khach_hang_id?: string;
          luot_dat_id?: string;
          so_tien_giam?: number;
          voucher_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "luot_dung_voucher_chi_tiet_hoa_don_id_fkey";
            columns: ["chi_tiet_hoa_don_id"];
            isOneToOne: false;
            referencedRelation: "chi_tiet_hoa_don";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "luot_dung_voucher_khach_hang_id_fkey";
            columns: ["khach_hang_id"];
            isOneToOne: false;
            referencedRelation: "khach_hang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "luot_dung_voucher_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "luot_dung_voucher_voucher_id_fkey";
            columns: ["voucher_id"];
            isOneToOne: false;
            referencedRelation: "voucher";
            referencedColumns: ["id"];
          },
        ];
      };
      ngay_le: {
        Row: {
          created_at: string;
          ngay: string;
          ten_ngay_le: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ngay: string;
          ten_ngay_le: string;
        };
        Update: {
          created_at?: string;
          ngay?: string;
          ten_ngay_le?: string;
        };
        Relationships: [];
      };
      nhan_vien: {
        Row: {
          cccd: string;
          created_at: string;
          ho_ten: string;
          id: string;
          ma_nhan_vien: string;
          so_dien_thoai: string;
          ten_dang_nhap: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_nhan_vien"];
          updated_at: string;
          user_id: string;
          vai_tro: Database["public"]["Enums"]["vai_tro_nhan_vien"];
        };
        ComputedFields: never;
        Insert: {
          cccd: string;
          created_at?: string;
          ho_ten: string;
          id?: string;
          ma_nhan_vien: string;
          so_dien_thoai: string;
          ten_dang_nhap: string;
          trang_thai?: Database["public"]["Enums"]["trang_thai_nhan_vien"];
          updated_at?: string;
          user_id: string;
          vai_tro: Database["public"]["Enums"]["vai_tro_nhan_vien"];
        };
        Update: {
          cccd?: string;
          created_at?: string;
          ho_ten?: string;
          id?: string;
          ma_nhan_vien?: string;
          so_dien_thoai?: string;
          ten_dang_nhap?: string;
          trang_thai?: Database["public"]["Enums"]["trang_thai_nhan_vien"];
          updated_at?: string;
          user_id?: string;
          vai_tro?: Database["public"]["Enums"]["vai_tro_nhan_vien"];
        };
        Relationships: [];
      };
      nhat_ky_thao_tac: {
        Row: {
          ban_ghi_id: string | null;
          bang: string;
          created_at: string;
          du_lieu_sau: Json | null;
          du_lieu_truoc: Json | null;
          hanh_dong: string;
          id: string;
          nguoi_thuc_hien_ten: string | null;
          nguoi_thuc_hien_uid: string | null;
          vai_tro: string | null;
        };
        ComputedFields: never;
        Insert: {
          ban_ghi_id?: string | null;
          bang: string;
          created_at?: string;
          du_lieu_sau?: Json | null;
          du_lieu_truoc?: Json | null;
          hanh_dong: string;
          id?: string;
          nguoi_thuc_hien_ten?: string | null;
          nguoi_thuc_hien_uid?: string | null;
          vai_tro?: string | null;
        };
        Update: {
          ban_ghi_id?: string | null;
          bang?: string;
          created_at?: string;
          du_lieu_sau?: Json | null;
          du_lieu_truoc?: Json | null;
          hanh_dong?: string;
          id?: string;
          nguoi_thuc_hien_ten?: string | null;
          nguoi_thuc_hien_uid?: string | null;
          vai_tro?: string | null;
        };
        Relationships: [];
      };
      nhat_ky_thong_bao: {
        Row: {
          created_at: string;
          dang_xu_ly_den: string | null;
          id: string;
          kenh: string;
          lan_thu_cuoi: string | null;
          loai: string;
          loi: string | null;
          luot_dat_id: string | null;
          ma_chong_trung: string | null;
          ma_phan_hoi: string | null;
          nguoi_nhan_email: string;
          nha_cung_cap: string | null;
          noi_dung_html: string | null;
          noi_dung_tom_tat: string | null;
          so_lan_thu: number;
          su_co_id: string | null;
          thoi_diem_gui: string | null;
          tieu_de: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_thong_bao"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dang_xu_ly_den?: string | null;
          id?: string;
          kenh?: string;
          lan_thu_cuoi?: string | null;
          loai: string;
          loi?: string | null;
          luot_dat_id?: string | null;
          ma_chong_trung?: string | null;
          ma_phan_hoi?: string | null;
          nguoi_nhan_email: string;
          nha_cung_cap?: string | null;
          noi_dung_html?: string | null;
          noi_dung_tom_tat?: string | null;
          so_lan_thu?: number;
          su_co_id?: string | null;
          thoi_diem_gui?: string | null;
          tieu_de: string;
          trang_thai?: Database["public"]["Enums"]["trang_thai_thong_bao"];
        };
        Update: {
          created_at?: string;
          dang_xu_ly_den?: string | null;
          id?: string;
          kenh?: string;
          lan_thu_cuoi?: string | null;
          loai?: string;
          loi?: string | null;
          luot_dat_id?: string | null;
          ma_chong_trung?: string | null;
          ma_phan_hoi?: string | null;
          nguoi_nhan_email?: string;
          nha_cung_cap?: string | null;
          noi_dung_html?: string | null;
          noi_dung_tom_tat?: string | null;
          so_lan_thu?: number;
          su_co_id?: string | null;
          thoi_diem_gui?: string | null;
          tieu_de?: string;
          trang_thai?: Database["public"]["Enums"]["trang_thai_thong_bao"];
        };
        Relationships: [
          {
            foreignKeyName: "nhat_ky_thong_bao_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nhat_ky_thong_bao_su_co_id_fkey";
            columns: ["su_co_id"];
            isOneToOne: false;
            referencedRelation: "su_co";
            referencedColumns: ["id"];
          },
        ];
      };
      nhiem_vu_ve_sinh: {
        Row: {
          chi_thi: string;
          created_at: string;
          ghi_chu_hoan_thanh: string | null;
          id: string;
          khung_gio_du_kien: string;
          nguoi_giao_id: string;
          nhan_vien_ve_sinh_id: string | null;
          san_id: string;
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chi_thi: string;
          created_at?: string;
          ghi_chu_hoan_thanh?: string | null;
          id?: string;
          khung_gio_du_kien: string;
          nguoi_giao_id: string;
          nhan_vien_ve_sinh_id?: string | null;
          san_id: string;
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          chi_thi?: string;
          created_at?: string;
          ghi_chu_hoan_thanh?: string | null;
          id?: string;
          khung_gio_du_kien?: string;
          nguoi_giao_id?: string;
          nhan_vien_ve_sinh_id?: string | null;
          san_id?: string;
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "nhiem_vu_ve_sinh_nguoi_giao_id_fkey";
            columns: ["nguoi_giao_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nhiem_vu_ve_sinh_nhan_vien_ve_sinh_id_fkey";
            columns: ["nhan_vien_ve_sinh_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nhiem_vu_ve_sinh_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      phan_hoi_danh_gia: {
        Row: {
          anh_dinh_kem: string[];
          created_at: string;
          id: string;
          khach_hang_id: string;
          luot_dat_id: string;
          nguoi_phan_hoi_id: string | null;
          noi_dung: string;
          phan_hoi_quan_ly: string | null;
          san_id: string;
          so_sao: number;
          thoi_diem_phan_hoi: string | null;
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          anh_dinh_kem?: string[];
          created_at?: string;
          id?: string;
          khach_hang_id: string;
          luot_dat_id: string;
          nguoi_phan_hoi_id?: string | null;
          noi_dung: string;
          phan_hoi_quan_ly?: string | null;
          san_id: string;
          so_sao: number;
          thoi_diem_phan_hoi?: string | null;
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          anh_dinh_kem?: string[];
          created_at?: string;
          id?: string;
          khach_hang_id?: string;
          luot_dat_id?: string;
          nguoi_phan_hoi_id?: string | null;
          noi_dung?: string;
          phan_hoi_quan_ly?: string | null;
          san_id?: string;
          so_sao?: number;
          thoi_diem_phan_hoi?: string | null;
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "phan_hoi_danh_gia_khach_hang_id_fkey";
            columns: ["khach_hang_id"];
            isOneToOne: false;
            referencedRelation: "khach_hang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phan_hoi_danh_gia_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: true;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phan_hoi_danh_gia_nguoi_phan_hoi_id_fkey";
            columns: ["nguoi_phan_hoi_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phan_hoi_danh_gia_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      phien_cong_thanh_toan: {
        Row: {
          created_at: string;
          da_dong_bo: boolean;
          ghi_chu: string | null;
          id: string;
          luot_dat_id: string;
          ma_giao_dich: string;
          so_tien: number;
          trang_thai_cong: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          da_dong_bo?: boolean;
          ghi_chu?: string | null;
          id?: string;
          luot_dat_id: string;
          ma_giao_dich: string;
          so_tien: number;
          trang_thai_cong?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          da_dong_bo?: boolean;
          ghi_chu?: string | null;
          id?: string;
          luot_dat_id?: string;
          ma_giao_dich?: string;
          so_tien?: number;
          trang_thai_cong?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "phien_cong_thanh_toan_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
        ];
      };
      phieu_bao_hong_tai_san: {
        Row: {
          anh_dinh_kem: string[];
          bang_chung: string | null;
          chi_tiet_hoa_don_id: string | null;
          created_at: string;
          da_xac_nhan_den_bu: boolean;
          hang_hoa_id: string;
          id: string;
          luot_dat_id: string;
          ly_do: string;
          ma_phieu: string;
          muc_den_de_xuat: number;
          muc_den_xac_nhan: number;
          muc_do_hu_hong: string;
          nhan_vien_lap_id: string;
          nhan_vien_xac_nhan_id: string | null;
          phieu_kho_id: string | null;
          phieu_thue_id: string;
          so_luong: number;
          tinh_trang: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          anh_dinh_kem?: string[];
          bang_chung?: string | null;
          chi_tiet_hoa_don_id?: string | null;
          created_at?: string;
          da_xac_nhan_den_bu?: boolean;
          hang_hoa_id: string;
          id?: string;
          luot_dat_id: string;
          ly_do: string;
          ma_phieu: string;
          muc_den_de_xuat: number;
          muc_den_xac_nhan: number;
          muc_do_hu_hong: string;
          nhan_vien_lap_id: string;
          nhan_vien_xac_nhan_id?: string | null;
          phieu_kho_id?: string | null;
          phieu_thue_id: string;
          so_luong: number;
          tinh_trang: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          anh_dinh_kem?: string[];
          bang_chung?: string | null;
          chi_tiet_hoa_don_id?: string | null;
          created_at?: string;
          da_xac_nhan_den_bu?: boolean;
          hang_hoa_id?: string;
          id?: string;
          luot_dat_id?: string;
          ly_do?: string;
          ma_phieu?: string;
          muc_den_de_xuat?: number;
          muc_den_xac_nhan?: number;
          muc_do_hu_hong?: string;
          nhan_vien_lap_id?: string;
          nhan_vien_xac_nhan_id?: string | null;
          phieu_kho_id?: string | null;
          phieu_thue_id?: string;
          so_luong?: number;
          tinh_trang?: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "phieu_bao_hong_tai_san_chi_tiet_hoa_don_id_fkey";
            columns: ["chi_tiet_hoa_don_id"];
            isOneToOne: false;
            referencedRelation: "chi_tiet_hoa_don";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_bao_hong_tai_san_hang_hoa_id_fkey";
            columns: ["hang_hoa_id"];
            isOneToOne: false;
            referencedRelation: "hang_hoa_dung_cu";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_bao_hong_tai_san_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_bao_hong_tai_san_nhan_vien_lap_id_fkey";
            columns: ["nhan_vien_lap_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_bao_hong_tai_san_nhan_vien_xac_nhan_id_fkey";
            columns: ["nhan_vien_xac_nhan_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_bao_hong_tai_san_phieu_kho_id_fkey";
            columns: ["phieu_kho_id"];
            isOneToOne: false;
            referencedRelation: "phieu_kho";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_bao_hong_tai_san_phieu_thue_id_fkey";
            columns: ["phieu_thue_id"];
            isOneToOne: true;
            referencedRelation: "phieu_thue_dung_cu";
            referencedColumns: ["id"];
          },
        ];
      };
      phieu_kho: {
        Row: {
          created_at: string;
          ghi_chu: string | null;
          id: string;
          loai_phieu: Database["public"]["Enums"]["loai_phieu_kho"];
          luot_dat_id: string | null;
          ma_phieu: string;
          nhan_vien_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ghi_chu?: string | null;
          id?: string;
          loai_phieu: Database["public"]["Enums"]["loai_phieu_kho"];
          luot_dat_id?: string | null;
          ma_phieu: string;
          nhan_vien_id: string;
        };
        Update: {
          created_at?: string;
          ghi_chu?: string | null;
          id?: string;
          loai_phieu?: Database["public"]["Enums"]["loai_phieu_kho"];
          luot_dat_id?: string | null;
          ma_phieu?: string;
          nhan_vien_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "phieu_kho_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_kho_nhan_vien_id_fkey";
            columns: ["nhan_vien_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
        ];
      };
      phieu_thue_dung_cu: {
        Row: {
          chi_tiet_hoa_don_id: string | null;
          created_at: string;
          da_hoan_coc_dung_cu: boolean;
          don_gia_thue: number;
          ghi_chu: string | null;
          hang_hoa_id: string;
          id: string;
          luot_dat_id: string;
          ma_phieu_thue: string;
          nhan_vien_cho_thue_id: string;
          nhan_vien_nhan_tra_id: string | null;
          phieu_kho_thue_id: string | null;
          phieu_kho_tra_id: string | null;
          so_luong: number;
          thoi_diem_thue: string;
          thoi_diem_tra: string | null;
          tien_coc_dung_cu: number;
          trang_thai: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chi_tiet_hoa_don_id?: string | null;
          created_at?: string;
          da_hoan_coc_dung_cu?: boolean;
          don_gia_thue: number;
          ghi_chu?: string | null;
          hang_hoa_id: string;
          id?: string;
          luot_dat_id: string;
          ma_phieu_thue: string;
          nhan_vien_cho_thue_id: string;
          nhan_vien_nhan_tra_id?: string | null;
          phieu_kho_thue_id?: string | null;
          phieu_kho_tra_id?: string | null;
          so_luong: number;
          thoi_diem_thue?: string;
          thoi_diem_tra?: string | null;
          tien_coc_dung_cu?: number;
          trang_thai?: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
          updated_at?: string;
        };
        Update: {
          chi_tiet_hoa_don_id?: string | null;
          created_at?: string;
          da_hoan_coc_dung_cu?: boolean;
          don_gia_thue?: number;
          ghi_chu?: string | null;
          hang_hoa_id?: string;
          id?: string;
          luot_dat_id?: string;
          ma_phieu_thue?: string;
          nhan_vien_cho_thue_id?: string;
          nhan_vien_nhan_tra_id?: string | null;
          phieu_kho_thue_id?: string | null;
          phieu_kho_tra_id?: string | null;
          so_luong?: number;
          thoi_diem_thue?: string;
          thoi_diem_tra?: string | null;
          tien_coc_dung_cu?: number;
          trang_thai?: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "phieu_thue_dung_cu_chi_tiet_hoa_don_id_fkey";
            columns: ["chi_tiet_hoa_don_id"];
            isOneToOne: false;
            referencedRelation: "chi_tiet_hoa_don";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_thue_dung_cu_hang_hoa_id_fkey";
            columns: ["hang_hoa_id"];
            isOneToOne: false;
            referencedRelation: "hang_hoa_dung_cu";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_thue_dung_cu_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_thue_dung_cu_nhan_vien_cho_thue_id_fkey";
            columns: ["nhan_vien_cho_thue_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_thue_dung_cu_nhan_vien_nhan_tra_id_fkey";
            columns: ["nhan_vien_nhan_tra_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_thue_dung_cu_phieu_kho_thue_id_fkey";
            columns: ["phieu_kho_thue_id"];
            isOneToOne: false;
            referencedRelation: "phieu_kho";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "phieu_thue_dung_cu_phieu_kho_tra_id_fkey";
            columns: ["phieu_kho_tra_id"];
            isOneToOne: false;
            referencedRelation: "phieu_kho";
            referencedColumns: ["id"];
          },
        ];
      };
      san: {
        Row: {
          anh_url: string | null;
          created_at: string;
          dem_ve_sinh_phut: number;
          ghi_chu: string | null;
          id: string;
          loai_mon: Database["public"]["Enums"]["loai_mon_the_thao"];
          ma_san: string;
          suc_chua: number;
          ten_san: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_san"];
          updated_at: string;
          vi_tri: string;
        };
        ComputedFields: never;
        Insert: {
          anh_url?: string | null;
          created_at?: string;
          dem_ve_sinh_phut?: number;
          ghi_chu?: string | null;
          id?: string;
          loai_mon: Database["public"]["Enums"]["loai_mon_the_thao"];
          ma_san: string;
          suc_chua?: number;
          ten_san: string;
          trang_thai?: Database["public"]["Enums"]["trang_thai_san"];
          updated_at?: string;
          vi_tri: string;
        };
        Update: {
          anh_url?: string | null;
          created_at?: string;
          dem_ve_sinh_phut?: number;
          ghi_chu?: string | null;
          id?: string;
          loai_mon?: Database["public"]["Enums"]["loai_mon_the_thao"];
          ma_san?: string;
          suc_chua?: number;
          ten_san?: string;
          trang_thai?: Database["public"]["Enums"]["trang_thai_san"];
          updated_at?: string;
          vi_tri?: string;
        };
        Relationships: [];
      };
      so_cai_diem: {
        Row: {
          created_at: string;
          id: string;
          khach_hang_id: string;
          loai: string;
          luot_dat_id: string | null;
          ma_chong_trung: string;
          mo_ta: string;
          nguoi_thuc_hien_id: string | null;
          so_diem: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          khach_hang_id: string;
          loai: string;
          luot_dat_id?: string | null;
          ma_chong_trung: string;
          mo_ta: string;
          nguoi_thuc_hien_id?: string | null;
          so_diem: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          khach_hang_id?: string;
          loai?: string;
          luot_dat_id?: string | null;
          ma_chong_trung?: string;
          mo_ta?: string;
          nguoi_thuc_hien_id?: string | null;
          so_diem?: number;
        };
        Relationships: [
          {
            foreignKeyName: "so_cai_diem_khach_hang_id_fkey";
            columns: ["khach_hang_id"];
            isOneToOne: false;
            referencedRelation: "khach_hang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "so_cai_diem_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "so_cai_diem_nguoi_thuc_hien_id_fkey";
            columns: ["nguoi_thuc_hien_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
        ];
      };
      su_co: {
        Row: {
          anh_dinh_kem: string[];
          chan_dat_san: boolean;
          chi_phi: number;
          created_at: string;
          id: string;
          ket_qua_xu_ly: string | null;
          ma_ticket: string;
          mo_ta: string;
          muc_do: Database["public"]["Enums"]["muc_do_su_co"];
          nguoi_bao_ten: string;
          nguoi_bao_uid: string | null;
          nguoi_bao_vai_tro: string;
          nguoi_xu_ly_id: string | null;
          san_id: string;
          thoi_diem_khac_phuc: string | null;
          trang_thai: Database["public"]["Enums"]["trang_thai_su_co"];
          updated_at: string;
          vi_tri_chi_tiet: string;
        };
        ComputedFields: never;
        Insert: {
          anh_dinh_kem?: string[];
          chan_dat_san?: boolean;
          chi_phi?: number;
          created_at?: string;
          id?: string;
          ket_qua_xu_ly?: string | null;
          ma_ticket: string;
          mo_ta: string;
          muc_do?: Database["public"]["Enums"]["muc_do_su_co"];
          nguoi_bao_ten: string;
          nguoi_bao_uid?: string | null;
          nguoi_bao_vai_tro: string;
          nguoi_xu_ly_id?: string | null;
          san_id: string;
          thoi_diem_khac_phuc?: string | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_su_co"];
          updated_at?: string;
          vi_tri_chi_tiet: string;
        };
        Update: {
          anh_dinh_kem?: string[];
          chan_dat_san?: boolean;
          chi_phi?: number;
          created_at?: string;
          id?: string;
          ket_qua_xu_ly?: string | null;
          ma_ticket?: string;
          mo_ta?: string;
          muc_do?: Database["public"]["Enums"]["muc_do_su_co"];
          nguoi_bao_ten?: string;
          nguoi_bao_uid?: string | null;
          nguoi_bao_vai_tro?: string;
          nguoi_xu_ly_id?: string | null;
          san_id?: string;
          thoi_diem_khac_phuc?: string | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_su_co"];
          updated_at?: string;
          vi_tri_chi_tiet?: string;
        };
        Relationships: [
          {
            foreignKeyName: "su_co_nguoi_xu_ly_id_fkey";
            columns: ["nguoi_xu_ly_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "su_co_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
        ];
      };
      tham_so_he_thong: {
        Row: {
          gia_tri: string;
          khoa: string;
          kieu_du_lieu: string;
          mo_ta: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          gia_tri: string;
          khoa: string;
          kieu_du_lieu?: string;
          mo_ta: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          gia_tri?: string;
          khoa?: string;
          kieu_du_lieu?: string;
          mo_ta?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      thanh_toan: {
        Row: {
          ca_lam_id: string | null;
          created_at: string;
          du_lieu_webhook: Json | null;
          ghi_chu: string | null;
          id: string;
          loai: Database["public"]["Enums"]["loai_giao_dich"];
          luot_dat_id: string;
          ma_giao_dich: string;
          ma_tham_chieu: string | null;
          phuong_thuc: Database["public"]["Enums"]["phuong_thuc_thanh_toan"];
          so_tien: number;
          thu_ngan_id: string | null;
          tien_khach_dua: number | null;
          tien_tra_lai: number | null;
          trang_thai: Database["public"]["Enums"]["trang_thai_giao_dich"];
        };
        ComputedFields: never;
        Insert: {
          ca_lam_id?: string | null;
          created_at?: string;
          du_lieu_webhook?: Json | null;
          ghi_chu?: string | null;
          id?: string;
          loai?: Database["public"]["Enums"]["loai_giao_dich"];
          luot_dat_id: string;
          ma_giao_dich: string;
          ma_tham_chieu?: string | null;
          phuong_thuc: Database["public"]["Enums"]["phuong_thuc_thanh_toan"];
          so_tien: number;
          thu_ngan_id?: string | null;
          tien_khach_dua?: number | null;
          tien_tra_lai?: number | null;
          trang_thai: Database["public"]["Enums"]["trang_thai_giao_dich"];
        };
        Update: {
          ca_lam_id?: string | null;
          created_at?: string;
          du_lieu_webhook?: Json | null;
          ghi_chu?: string | null;
          id?: string;
          loai?: Database["public"]["Enums"]["loai_giao_dich"];
          luot_dat_id?: string;
          ma_giao_dich?: string;
          ma_tham_chieu?: string | null;
          phuong_thuc?: Database["public"]["Enums"]["phuong_thuc_thanh_toan"];
          so_tien?: number;
          thu_ngan_id?: string | null;
          tien_khach_dua?: number | null;
          tien_tra_lai?: number | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_giao_dich"];
        };
        Relationships: [
          {
            foreignKeyName: "thanh_toan_ca_lam_id_fkey";
            columns: ["ca_lam_id"];
            isOneToOne: false;
            referencedRelation: "ca_lam";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "thanh_toan_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "thanh_toan_thu_ngan_id_fkey";
            columns: ["thu_ngan_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
        ];
      };
      thong_bao_noi_bo: {
        Row: {
          created_at: string;
          da_doc: boolean;
          id: string;
          loai: string;
          ma_chong_trung: string;
          nguoi_nhan_nv_id: string | null;
          noi_dung: string;
          san_id: string | null;
          su_co_id: string | null;
          thoi_diem_doc: string | null;
          tieu_de: string;
          vai_tro_nhan: Database["public"]["Enums"]["vai_tro_nhan_vien"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          da_doc?: boolean;
          id?: string;
          loai: string;
          ma_chong_trung: string;
          nguoi_nhan_nv_id?: string | null;
          noi_dung: string;
          san_id?: string | null;
          su_co_id?: string | null;
          thoi_diem_doc?: string | null;
          tieu_de: string;
          vai_tro_nhan: Database["public"]["Enums"]["vai_tro_nhan_vien"];
        };
        Update: {
          created_at?: string;
          da_doc?: boolean;
          id?: string;
          loai?: string;
          ma_chong_trung?: string;
          nguoi_nhan_nv_id?: string | null;
          noi_dung?: string;
          san_id?: string | null;
          su_co_id?: string | null;
          thoi_diem_doc?: string | null;
          tieu_de?: string;
          vai_tro_nhan?: Database["public"]["Enums"]["vai_tro_nhan_vien"];
        };
        Relationships: [
          {
            foreignKeyName: "thong_bao_noi_bo_nguoi_nhan_nv_id_fkey";
            columns: ["nguoi_nhan_nv_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "thong_bao_noi_bo_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "thong_bao_noi_bo_su_co_id_fkey";
            columns: ["su_co_id"];
            isOneToOne: false;
            referencedRelation: "su_co";
            referencedColumns: ["id"];
          },
        ];
      };
      voucher: {
        Row: {
          created_at: string;
          da_dung: number;
          don_toi_thieu: number;
          gia_tri: number;
          giam_toi_da: number | null;
          hang_ap_dung: string[] | null;
          hang_toi_thieu: Database["public"]["Enums"]["hang_hoi_vien"];
          het_han_tu: string | null;
          hieu_luc_tu: string;
          id: string;
          loai_giam: string;
          ma_voucher: string;
          nguoi_duyet_id: string | null;
          nguoi_tao_id: string | null;
          so_luot_toi_da: number | null;
          ten_chuong_trinh: string;
          thoi_diem_duyet: string | null;
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          da_dung?: number;
          don_toi_thieu?: number;
          gia_tri: number;
          giam_toi_da?: number | null;
          hang_ap_dung?: string[] | null;
          hang_toi_thieu?: Database["public"]["Enums"]["hang_hoi_vien"];
          het_han_tu?: string | null;
          hieu_luc_tu: string;
          id?: string;
          loai_giam: string;
          ma_voucher: string;
          nguoi_duyet_id?: string | null;
          nguoi_tao_id?: string | null;
          so_luot_toi_da?: number | null;
          ten_chuong_trinh: string;
          thoi_diem_duyet?: string | null;
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          da_dung?: number;
          don_toi_thieu?: number;
          gia_tri?: number;
          giam_toi_da?: number | null;
          hang_ap_dung?: string[] | null;
          hang_toi_thieu?: Database["public"]["Enums"]["hang_hoi_vien"];
          het_han_tu?: string | null;
          hieu_luc_tu?: string;
          id?: string;
          loai_giam?: string;
          ma_voucher?: string;
          nguoi_duyet_id?: string | null;
          nguoi_tao_id?: string | null;
          so_luot_toi_da?: number | null;
          ten_chuong_trinh?: string;
          thoi_diem_duyet?: string | null;
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "voucher_nguoi_duyet_id_fkey";
            columns: ["nguoi_duyet_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voucher_nguoi_tao_id_fkey";
            columns: ["nguoi_tao_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
        ];
      };
      xu_ly_luot_anh_huong: {
        Row: {
          created_at: string;
          diem_bu: number;
          ghi_chu: string | null;
          id: string;
          luot_dat_id: string;
          nhan_vien_id: string;
          phuong_an: Database["public"]["Enums"]["phuong_an_xu_ly_anh_huong"];
          san_id: string;
          su_co_id: string | null;
          yeu_cau_hoan_tien_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          diem_bu?: number;
          ghi_chu?: string | null;
          id?: string;
          luot_dat_id: string;
          nhan_vien_id: string;
          phuong_an: Database["public"]["Enums"]["phuong_an_xu_ly_anh_huong"];
          san_id: string;
          su_co_id?: string | null;
          yeu_cau_hoan_tien_id?: string | null;
        };
        Update: {
          created_at?: string;
          diem_bu?: number;
          ghi_chu?: string | null;
          id?: string;
          luot_dat_id?: string;
          nhan_vien_id?: string;
          phuong_an?: Database["public"]["Enums"]["phuong_an_xu_ly_anh_huong"];
          san_id?: string;
          su_co_id?: string | null;
          yeu_cau_hoan_tien_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "xu_ly_luot_anh_huong_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xu_ly_luot_anh_huong_nhan_vien_id_fkey";
            columns: ["nhan_vien_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xu_ly_luot_anh_huong_san_id_fkey";
            columns: ["san_id"];
            isOneToOne: false;
            referencedRelation: "san";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xu_ly_luot_anh_huong_su_co_id_fkey";
            columns: ["su_co_id"];
            isOneToOne: false;
            referencedRelation: "su_co";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xu_ly_luot_anh_huong_yeu_cau_hoan_tien_id_fkey";
            columns: ["yeu_cau_hoan_tien_id"];
            isOneToOne: false;
            referencedRelation: "yeu_cau_hoan_tien";
            referencedColumns: ["id"];
          },
        ];
      };
      yeu_cau_bo_sung_kho: {
        Row: {
          created_at: string;
          ghi_chu: string | null;
          hang_hoa_id: string;
          id: string;
          ma_yeu_cau: string;
          nguoi_yeu_cau_id: string;
          phieu_kho_id: string | null;
          so_luong_de_xuat: number;
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ghi_chu?: string | null;
          hang_hoa_id: string;
          id?: string;
          ma_yeu_cau: string;
          nguoi_yeu_cau_id: string;
          phieu_kho_id?: string | null;
          so_luong_de_xuat: number;
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ghi_chu?: string | null;
          hang_hoa_id?: string;
          id?: string;
          ma_yeu_cau?: string;
          nguoi_yeu_cau_id?: string;
          phieu_kho_id?: string | null;
          so_luong_de_xuat?: number;
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "yeu_cau_bo_sung_kho_hang_hoa_id_fkey";
            columns: ["hang_hoa_id"];
            isOneToOne: false;
            referencedRelation: "hang_hoa_dung_cu";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "yeu_cau_bo_sung_kho_nguoi_yeu_cau_id_fkey";
            columns: ["nguoi_yeu_cau_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "yeu_cau_bo_sung_kho_phieu_kho_id_fkey";
            columns: ["phieu_kho_id"];
            isOneToOne: false;
            referencedRelation: "phieu_kho";
            referencedColumns: ["id"];
          },
        ];
      };
      yeu_cau_du_lieu_ca_nhan: {
        Row: {
          created_at: string;
          ghi_chu_xu_ly: string | null;
          id: string;
          khach_hang_id: string;
          loai_yeu_cau: string;
          ly_do: string | null;
          nguoi_xu_ly_id: string | null;
          thoi_diem_xu_ly: string | null;
          trang_thai: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ghi_chu_xu_ly?: string | null;
          id?: string;
          khach_hang_id: string;
          loai_yeu_cau?: string;
          ly_do?: string | null;
          nguoi_xu_ly_id?: string | null;
          thoi_diem_xu_ly?: string | null;
          trang_thai?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ghi_chu_xu_ly?: string | null;
          id?: string;
          khach_hang_id?: string;
          loai_yeu_cau?: string;
          ly_do?: string | null;
          nguoi_xu_ly_id?: string | null;
          thoi_diem_xu_ly?: string | null;
          trang_thai?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "yeu_cau_du_lieu_ca_nhan_khach_hang_id_fkey";
            columns: ["khach_hang_id"];
            isOneToOne: false;
            referencedRelation: "khach_hang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "yeu_cau_du_lieu_ca_nhan_nguoi_xu_ly_id_fkey";
            columns: ["nguoi_xu_ly_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
        ];
      };
      yeu_cau_hoan_tien: {
        Row: {
          chung_tu_xac_nhan: string | null;
          created_at: string;
          id: string;
          luot_dat_id: string;
          ly_do: string;
          ly_do_tu_choi: string | null;
          ma_yeu_cau: string;
          nguoi_duyet_id: string | null;
          nguoi_yeu_cau_id: string | null;
          nguoi_yeu_cau_uid: string | null;
          nguon_goc: string;
          phuong_thuc_hoan: Database["public"]["Enums"]["phuong_thuc_thanh_toan"] | null;
          so_tien: number;
          thanh_toan_id: string | null;
          thoi_diem_duyet: string | null;
          thoi_diem_hoan: string | null;
          trang_thai: Database["public"]["Enums"]["trang_thai_hoan_tien"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chung_tu_xac_nhan?: string | null;
          created_at?: string;
          id?: string;
          luot_dat_id: string;
          ly_do: string;
          ly_do_tu_choi?: string | null;
          ma_yeu_cau: string;
          nguoi_duyet_id?: string | null;
          nguoi_yeu_cau_id?: string | null;
          nguoi_yeu_cau_uid?: string | null;
          nguon_goc?: string;
          phuong_thuc_hoan?: Database["public"]["Enums"]["phuong_thuc_thanh_toan"] | null;
          so_tien: number;
          thanh_toan_id?: string | null;
          thoi_diem_duyet?: string | null;
          thoi_diem_hoan?: string | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_hoan_tien"];
          updated_at?: string;
        };
        Update: {
          chung_tu_xac_nhan?: string | null;
          created_at?: string;
          id?: string;
          luot_dat_id?: string;
          ly_do?: string;
          ly_do_tu_choi?: string | null;
          ma_yeu_cau?: string;
          nguoi_duyet_id?: string | null;
          nguoi_yeu_cau_id?: string | null;
          nguoi_yeu_cau_uid?: string | null;
          nguon_goc?: string;
          phuong_thuc_hoan?: Database["public"]["Enums"]["phuong_thuc_thanh_toan"] | null;
          so_tien?: number;
          thanh_toan_id?: string | null;
          thoi_diem_duyet?: string | null;
          thoi_diem_hoan?: string | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_hoan_tien"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "yeu_cau_hoan_tien_luot_dat_id_fkey";
            columns: ["luot_dat_id"];
            isOneToOne: false;
            referencedRelation: "luot_dat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "yeu_cau_hoan_tien_nguoi_duyet_id_fkey";
            columns: ["nguoi_duyet_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "yeu_cau_hoan_tien_nguoi_yeu_cau_id_fkey";
            columns: ["nguoi_yeu_cau_id"];
            isOneToOne: false;
            referencedRelation: "nhan_vien";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "yeu_cau_hoan_tien_thanh_toan_id_fkey";
            columns: ["thanh_toan_id"];
            isOneToOne: true;
            referencedRelation: "thanh_toan";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      ap_dung_giam_gia_hoa_don: {
        Args: {
          p_ghi_chu?: string;
          p_luot_dat_id: string;
          p_ma_giam_gia?: string;
          p_so_tien: number;
          p_ten_muc: string;
        };
        Returns: Json;
      };
      ap_dung_voucher_hoa_don: {
        Args: { p_luot_dat_id: string; p_ma_voucher: string };
        Returns: Json;
      };
      ban_hang_gan_luot_dat: {
        Args: {
          p_ghi_chu?: string;
          p_hang_hoa_id: string;
          p_luot_dat_id: string;
          p_so_luong: number;
        };
        Returns: Json;
      };
      bao_cao_cong_no_khach_co_dinh: { Args: Record<PropertyKey, never>; Returns: Json };
      bao_cao_khach_hang_khuyen_mai: {
        Args: { p_den_ngay: string; p_tu_ngay: string };
        Returns: Json;
      };
      bao_cao_nang_cao: { Args: { p_den_ngay: string; p_tu_ngay: string }; Returns: Json };
      bao_cao_tong_hop: {
        Args: { p_den_ngay: string; p_loai_ky?: string; p_tu_ngay: string };
        Returns: Json;
      };
      bat_tat_loi_cong_thanh_toan: { Args: { p_dang_loi: boolean }; Returns: Json };
      cap_nhat_dem_ve_sinh_san: {
        Args: { p_dem_ve_sinh_phut: number; p_san_id: string };
        Returns: Json;
      };
      cap_nhat_nhiem_vu_ve_sinh: {
        Args: { p_ghi_chu?: string; p_nhiem_vu_id: string; p_trang_thai: string };
        Returns: Json;
      };
      cap_nhat_ticket_su_co: {
        Args: {
          p_chi_phi?: number;
          p_ket_qua_xu_ly?: string;
          p_su_co_id: string;
          p_trang_thai: Database["public"]["Enums"]["trang_thai_su_co"];
        };
        Returns: Json;
      };
      cap_nhat_trang_thai_lich_bao_tri: {
        Args: { p_chi_phi?: number; p_lich_bao_tri_id: string; p_trang_thai: string };
        Returns: Json;
      };
      cap_nhat_tuy_chon_rieng_tu_khach: {
        Args: {
          p_dong_y_nhac_lich?: boolean;
          p_dong_y_quang_ba?: boolean;
          p_ho_ten?: string;
          p_so_dien_thoai?: string;
        };
        Returns: Json;
      };
      cap_nhat_xu_ly_chenh_lech_ca: {
        Args: {
          p_ca_lam_id: string;
          p_ghi_chu?: string;
          p_trang_thai_xu_ly: Database["public"]["Enums"]["trang_thai_xu_ly_chenh_lech"];
        };
        Returns: Json;
      };
      cap_nhat_yeu_cau_bo_sung_kho: {
        Args: {
          p_ghi_chu?: string;
          p_phieu_kho_id?: string;
          p_trang_thai: string;
          p_yeu_cau_id: string;
        };
        Returns: Json;
      };
      chay_tac_vu_nhac_lich_60_phut: { Args: Record<PropertyKey, never>; Returns: Json };
      check_in_luot_dat: { Args: { p_luot_dat_id: string }; Returns: Json };
      check_out_luot_dat: { Args: { p_luot_dat_id: string }; Returns: Json };
      cho_thue_dung_cu: {
        Args: {
          p_ghi_chu?: string;
          p_hang_hoa_id: string;
          p_luot_dat_id: string;
          p_so_luong: number;
          p_tien_coc_dung_cu?: number;
        };
        Returns: Json;
      };
      chot_ca_lam: {
        Args: {
          p_ca_lam_id: string;
          p_ghi_chu?: string;
          p_ly_do_chenh_lech?: string;
          p_nguoi_phu_trach_id?: string;
          p_thuc_te_pos: number;
          p_thuc_te_qr: number;
          p_thuc_te_tien_mat: number;
        };
        Returns: Json;
      };
      chuyen_giu_cho_thanh_toan_quay: { Args: { p_luot_dat_id: string }; Returns: Json };
      dang_ky_tham_gia_giai_dau: {
        Args: { p_giai_dau_id: string; p_so_dien_thoai?: string; p_ten_doi_hoac_vdv: string };
        Returns: Json;
      };
      danh_dau_da_doc_thong_bao: { Args: { p_thong_bao_id: string }; Returns: Json };
      danh_sach_luot_dat_quay_vat_tu: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bat_dau: string;
          ket_thuc: string;
          luot_dat_id: string;
          ma_dat: string;
          ma_san: string;
          ten_san: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_luot_dat"];
        }[];
      };
      dat_nhieu_khung_gio: {
        Args: {
          p_cac_khung_gio: Json;
          p_ghi_chu?: string;
          p_kenh_dat?: Database["public"]["Enums"]["kenh_dat"];
          p_khach_hang_id?: string;
          p_khach_vang_lai?: Json;
          p_xac_nhan_dieu_khoan?: boolean;
        };
        Returns: Json;
      };
      dat_san: {
        Args: {
          p_bat_dau: string;
          p_ghi_chu?: string;
          p_kenh_dat?: Database["public"]["Enums"]["kenh_dat"];
          p_ket_thuc: string;
          p_khach_hang_id?: string;
          p_khach_vang_lai?: Json;
          p_san_id: string;
          p_xac_nhan_dieu_khoan?: boolean;
        };
        Returns: Json;
      };
      dat_san_khach_vang_lai_online: {
        Args: {
          p_cac_khung_gio: Json;
          p_ghi_chu?: string;
          p_ho_ten: string;
          p_so_dien_thoai: string;
          p_xac_nhan_dieu_khoan?: boolean;
        };
        Returns: Json;
      };
      doi_lich_dat_san: {
        Args: {
          p_bat_dau_moi: string;
          p_ghi_chu?: string;
          p_ket_thuc_moi: string;
          p_luot_dat_id: string;
          p_san_moi_id: string;
        };
        Returns: Json;
      };
      dong_bo_giao_dich_treo: { Args: { p_ma_giao_dich: string }; Returns: Json };
      duyet_voucher: { Args: { p_trang_thai?: string; p_voucher_id: string }; Returns: Json };
      duyet_yeu_cau_hoan_tien: {
        Args: { p_chap_thuan: boolean; p_ly_do_tu_choi?: string; p_yeu_cau_id: string };
        Returns: Json;
      };
      gan_lich_san_giai_dau: {
        Args: {
          p_bat_dau: string;
          p_giai_dau_id: string;
          p_ket_thuc: string;
          p_san_id: string;
          p_ten_tran_dau: string;
        };
        Returns: Json;
      };
      gan_luot_dat_vang_lai_vao_tai_khoan: { Args: { p_access_token: string }; Returns: Json };
      gia_han_luot_dat: {
        Args: { p_ghi_chu?: string; p_ket_thuc_moi: string; p_luot_dat_id: string };
        Returns: Json;
      };
      gui_danh_gia_luot_dat: {
        Args: { p_luot_dat_id: string; p_noi_dung: string; p_so_sao: number };
        Returns: Json;
      };
      huy_chuoi_lich_lap_lai: {
        Args: { p_lich_lap_lai_id: string; p_ly_do?: string };
        Returns: Json;
      };
      huy_luot_dat: { Args: { p_luot_dat_id: string; p_ly_do?: string }; Returns: Json };
      lap_phieu_kho: {
        Args: {
          p_cac_dong: Json;
          p_ghi_chu?: string;
          p_loai_phieu: Database["public"]["Enums"]["loai_phieu_kho"];
        };
        Returns: Json;
      };
      mo_ca_lam: { Args: { p_ghi_chu?: string; p_tien_mat_dau_ca?: number }; Returns: Json };
      nhan_hang_doi_nhac_lich: {
        Args: { p_gioi_han?: number; p_thoi_gian_khoa_giay?: number };
        Returns: {
          id: string;
          ma_chong_trung: string;
          nguoi_nhan_email: string;
          noi_dung_html: string;
          noi_dung_tom_tat: string;
          so_lan_thu: number;
          tieu_de: string;
        }[];
      };
      nhan_tra_dung_cu: {
        Args: {
          p_ghi_chu?: string;
          p_hoan_coc?: boolean;
          p_phieu_thue_id: string;
          p_tinh_trang_tra?: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
        };
        Returns: Json;
      };
      nhap_chi_phi_van_hanh: {
        Args: {
          p_loai_chi_phi: string;
          p_mo_ta: string;
          p_ngay_chi: string;
          p_so_tien: number;
          p_su_co_id?: string;
        };
        Returns: Json;
      };
      phan_hoi_danh_gia_quan_ly: {
        Args: { p_danh_gia_id: string; p_phan_hoi: string };
        Returns: Json;
      };
      tao_giai_dau: {
        Args: {
          p_le_phi: number;
          p_loai_mon: Database["public"]["Enums"]["loai_mon_the_thao"];
          p_mo_ta?: string;
          p_ngay_bat_dau: string;
          p_ngay_ket_thuc: string;
          p_so_luong_toi_da: number;
          p_ten_giai: string;
        };
        Returns: Json;
      };
      tao_hang_doi_nhac_lich_60_phut: { Args: Record<PropertyKey, never>; Returns: Json };
      tao_lich_bao_tri: {
        Args: {
          p_bat_dau: string;
          p_chi_phi?: number;
          p_ket_thuc: string;
          p_mo_ta: string;
          p_nhan_vien_phu_trach_id?: string;
          p_san_id: string;
          p_so_tuan_lap?: number;
        };
        Returns: Json;
      };
      tao_lich_lap_lai: {
        Args: {
          p_bo_qua_trung?: boolean;
          p_den_phut: number;
          p_ghi_chu?: string;
          p_khach_hang_id: string;
          p_ngay_bat_dau: string;
          p_san_id: string;
          p_so_tuan: number;
          p_tu_phut: number;
          p_xac_nhan_dieu_khoan?: boolean;
        };
        Returns: Json;
      };
      tao_nhiem_vu_ve_sinh: {
        Args: {
          p_chi_thi: string;
          p_khung_gio_du_kien: string;
          p_nhan_vien_ve_sinh_id?: string;
          p_san_id: string;
        };
        Returns: Json;
      };
      tao_ticket_su_co: {
        Args: {
          p_chan_dat_san?: boolean;
          p_mo_ta: string;
          p_muc_do: Database["public"]["Enums"]["muc_do_su_co"];
          p_san_id: string;
          p_vi_tri_chi_tiet: string;
        };
        Returns: Json;
      };
      tao_voucher: {
        Args: {
          p_don_toi_thieu?: number;
          p_gia_tri: number;
          p_giam_toi_da?: number;
          p_hang_ap_dung?: string[];
          p_hang_toi_thieu?: Database["public"]["Enums"]["hang_hoi_vien"];
          p_het_han_tu?: string;
          p_hieu_luc_tu?: string;
          p_loai_giam: string;
          p_ma_voucher: string;
          p_so_luot_toi_da?: number;
          p_ten_chuong_trinh: string;
        };
        Returns: Json;
      };
      tao_yeu_cau_bo_sung_kho: {
        Args: { p_ghi_chu?: string; p_hang_hoa_id: string; p_so_luong_de_xuat: number };
        Returns: Json;
      };
      tao_yeu_cau_hoan_tien: {
        Args: { p_luot_dat_id: string; p_ly_do: string; p_nguon_goc?: string; p_so_tien: number };
        Returns: Json;
      };
      tao_yeu_cau_xoa_du_lieu: {
        Args: { p_loai_yeu_cau?: string; p_ly_do?: string };
        Returns: Json;
      };
      thu_hoi_phien_nhan_vien: { Args: { p_user_id: string }; Returns: undefined };
      thu_le_phi_giai_dau_gia_lap: {
        Args: { p_dang_ky_id: string; p_ma_giao_dich: string };
        Returns: Json;
      };
      thu_tien_tai_quay: {
        Args: {
          p_ghi_chu?: string;
          p_idempotency_key?: string;
          p_luot_dat_id: string;
          p_ma_tham_chieu?: string;
          p_phuong_thuc: Database["public"]["Enums"]["phuong_thuc_thanh_toan"];
          p_so_tien: number;
          p_tien_khach_dua?: number;
        };
        Returns: Json;
      };
      tich_diem_tu_luot_dat: { Args: { p_luot_dat_id: string }; Returns: Json };
      xac_nhan_da_hoan_tien: {
        Args: {
          p_chung_tu_xac_nhan: string;
          p_phuong_thuc?: Database["public"]["Enums"]["phuong_thuc_thanh_toan"];
          p_yeu_cau_id: string;
        };
        Returns: Json;
      };
      xac_nhan_thanh_toan_webhook: {
        Args: {
          p_du_lieu_webhook?: Json;
          p_ket_qua: Database["public"]["Enums"]["trang_thai_giao_dich"];
          p_ma_dat: string;
          p_ma_giao_dich: string;
          p_so_tien: number;
        };
        Returns: Json;
      };
      xac_nhan_ticket_su_co: { Args: { p_su_co_id: string }; Returns: Json };
      xu_ly_het_han_giu_cho: { Args: Record<PropertyKey, never>; Returns: Json };
      xu_ly_hu_hong_dung_cu: {
        Args: {
          p_bang_chung?: string;
          p_ly_do: string;
          p_muc_den_xac_nhan: number;
          p_muc_do_hu_hong: string;
          p_phieu_thue_id: string;
          p_tinh_trang: Database["public"]["Enums"]["trang_thai_thue_dung_cu"];
          p_xac_nhan_den_bu: boolean;
        };
        Returns: Json;
      };
      xu_ly_luot_bi_anh_huong: {
        Args: {
          p_bat_dau_moi?: string;
          p_diem_bu?: number;
          p_ghi_chu?: string;
          p_ket_thuc_moi?: string;
          p_luot_dat_id: string;
          p_phuong_an: Database["public"]["Enums"]["phuong_an_xu_ly_anh_huong"];
          p_san_id: string;
          p_san_moi_id?: string;
          p_su_co_id: string;
        };
        Returns: Json;
      };
      xu_ly_vang_mat_tu_dong: { Args: Record<PropertyKey, never>; Returns: Json };
      xu_ly_yeu_cau_du_lieu_ca_nhan: {
        Args: { p_ghi_chu?: string; p_trang_thai: string; p_yeu_cau_id: string };
        Returns: Json;
      };
    };
    Enums: {
      hang_hoi_vien: "thuong" | "dong" | "bac" | "vang";
      kenh_dat: "online" | "tai_quay";
      loai_dong_hoa_don: "fb" | "thue_dung_cu" | "phi_phat_sinh" | "giam_gia";
      loai_giao_dich: "thu" | "hoan" | "dieu_chinh";
      loai_hang_hoa: "ban_dut" | "cho_thue";
      loai_mon_the_thao: "cau_long" | "pickleball" | "tennis";
      loai_ngay: "thuong" | "cuoi_tuan" | "le";
      loai_phieu_kho: "nhap" | "xuat" | "cho_thue" | "tra" | "bao_hong";
      muc_do_su_co: "thap" | "trung_binh" | "nghiem_trong";
      phuong_an_xu_ly_anh_huong: "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem";
      phuong_thuc_thanh_toan:
        "cong_online_gia_lap" | "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap";
      tinh_trang_dung_cu: "san_sang" | "dang_thue" | "hu_hong_mat";
      trang_thai_ca_lam: "dang_mo" | "da_chot";
      trang_thai_giao_dich: "thanh_cong" | "cho_xu_ly" | "that_bai";
      trang_thai_hoan_tien: "cho_duyet" | "da_duyet" | "da_hoan" | "tu_choi";
      trang_thai_khach_hang: "hoat_dong" | "bi_khoa";
      trang_thai_luot_dat:
        | "cho_coc"
        | "da_xac_nhan"
        | "dang_su_dung"
        | "hoan_thanh"
        | "da_huy"
        | "het_han"
        | "vang_mat";
      trang_thai_nhan_vien: "hoat_dong" | "nghi_viec" | "thu_hoi";
      trang_thai_san: "trong" | "dang_dung" | "bao_tri";
      trang_thai_su_co: "moi" | "dang_xu_ly" | "da_khac_phuc";
      trang_thai_thanh_toan: "chua_thu" | "thu_mot_phan" | "da_thu_du" | "cho_hoan" | "da_hoan";
      trang_thai_thong_bao: "cho_gui" | "da_gui" | "that_bai" | "da_huy";
      trang_thai_thue_dung_cu: "dang_thue" | "da_tra" | "hu_hong" | "mat";
      trang_thai_xu_ly_chenh_lech: "khong_chenh_lech" | "cho_xu_ly" | "da_xu_ly";
      vai_tro_nhan_vien:
        "chu_trung_tam" | "le_tan" | "ke_toan" | "quan_ly_vat_tu" | "nhan_vien_ve_sinh";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      hang_hoi_vien: ["thuong", "dong", "bac", "vang"],
      kenh_dat: ["online", "tai_quay"],
      loai_dong_hoa_don: ["fb", "thue_dung_cu", "phi_phat_sinh", "giam_gia"],
      loai_giao_dich: ["thu", "hoan", "dieu_chinh"],
      loai_hang_hoa: ["ban_dut", "cho_thue"],
      loai_mon_the_thao: ["cau_long", "pickleball", "tennis"],
      loai_ngay: ["thuong", "cuoi_tuan", "le"],
      loai_phieu_kho: ["nhap", "xuat", "cho_thue", "tra", "bao_hong"],
      muc_do_su_co: ["thap", "trung_binh", "nghiem_trong"],
      phuong_an_xu_ly_anh_huong: ["doi_san_gio", "huy_hoan_tien", "cong_vi_diem"],
      phuong_thuc_thanh_toan: ["cong_online_gia_lap", "tien_mat", "pos_gia_lap", "qr_tinh_gia_lap"],
      tinh_trang_dung_cu: ["san_sang", "dang_thue", "hu_hong_mat"],
      trang_thai_ca_lam: ["dang_mo", "da_chot"],
      trang_thai_giao_dich: ["thanh_cong", "cho_xu_ly", "that_bai"],
      trang_thai_hoan_tien: ["cho_duyet", "da_duyet", "da_hoan", "tu_choi"],
      trang_thai_khach_hang: ["hoat_dong", "bi_khoa"],
      trang_thai_luot_dat: [
        "cho_coc",
        "da_xac_nhan",
        "dang_su_dung",
        "hoan_thanh",
        "da_huy",
        "het_han",
        "vang_mat",
      ],
      trang_thai_nhan_vien: ["hoat_dong", "nghi_viec", "thu_hoi"],
      trang_thai_san: ["trong", "dang_dung", "bao_tri"],
      trang_thai_su_co: ["moi", "dang_xu_ly", "da_khac_phuc"],
      trang_thai_thanh_toan: ["chua_thu", "thu_mot_phan", "da_thu_du", "cho_hoan", "da_hoan"],
      trang_thai_thong_bao: ["cho_gui", "da_gui", "that_bai", "da_huy"],
      trang_thai_thue_dung_cu: ["dang_thue", "da_tra", "hu_hong", "mat"],
      trang_thai_xu_ly_chenh_lech: ["khong_chenh_lech", "cho_xu_ly", "da_xu_ly"],
      vai_tro_nhan_vien: [
        "chu_trung_tam",
        "le_tan",
        "ke_toan",
        "quan_ly_vat_tu",
        "nhan_vien_ve_sinh",
      ],
    },
  },
} as const;

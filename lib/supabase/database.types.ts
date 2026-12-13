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
          dong_y_quang_ba: boolean;
          email: string | null;
          hang_hoi_vien: Database["public"]["Enums"]["hang_hoi_vien"];
          ho_ten: string;
          id: string;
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
          dong_y_quang_ba?: boolean;
          email?: string | null;
          hang_hoi_vien?: Database["public"]["Enums"]["hang_hoi_vien"];
          ho_ten: string;
          id?: string;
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
          dong_y_quang_ba?: boolean;
          email?: string | null;
          hang_hoi_vien?: Database["public"]["Enums"]["hang_hoi_vien"];
          ho_ten?: string;
          id?: string;
          ma_khach?: string;
          so_dien_thoai?: string | null;
          trang_thai?: Database["public"]["Enums"]["trang_thai_khach_hang"];
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      lich_giu_cho: {
        Row: {
          bat_dau: string;
          het_han_giu_cho: string | null;
          id: string;
          ket_thuc: string;
          san_id: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_luot_dat"];
        };
        ComputedFields: never;
        Insert: {
          bat_dau: string;
          het_han_giu_cho?: string | null;
          id: string;
          ket_thuc: string;
          san_id: string;
          trang_thai: Database["public"]["Enums"]["trang_thai_luot_dat"];
        };
        Update: {
          bat_dau?: string;
          het_han_giu_cho?: string | null;
          id?: string;
          ket_thuc?: string;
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
      luot_dat: {
        Row: {
          ban_chup_bang_gia: NonNullable<Json>;
          ban_chup_chinh_sach: NonNullable<Json>;
          bat_dau: string;
          created_at: string;
          ghi_chu: string | null;
          het_han_giu_cho: string | null;
          id: string;
          kenh_dat: Database["public"]["Enums"]["kenh_dat"];
          ket_thuc: string;
          khach_hang_id: string;
          khung_gio: unknown;
          ma_dat: string;
          nhan_vien_tao_id: string | null;
          phien_ban_dieu_khoan: string;
          san_id: string;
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
          ban_chup_bang_gia?: NonNullable<Json>;
          ban_chup_chinh_sach?: NonNullable<Json>;
          bat_dau: string;
          created_at?: string;
          ghi_chu?: string | null;
          het_han_giu_cho?: string | null;
          id?: string;
          kenh_dat?: Database["public"]["Enums"]["kenh_dat"];
          ket_thuc: string;
          khach_hang_id: string;
          khung_gio?: never;
          ma_dat: string;
          nhan_vien_tao_id?: string | null;
          phien_ban_dieu_khoan: string;
          san_id: string;
          thoi_diem_xac_nhan_dieu_khoan?: string;
          tien_coc_yeu_cau: number;
          tien_san: number;
          tong_du_kien: number;
          trang_thai?: Database["public"]["Enums"]["trang_thai_luot_dat"];
          trang_thai_thanh_toan?: Database["public"]["Enums"]["trang_thai_thanh_toan"];
          updated_at?: string;
        };
        Update: {
          ban_chup_bang_gia?: NonNullable<Json>;
          ban_chup_chinh_sach?: NonNullable<Json>;
          bat_dau?: string;
          created_at?: string;
          ghi_chu?: string | null;
          het_han_giu_cho?: string | null;
          id?: string;
          kenh_dat?: Database["public"]["Enums"]["kenh_dat"];
          ket_thuc?: string;
          khach_hang_id?: string;
          khung_gio?: never;
          ma_dat?: string;
          nhan_vien_tao_id?: string | null;
          phien_ban_dieu_khoan?: string;
          san_id?: string;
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
          trang_thai: Database["public"]["Enums"]["trang_thai_giao_dich"];
        };
        ComputedFields: never;
        Insert: {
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
          trang_thai: Database["public"]["Enums"]["trang_thai_giao_dich"];
        };
        Update: {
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
          trang_thai?: Database["public"]["Enums"]["trang_thai_giao_dich"];
        };
        Relationships: [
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
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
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
      thu_hoi_phien_nhan_vien: { Args: { p_user_id: string }; Returns: undefined };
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
    };
    Enums: {
      hang_hoi_vien: "thuong" | "dong" | "bac" | "vang";
      kenh_dat: "online" | "tai_quay";
      loai_giao_dich: "thu" | "hoan" | "dieu_chinh";
      loai_hang_hoa: "ban_dut" | "cho_thue";
      loai_mon_the_thao: "cau_long" | "pickleball" | "tennis";
      loai_ngay: "thuong" | "cuoi_tuan" | "le";
      loai_phieu_kho: "nhap" | "xuat" | "cho_thue" | "tra" | "bao_hong";
      phuong_thuc_thanh_toan:
        "cong_online_gia_lap" | "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap";
      tinh_trang_dung_cu: "san_sang" | "dang_thue" | "hu_hong_mat";
      trang_thai_giao_dich: "thanh_cong" | "cho_xu_ly" | "that_bai";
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
      trang_thai_thanh_toan: "chua_thu" | "thu_mot_phan" | "da_thu_du" | "cho_hoan" | "da_hoan";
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
      loai_giao_dich: ["thu", "hoan", "dieu_chinh"],
      loai_hang_hoa: ["ban_dut", "cho_thue"],
      loai_mon_the_thao: ["cau_long", "pickleball", "tennis"],
      loai_ngay: ["thuong", "cuoi_tuan", "le"],
      loai_phieu_kho: ["nhap", "xuat", "cho_thue", "tra", "bao_hong"],
      phuong_thuc_thanh_toan: ["cong_online_gia_lap", "tien_mat", "pos_gia_lap", "qr_tinh_gia_lap"],
      tinh_trang_dung_cu: ["san_sang", "dang_thue", "hu_hong_mat"],
      trang_thai_giao_dich: ["thanh_cong", "cho_xu_ly", "that_bai"],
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
      trang_thai_thanh_toan: ["chua_thu", "thu_mot_phan", "da_thu_du", "cho_hoan", "da_hoan"],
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

-- Milestone 1 (#3): Lược đồ lõi — enums, sân, bảng giá, giờ mở cửa, ngày lễ, tham số, khách hàng, nhân viên, lượt đặt & lịch giữ chỗ không PII.
SET search_path TO public, extensions;

CREATE SCHEMA IF NOT EXISTS private;

-- 1. Enums
CREATE TYPE public.loai_mon_the_thao AS ENUM ('cau_long', 'pickleball', 'tennis');
CREATE TYPE public.trang_thai_san AS ENUM ('trong', 'dang_dung', 'bao_tri');
CREATE TYPE public.loai_ngay AS ENUM ('thuong', 'cuoi_tuan', 'le');
CREATE TYPE public.vai_tro_nhan_vien AS ENUM (
  'chu_trung_tam',
  'le_tan',
  'ke_toan',
  'quan_ly_vat_tu',
  'nhan_vien_ve_sinh'
);
CREATE TYPE public.trang_thai_nhan_vien AS ENUM ('hoat_dong', 'nghi_viec', 'thu_hoi');
CREATE TYPE public.trang_thai_khach_hang AS ENUM ('hoat_dong', 'bi_khoa');
CREATE TYPE public.hang_hoi_vien AS ENUM ('thuong', 'dong', 'bac', 'vang');
CREATE TYPE public.trang_thai_luot_dat AS ENUM (
  'cho_coc',
  'da_xac_nhan',
  'dang_su_dung',
  'hoan_thanh',
  'da_huy',
  'het_han',
  'vang_mat'
);
CREATE TYPE public.trang_thai_thanh_toan AS ENUM (
  'chua_thu',
  'thu_mot_phan',
  'da_thu_du',
  'cho_hoan',
  'da_hoan'
);
CREATE TYPE public.kenh_dat AS ENUM ('online', 'tai_quay');

-- Helper trigger function tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION private.cap_nhat_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 2. Bảng sân (B1)
CREATE TABLE public.san (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_san text UNIQUE NOT NULL,
  ten_san text NOT NULL,
  loai_mon public.loai_mon_the_thao NOT NULL,
  suc_chua integer NOT NULL DEFAULT 4 CHECK (suc_chua > 0),
  vi_tri text NOT NULL,
  anh_url text,
  trang_thai public.trang_thai_san NOT NULL DEFAULT 'trong',
  dem_ve_sinh_phut integer NOT NULL DEFAULT 0 CHECK (dem_ve_sinh_phut >= 0),
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_san_updated_at
  BEFORE UPDATE ON public.san
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 3. Bảng giá theo khung giờ và loại ngày (B2)
CREATE TABLE public.bang_gia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_bang_gia text UNIQUE NOT NULL,
  loai_mon public.loai_mon_the_thao NOT NULL,
  loai_ngay public.loai_ngay NOT NULL,
  tu_phut integer NOT NULL CHECK (tu_phut >= 0 AND tu_phut < 1440),
  den_phut integer NOT NULL CHECK (den_phut > tu_phut AND den_phut <= 1440),
  don_gia_gio integer NOT NULL CHECK (don_gia_gio >= 0),
  hieu_luc_tu date NOT NULL,
  het_han_tu date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (het_han_tu IS NULL OR het_han_tu > hieu_luc_tu),
  CONSTRAINT bang_gia_khong_chong EXCLUDE USING gist (
    loai_mon WITH =,
    loai_ngay WITH =,
    int4range(tu_phut, den_phut, '[)') WITH &&,
    daterange(hieu_luc_tu, COALESCE(het_han_tu, 'infinity'::date), '[)') WITH &&
  )
);

CREATE TRIGGER trg_bang_gia_updated_at
  BEFORE UPDATE ON public.bang_gia
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 4. Giờ mở cửa theo thứ và mùa (B3)
CREATE TABLE public.gio_mo_cua (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thu_trong_tuan integer NOT NULL CHECK (thu_trong_tuan BETWEEN 0 AND 6),
  mua text NOT NULL DEFAULT 'mac_dinh',
  hieu_luc_tu date NOT NULL DEFAULT '2026-01-01',
  het_han_tu date,
  gio_mo_phut integer NOT NULL CHECK (gio_mo_phut >= 0 AND gio_mo_phut < 1440),
  gio_dong_phut integer NOT NULL CHECK (gio_dong_phut > gio_mo_phut AND gio_dong_phut <= 1440),
  dang_mo_cua boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (het_han_tu IS NULL OR het_han_tu > hieu_luc_tu),
  CONSTRAINT gio_mo_cua_khong_chong EXCLUDE USING gist (
    thu_trong_tuan WITH =,
    daterange(hieu_luc_tu, COALESCE(het_han_tu, 'infinity'::date), '[)') WITH &&
  )
);

CREATE TRIGGER trg_gio_mo_cua_updated_at
  BEFORE UPDATE ON public.gio_mo_cua
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 5. Ngày lễ
CREATE TABLE public.ngay_le (
  ngay date PRIMARY KEY,
  ten_ngay_le text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Tham số hệ thống (mục 6.1)
CREATE TABLE public.tham_so_he_thong (
  khoa text PRIMARY KEY,
  gia_tri text NOT NULL,
  kieu_du_lieu text NOT NULL DEFAULT 'integer',
  mo_ta text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

CREATE TRIGGER trg_tham_so_he_thong_updated_at
  BEFORE UPDATE ON public.tham_so_he_thong
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 7. Khách hàng (A1, mục 6.3: không tự gộp hồ sơ chỉ vì trùng SĐT)
CREATE TABLE public.khach_hang (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  ma_khach text UNIQUE NOT NULL,
  ho_ten text NOT NULL,
  so_dien_thoai text,
  email text,
  diem_tich_luy integer NOT NULL DEFAULT 0 CHECK (diem_tich_luy >= 0),
  diem_phat_no_show integer NOT NULL DEFAULT 0 CHECK (diem_phat_no_show >= 0),
  hang_hoi_vien public.hang_hoi_vien NOT NULL DEFAULT 'thuong',
  dong_y_quang_ba boolean NOT NULL DEFAULT false,
  trang_thai public.trang_thai_khach_hang NOT NULL DEFAULT 'hoat_dong',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_khach_hang_email
  ON public.khach_hang (lower(email))
  WHERE email IS NOT NULL;

CREATE INDEX idx_khach_hang_user_id
  ON public.khach_hang (user_id);

CREATE TRIGGER trg_khach_hang_updated_at
  BEFORE UPDATE ON public.khach_hang
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 8. Nhân viên (A2, A3)
CREATE TABLE public.nhan_vien (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  ma_nhan_vien text UNIQUE NOT NULL,
  ho_ten text NOT NULL,
  so_dien_thoai text NOT NULL,
  cccd text NOT NULL,
  ten_dang_nhap text UNIQUE NOT NULL,
  vai_tro public.vai_tro_nhan_vien NOT NULL,
  trang_thai public.trang_thai_nhan_vien NOT NULL DEFAULT 'hoat_dong',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_nhan_vien_user_id
  ON public.nhan_vien (user_id);

CREATE TRIGGER trg_nhan_vien_updated_at
  BEFORE UPDATE ON public.nhan_vien
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 9. Lượt đặt sân (C1–C5, N4, N9)
CREATE TABLE public.luot_dat (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_dat text UNIQUE NOT NULL,
  khach_hang_id uuid NOT NULL REFERENCES public.khach_hang(id),
  san_id uuid NOT NULL REFERENCES public.san(id),
  nhan_vien_tao_id uuid REFERENCES public.nhan_vien(id),
  kenh_dat public.kenh_dat NOT NULL DEFAULT 'online',
  bat_dau timestamptz NOT NULL,
  ket_thuc timestamptz NOT NULL,
  khung_gio tstzrange GENERATED ALWAYS AS (tstzrange(bat_dau, ket_thuc, '[)')) STORED,
  tien_san integer NOT NULL CHECK (tien_san >= 0),
  tien_coc_yeu_cau integer NOT NULL CHECK (tien_coc_yeu_cau >= 0),
  tong_du_kien integer NOT NULL CHECK (tong_du_kien >= 0),
  het_han_giu_cho timestamptz,
  trang_thai public.trang_thai_luot_dat NOT NULL DEFAULT 'cho_coc',
  trang_thai_thanh_toan public.trang_thai_thanh_toan NOT NULL DEFAULT 'chua_thu',
  ban_chup_bang_gia jsonb NOT NULL DEFAULT '{}'::jsonb,
  ban_chup_chinh_sach jsonb NOT NULL DEFAULT '{}'::jsonb,
  phien_ban_dieu_khoan text NOT NULL,
  thoi_diem_xac_nhan_dieu_khoan timestamptz NOT NULL DEFAULT now(),
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (bat_dau < ket_thuc),
  CONSTRAINT luot_dat_khong_chong_lich EXCLUDE USING gist (
    san_id WITH =,
    khung_gio WITH &&
  ) WHERE (trang_thai IN ('cho_coc', 'da_xac_nhan', 'dang_su_dung'))
);

CREATE INDEX idx_luot_dat_khach_hang_id
  ON public.luot_dat (khach_hang_id);

CREATE INDEX idx_luot_dat_san_bat_dau
  ON public.luot_dat (san_id, bat_dau);

CREATE INDEX idx_luot_dat_trang_thai_het_han
  ON public.luot_dat (trang_thai, het_han_giu_cho);

CREATE TRIGGER trg_luot_dat_updated_at
  BEFORE UPDATE ON public.luot_dat
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 10. Lịch giữ chỗ không chứa PII (phục vụ lưới lịch công khai, Realtime & nhân viên vệ sinh)
CREATE TABLE public.lich_giu_cho (
  id uuid PRIMARY KEY,
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE CASCADE,
  bat_dau timestamptz NOT NULL,
  ket_thuc timestamptz NOT NULL,
  trang_thai public.trang_thai_luot_dat NOT NULL,
  het_han_giu_cho timestamptz,
  CHECK (bat_dau < ket_thuc)
);

CREATE INDEX idx_lich_giu_cho_san_bat_dau
  ON public.lich_giu_cho (san_id, bat_dau);

CREATE OR REPLACE FUNCTION private.dong_bo_lich_giu_cho()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.lich_giu_cho WHERE id = OLD.id;
    RETURN OLD;
  END IF;

  IF NEW.trang_thai IN ('cho_coc', 'da_xac_nhan', 'dang_su_dung') THEN
    INSERT INTO public.lich_giu_cho (
      id,
      san_id,
      bat_dau,
      ket_thuc,
      trang_thai,
      het_han_giu_cho
    )
    VALUES (
      NEW.id,
      NEW.san_id,
      NEW.bat_dau,
      NEW.ket_thuc,
      NEW.trang_thai,
      NEW.het_han_giu_cho
    )
    ON CONFLICT (id) DO UPDATE SET
      san_id = EXCLUDED.san_id,
      bat_dau = EXCLUDED.bat_dau,
      ket_thuc = EXCLUDED.ket_thuc,
      trang_thai = EXCLUDED.trang_thai,
      het_han_giu_cho = EXCLUDED.het_han_giu_cho;
  ELSE
    DELETE FROM public.lich_giu_cho WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_luot_dat_dong_bo_lich_giu_cho
  AFTER INSERT OR UPDATE OR DELETE ON public.luot_dat
  FOR EACH ROW EXECUTE FUNCTION private.dong_bo_lich_giu_cho();

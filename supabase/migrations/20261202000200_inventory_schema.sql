-- Milestone 1 (#13): Lược đồ kho hàng hóa, dụng cụ và phiếu biến động kho (E1–E3).
SET search_path TO public, extensions;

-- 1. Enums
CREATE TYPE public.loai_hang_hoa AS ENUM ('ban_dut', 'cho_thue');
CREATE TYPE public.tinh_trang_dung_cu AS ENUM ('san_sang', 'dang_thue', 'hu_hong_mat');
CREATE TYPE public.loai_phieu_kho AS ENUM ('nhap', 'xuat', 'cho_thue', 'tra', 'bao_hong');

-- 2. Hàng hóa & dụng cụ
CREATE TABLE public.hang_hoa_dung_cu (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_hang text UNIQUE NOT NULL,
  ten_hang text NOT NULL,
  loai public.loai_hang_hoa NOT NULL,
  don_vi text NOT NULL,
  ton_kho integer NOT NULL DEFAULT 0 CHECK (ton_kho >= 0),
  so_luong_kha_dung integer NOT NULL DEFAULT 0 CHECK (
    so_luong_kha_dung >= 0 AND so_luong_kha_dung <= ton_kho
  ),
  muc_canh_bao integer NOT NULL DEFAULT 0 CHECK (muc_canh_bao >= 0),
  gia_ban integer NOT NULL DEFAULT 0 CHECK (gia_ban >= 0),
  gia_thue integer NOT NULL DEFAULT 0 CHECK (gia_thue >= 0),
  tien_coc_mac_dinh integer NOT NULL DEFAULT 0 CHECK (tien_coc_mac_dinh >= 0),
  tinh_trang public.tinh_trang_dung_cu NOT NULL DEFAULT 'san_sang',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_hang_hoa_dung_cu_updated_at
  BEFORE UPDATE ON public.hang_hoa_dung_cu
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 3. Phiếu kho (truy vết biến động tồn kho)
CREATE TABLE public.phieu_kho (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_phieu text UNIQUE NOT NULL,
  loai_phieu public.loai_phieu_kho NOT NULL,
  luot_dat_id uuid REFERENCES public.luot_dat(id),
  nhan_vien_id uuid NOT NULL REFERENCES public.nhan_vien(id),
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phieu_kho_luot_dat_id
  ON public.phieu_kho (luot_dat_id);

CREATE INDEX idx_phieu_kho_nhan_vien_id
  ON public.phieu_kho (nhan_vien_id);

-- 4. Chi tiết phiếu kho
CREATE TABLE public.chi_tiet_phieu_kho (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phieu_kho_id uuid NOT NULL REFERENCES public.phieu_kho(id) ON DELETE RESTRICT,
  hang_hoa_id uuid NOT NULL REFERENCES public.hang_hoa_dung_cu(id) ON DELETE RESTRICT,
  so_luong integer NOT NULL CHECK (so_luong > 0),
  don_gia integer NOT NULL DEFAULT 0 CHECK (don_gia >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_chi_tiet_phieu_kho_phieu_kho_id
  ON public.chi_tiet_phieu_kho (phieu_kho_id);

CREATE INDEX idx_chi_tiet_phieu_kho_hang_hoa_id
  ON public.chi_tiet_phieu_kho (hang_hoa_id);

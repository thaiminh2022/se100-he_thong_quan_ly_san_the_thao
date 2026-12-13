-- Milestone 2 (#17-#19, #21, #24, #25, #28, #29, #31): Chi tiết hóa đơn, thuê dụng cụ, sự cố, xử lý lượt ảnh hưởng và nhật ký thông báo.
SET search_path TO public, extensions;

-- 1. Enums
CREATE TYPE public.loai_dong_hoa_don AS ENUM ('fb', 'thue_dung_cu', 'phi_phat_sinh', 'giam_gia');
CREATE TYPE public.trang_thai_thue_dung_cu AS ENUM ('dang_thue', 'da_tra', 'hu_hong', 'mat');
CREATE TYPE public.muc_do_su_co AS ENUM ('thap', 'trung_binh', 'nghiem_trong');
CREATE TYPE public.trang_thai_su_co AS ENUM ('moi', 'dang_xu_ly', 'da_khac_phuc');
CREATE TYPE public.phuong_an_xu_ly_anh_huong AS ENUM ('doi_san_gio', 'huy_hoan_tien', 'cong_vi_diem');
CREATE TYPE public.trang_thai_thong_bao AS ENUM ('cho_gui', 'da_gui', 'that_bai');

-- 2. Bổ sung cột vận hành trên bảng luot_dat (C4, C6, F3)
ALTER TABLE public.luot_dat
  ADD COLUMN thoi_diem_check_in timestamptz,
  ADD COLUMN thoi_diem_check_out timestamptz,
  ADD COLUMN ly_do_huy text,
  ADD COLUMN phi_huy integer NOT NULL DEFAULT 0 CHECK (phi_huy >= 0),
  ADD COLUMN da_ghi_diem_phat_no_show boolean NOT NULL DEFAULT false;

-- 3. Chi tiết hóa đơn gộp (D3, E1, E2)
CREATE TABLE public.chi_tiet_hoa_don (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  loai public.loai_dong_hoa_don NOT NULL,
  hang_hoa_id uuid REFERENCES public.hang_hoa_dung_cu(id) ON DELETE RESTRICT,
  phieu_kho_id uuid REFERENCES public.phieu_kho(id) ON DELETE RESTRICT,
  ten_muc text NOT NULL,
  so_luong integer NOT NULL DEFAULT 1 CHECK (so_luong > 0),
  don_gia integer NOT NULL CHECK (don_gia >= 0),
  thanh_tien integer GENERATED ALWAYS AS (so_luong * don_gia) STORED,
  ma_giam_gia text,
  nhan_vien_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_chi_tiet_hoa_don_luot_dat_id
  ON public.chi_tiet_hoa_don (luot_dat_id, created_at);

CREATE TRIGGER trg_nhat_ky_chi_tiet_hoa_don
  AFTER INSERT OR UPDATE OR DELETE ON public.chi_tiet_hoa_don
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 4. Phiếu thuê & trả dụng cụ (E2)
CREATE TABLE public.phieu_thue_dung_cu (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_phieu_thue text UNIQUE NOT NULL,
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  hang_hoa_id uuid NOT NULL REFERENCES public.hang_hoa_dung_cu(id) ON DELETE RESTRICT,
  so_luong integer NOT NULL CHECK (so_luong > 0),
  don_gia_thue integer NOT NULL CHECK (don_gia_thue >= 0),
  tien_coc_dung_cu integer NOT NULL DEFAULT 0 CHECK (tien_coc_dung_cu >= 0),
  trang_thai public.trang_thai_thue_dung_cu NOT NULL DEFAULT 'dang_thue',
  phieu_kho_thue_id uuid REFERENCES public.phieu_kho(id) ON DELETE RESTRICT,
  phieu_kho_tra_id uuid REFERENCES public.phieu_kho(id) ON DELETE RESTRICT,
  chi_tiet_hoa_don_id uuid REFERENCES public.chi_tiet_hoa_don(id) ON DELETE RESTRICT,
  nhan_vien_cho_thue_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  nhan_vien_nhan_tra_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  thoi_diem_thue timestamptz NOT NULL DEFAULT now(),
  thoi_diem_tra timestamptz,
  da_hoan_coc_dung_cu boolean NOT NULL DEFAULT false,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phieu_thue_dung_cu_luot_dat_id
  ON public.phieu_thue_dung_cu (luot_dat_id);

CREATE INDEX idx_phieu_thue_dung_cu_hang_hoa_id
  ON public.phieu_thue_dung_cu (hang_hoa_id);

CREATE INDEX idx_phieu_thue_dung_cu_trang_thai
  ON public.phieu_thue_dung_cu (trang_thai);

CREATE TRIGGER trg_phieu_thue_dung_cu_updated_at
  BEFORE UPDATE ON public.phieu_thue_dung_cu
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_phieu_thue_dung_cu
  AFTER INSERT OR UPDATE OR DELETE ON public.phieu_thue_dung_cu
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 5. Ticket sự cố sân (G2)
CREATE TABLE public.su_co (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_ticket text UNIQUE NOT NULL,
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE RESTRICT,
  vi_tri_chi_tiet text NOT NULL,
  muc_do public.muc_do_su_co NOT NULL DEFAULT 'trung_binh',
  chan_dat_san boolean NOT NULL DEFAULT true,
  mo_ta text NOT NULL,
  trang_thai public.trang_thai_su_co NOT NULL DEFAULT 'moi',
  nguoi_bao_uid uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  nguoi_bao_ten text NOT NULL,
  nguoi_bao_vai_tro text NOT NULL,
  nguoi_xu_ly_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  chi_phi integer NOT NULL DEFAULT 0 CHECK (chi_phi >= 0),
  ket_qua_xu_ly text,
  thoi_diem_khac_phuc timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_su_co_san_trang_thai
  ON public.su_co (san_id, trang_thai);

CREATE INDEX idx_su_co_created_at
  ON public.su_co (created_at DESC);

CREATE TRIGGER trg_su_co_updated_at
  BEFORE UPDATE ON public.su_co
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_su_co
  AFTER INSERT OR UPDATE OR DELETE ON public.su_co
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 6. Xử lý lượt đặt bị ảnh hưởng khi đóng sân (G3)
CREATE TABLE public.xu_ly_luot_anh_huong (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  su_co_id uuid REFERENCES public.su_co(id) ON DELETE SET NULL,
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE RESTRICT,
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  phuong_an public.phuong_an_xu_ly_anh_huong NOT NULL,
  yeu_cau_hoan_tien_id uuid REFERENCES public.yeu_cau_hoan_tien(id) ON DELETE RESTRICT,
  diem_bu integer NOT NULL DEFAULT 0 CHECK (diem_bu >= 0),
  nhan_vien_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_xu_ly_luot_anh_huong_luot_dat_id
  ON public.xu_ly_luot_anh_huong (luot_dat_id);

CREATE INDEX idx_xu_ly_luot_anh_huong_san_id
  ON public.xu_ly_luot_anh_huong (san_id);

-- 7. Nhật ký thông báo gửi email (W3, G3)
CREATE TABLE public.nhat_ky_thong_bao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_chong_trung text UNIQUE,
  loai text NOT NULL,
  kenh text NOT NULL DEFAULT 'email',
  nguoi_nhan_email text NOT NULL,
  tieu_de text NOT NULL,
  noi_dung_tom_tat text,
  luot_dat_id uuid REFERENCES public.luot_dat(id) ON DELETE SET NULL,
  su_co_id uuid REFERENCES public.su_co(id) ON DELETE SET NULL,
  trang_thai public.trang_thai_thong_bao NOT NULL DEFAULT 'cho_gui',
  nha_cung_cap text,
  ma_phan_hoi text,
  loi text,
  thoi_diem_gui timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_nhat_ky_thong_bao_luot_dat_id
  ON public.nhat_ky_thong_bao (luot_dat_id);

CREATE INDEX idx_nhat_ky_thong_bao_su_co_id
  ON public.nhat_ky_thong_bao (su_co_id);

CREATE INDEX idx_nhat_ky_thong_bao_created_at
  ON public.nhat_ky_thong_bao (created_at DESC);

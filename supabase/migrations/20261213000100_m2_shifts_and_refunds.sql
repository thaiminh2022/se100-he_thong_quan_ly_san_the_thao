-- Milestone 2 (#20, #22, #23): Ca làm việc (G1, D5), cột ca làm trên thanh_toan (D2) và yêu cầu hoàn tiền (D4).
SET search_path TO public, extensions;

-- 1. Enums
CREATE TYPE public.trang_thai_ca_lam AS ENUM ('dang_mo', 'da_chot');
CREATE TYPE public.trang_thai_xu_ly_chenh_lech AS ENUM ('khong_chenh_lech', 'cho_xu_ly', 'da_xu_ly');
CREATE TYPE public.trang_thai_hoan_tien AS ENUM ('cho_duyet', 'da_duyet', 'da_hoan', 'tu_choi');

-- 2. Bảng ca làm việc (G1, D5)
CREATE TABLE public.ca_lam (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_ca text UNIQUE NOT NULL,
  nhan_vien_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  thoi_diem_mo timestamptz NOT NULL DEFAULT now(),
  thoi_diem_chot timestamptz,
  tien_mat_dau_ca integer NOT NULL DEFAULT 0 CHECK (tien_mat_dau_ca >= 0),
  trang_thai public.trang_thai_ca_lam NOT NULL DEFAULT 'dang_mo',
  du_kien_tien_mat integer NOT NULL DEFAULT 0 CHECK (du_kien_tien_mat >= 0),
  du_kien_pos integer NOT NULL DEFAULT 0 CHECK (du_kien_pos >= 0),
  du_kien_qr integer NOT NULL DEFAULT 0 CHECK (du_kien_qr >= 0),
  du_kien_online integer NOT NULL DEFAULT 0 CHECK (du_kien_online >= 0),
  du_kien_hoan_tien integer NOT NULL DEFAULT 0 CHECK (du_kien_hoan_tien >= 0),
  thuc_te_tien_mat integer CHECK (thuc_te_tien_mat IS NULL OR thuc_te_tien_mat >= 0),
  thuc_te_pos integer CHECK (thuc_te_pos IS NULL OR thuc_te_pos >= 0),
  thuc_te_qr integer CHECK (thuc_te_qr IS NULL OR thuc_te_qr >= 0),
  chenh_lech_tien_mat integer NOT NULL DEFAULT 0,
  chenh_lech_pos integer NOT NULL DEFAULT 0,
  chenh_lech_qr integer NOT NULL DEFAULT 0,
  ly_do_chenh_lech text,
  nguoi_phu_trach_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  trang_thai_xu_ly public.trang_thai_xu_ly_chenh_lech NOT NULL DEFAULT 'khong_chenh_lech',
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_ca_lam_dang_mo_nhan_vien
  ON public.ca_lam (nhan_vien_id)
  WHERE trang_thai = 'dang_mo';

CREATE INDEX idx_ca_lam_thoi_diem_mo
  ON public.ca_lam (thoi_diem_mo DESC);

CREATE TRIGGER trg_ca_lam_updated_at
  BEFORE UPDATE ON public.ca_lam
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_ca_lam
  AFTER INSERT OR UPDATE OR DELETE ON public.ca_lam
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 3. Bổ sung cột gắn ca làm & tiền mặt trên bảng thanh_toan (D2, G1)
ALTER TABLE public.thanh_toan
  ADD COLUMN ca_lam_id uuid REFERENCES public.ca_lam(id) ON DELETE RESTRICT,
  ADD COLUMN tien_khach_dua integer CHECK (tien_khach_dua IS NULL OR tien_khach_dua >= 0),
  ADD COLUMN tien_tra_lai integer CHECK (tien_tra_lai IS NULL OR tien_tra_lai >= 0);

CREATE INDEX idx_thanh_toan_ca_lam_id
  ON public.thanh_toan (ca_lam_id);

CREATE INDEX idx_thanh_toan_thu_ngan_id
  ON public.thanh_toan (thu_ngan_id);

-- 4. Bảng yêu cầu hoàn tiền có phê duyệt (D4)
CREATE TABLE public.yeu_cau_hoan_tien (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_yeu_cau text UNIQUE NOT NULL,
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  so_tien integer NOT NULL CHECK (so_tien > 0),
  ly_do text NOT NULL,
  nguon_goc text NOT NULL DEFAULT 'huy_luot_dat' CHECK (
    nguon_goc IN ('huy_luot_dat', 'dong_san', 'dieu_chinh')
  ),
  trang_thai public.trang_thai_hoan_tien NOT NULL DEFAULT 'cho_duyet',
  nguoi_yeu_cau_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  nguoi_yeu_cau_uid uuid,
  nguoi_duyet_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  thoi_diem_duyet timestamptz,
  ly_do_tu_choi text,
  chung_tu_xac_nhan text,
  phuong_thuc_hoan public.phuong_thuc_thanh_toan,
  thanh_toan_id uuid UNIQUE REFERENCES public.thanh_toan(id) ON DELETE RESTRICT,
  thoi_diem_hoan timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_yeu_cau_hoan_tien_luot_dat_id
  ON public.yeu_cau_hoan_tien (luot_dat_id);

CREATE INDEX idx_yeu_cau_hoan_tien_trang_thai
  ON public.yeu_cau_hoan_tien (trang_thai, created_at DESC);

CREATE TRIGGER trg_yeu_cau_hoan_tien_updated_at
  BEFORE UPDATE ON public.yeu_cau_hoan_tien
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_yeu_cau_hoan_tien
  AFTER INSERT OR UPDATE OR DELETE ON public.yeu_cau_hoan_tien
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

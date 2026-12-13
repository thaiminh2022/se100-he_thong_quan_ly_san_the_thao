-- Milestone 1 (#11, #15): Thanh toán chỉ thêm (append-only) và nhật ký thao tác bất biến (N3, N5, G4, A3).
SET search_path TO public, extensions;

-- 1. Enums thanh toán
CREATE TYPE public.loai_giao_dich AS ENUM ('thu', 'hoan', 'dieu_chinh');
CREATE TYPE public.phuong_thuc_thanh_toan AS ENUM (
  'cong_online_gia_lap',
  'tien_mat',
  'pos_gia_lap',
  'qr_tinh_gia_lap'
);
CREATE TYPE public.trang_thai_giao_dich AS ENUM ('thanh_cong', 'cho_xu_ly', 'that_bai');

-- 2. Bảng giao dịch thanh toán (chỉ thêm)
CREATE TABLE public.thanh_toan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_giao_dich text UNIQUE NOT NULL,
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  loai public.loai_giao_dich NOT NULL DEFAULT 'thu',
  so_tien integer NOT NULL CHECK (so_tien > 0),
  phuong_thuc public.phuong_thuc_thanh_toan NOT NULL,
  ma_tham_chieu text,
  trang_thai public.trang_thai_giao_dich NOT NULL,
  thu_ngan_id uuid REFERENCES public.nhan_vien(id),
  du_lieu_webhook jsonb,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_thanh_toan_luot_dat_created
  ON public.thanh_toan (luot_dat_id, created_at);

-- 3. Bảng nhật ký thao tác (chỉ thêm)
CREATE TABLE public.nhat_ky_thao_tac (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bang text NOT NULL,
  ban_ghi_id uuid,
  hanh_dong text NOT NULL CHECK (hanh_dong IN ('INSERT', 'UPDATE', 'DELETE')),
  nguoi_thuc_hien_uid uuid,
  nguoi_thuc_hien_ten text,
  vai_tro text,
  du_lieu_truoc jsonb,
  du_lieu_sau jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_nhat_ky_bang_ban_ghi
  ON public.nhat_ky_thao_tac (bang, ban_ghi_id, created_at DESC);

-- 4. Cưỡng chế bảng chỉ thêm (append-only)
REVOKE UPDATE, DELETE ON public.thanh_toan, public.nhat_ky_thao_tac FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.cam_sua_xoa_bat_bien()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'Bảng chỉ thêm, không được sửa hoặc xóa (%).', TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$$;

CREATE TRIGGER trg_thanh_toan_bat_bien
  BEFORE UPDATE OR DELETE ON public.thanh_toan
  FOR EACH ROW EXECUTE FUNCTION private.cam_sua_xoa_bat_bien();

CREATE TRIGGER trg_nhat_ky_bat_bien
  BEFORE UPDATE OR DELETE ON public.nhat_ky_thao_tac
  FOR EACH ROW EXECUTE FUNCTION private.cam_sua_xoa_bat_bien();

-- 5. Trigger ghi nhật ký thao tác tự động (G4, N5, A3)
CREATE OR REPLACE FUNCTION private.ghi_nhat_ky_thao_tac()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor_override text;
  v_uid uuid;
  v_ten text;
  v_vai_tro text;
  v_ban_ghi_id uuid;
  v_truoc jsonb;
  v_sau jsonb;
BEGIN
  v_actor_override := NULLIF(current_setting('app.actor_override', true), '');

  IF v_actor_override IS NOT NULL THEN
    v_uid := NULL;
    v_ten := v_actor_override;
    v_vai_tro := 'system';
  ELSE
    v_uid := auth.uid();
    IF v_uid IS NOT NULL THEN
      SELECT nv.ho_ten, nv.vai_tro::text
      INTO v_ten, v_vai_tro
      FROM public.nhan_vien nv
      WHERE nv.user_id = v_uid
      LIMIT 1;

      IF v_ten IS NULL THEN
        SELECT kh.ho_ten
        INTO v_ten
        FROM public.khach_hang kh
        WHERE kh.user_id = v_uid
        LIMIT 1;

        IF v_ten IS NOT NULL THEN
          v_vai_tro := 'khach_hang';
        END IF;
      END IF;
    END IF;

    IF v_ten IS NULL THEN
      v_ten := 'he_thong';
      v_vai_tro := 'system';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    v_ban_ghi_id := OLD.id;
    v_truoc := to_jsonb(OLD);
    v_sau := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    v_ban_ghi_id := NEW.id;
    v_truoc := to_jsonb(OLD);
    v_sau := to_jsonb(NEW);
  ELSE
    v_ban_ghi_id := NEW.id;
    v_truoc := NULL;
    v_sau := to_jsonb(NEW);
  END IF;

  INSERT INTO public.nhat_ky_thao_tac (
    bang,
    ban_ghi_id,
    hanh_dong,
    nguoi_thuc_hien_uid,
    nguoi_thuc_hien_ten,
    vai_tro,
    du_lieu_truoc,
    du_lieu_sau
  )
  VALUES (
    TG_TABLE_NAME,
    v_ban_ghi_id,
    TG_OP,
    v_uid,
    v_ten,
    v_vai_tro,
    v_truoc,
    v_sau
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_nhat_ky_luot_dat
  AFTER INSERT OR UPDATE OR DELETE ON public.luot_dat
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

CREATE TRIGGER trg_nhat_ky_thanh_toan
  AFTER INSERT OR UPDATE OR DELETE ON public.thanh_toan
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

CREATE TRIGGER trg_nhat_ky_nhan_vien
  AFTER INSERT OR UPDATE OR DELETE ON public.nhan_vien
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

CREATE TRIGGER trg_nhat_ky_bang_gia
  AFTER INSERT OR UPDATE OR DELETE ON public.bang_gia
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

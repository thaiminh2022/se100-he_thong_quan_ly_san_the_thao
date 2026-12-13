-- Milestone 3 (#44, #34, #42): Đệm vệ sinh theo sân (B4), lịch lặp lại (C7), lịch bảo trì định kỳ (G6)
-- và bảng chiem_cho_san dùng chung một cơ chế EXCLUDE USING gist chống trùng lịch ở tầng CSDL.
SET search_path TO public, extensions;

-- 1. Mở rộng luot_dat, khach_hang, lich_giu_cho
ALTER TABLE public.luot_dat
  ADD COLUMN IF NOT EXISTS dem_ve_sinh_phut_chup integer NOT NULL DEFAULT 0 CHECK (dem_ve_sinh_phut_chup >= 0),
  ADD COLUMN IF NOT EXISTS lich_lap_lai_id uuid;

ALTER TABLE public.khach_hang
  ADD COLUMN IF NOT EXISTS la_khach_co_dinh boolean NOT NULL DEFAULT false;

ALTER TABLE public.lich_giu_cho
  ADD COLUMN IF NOT EXISTS loai_nguon text NOT NULL DEFAULT 'luot_dat',
  ADD COLUMN IF NOT EXISTS dem_ve_sinh_phut integer NOT NULL DEFAULT 0;

-- 2. Tham số cho lịch lặp lại (C7)
INSERT INTO public.tham_so_he_thong (khoa, gia_tri, kieu_du_lieu, mo_ta)
VALUES
  ('dat_lap_lai_toi_da_ngay', '90', 'integer', 'Số ngày tối đa cho phép tạo chuỗi lịch lặp lại khách cố định (quý ~ 90 ngày)'),
  ('dat_lap_lai_toi_da_tuan', '13', 'integer', 'Số tuần tối đa cho phép tạo một chuỗi lịch lặp lại')
ON CONFLICT (khoa) DO NOTHING;

-- 3. Bảng lịch lặp lại cho khách cố định (C7)
CREATE TABLE public.lich_lap_lai (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_chuoi text UNIQUE NOT NULL,
  khach_hang_id uuid NOT NULL REFERENCES public.khach_hang(id) ON DELETE RESTRICT,
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE RESTRICT,
  thu_trong_tuan integer NOT NULL CHECK (thu_trong_tuan BETWEEN 0 AND 6),
  tu_phut integer NOT NULL CHECK (tu_phut >= 0 AND tu_phut < 1440),
  den_phut integer NOT NULL CHECK (den_phut > tu_phut AND den_phut <= 1440),
  ngay_bat_dau date NOT NULL,
  so_tuan integer NOT NULL CHECK (so_tuan > 0),
  trang_thai text NOT NULL DEFAULT 'dang_hoat_dong' CHECK (trang_thai IN ('dang_hoat_dong', 'da_huy', 'hoan_thanh')),
  nhan_vien_tao_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.luot_dat
  ADD CONSTRAINT fk_luot_dat_lich_lap_lai
  FOREIGN KEY (lich_lap_lai_id) REFERENCES public.lich_lap_lai(id) ON DELETE SET NULL;

CREATE INDEX idx_luot_dat_lich_lap_lai_id
  ON public.luot_dat (lich_lap_lai_id);

CREATE INDEX idx_lich_lap_lai_khach_hang_id
  ON public.lich_lap_lai (khach_hang_id);

CREATE TRIGGER trg_lich_lap_lai_updated_at
  BEFORE UPDATE ON public.lich_lap_lai
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_lich_lap_lai
  AFTER INSERT OR UPDATE OR DELETE ON public.lich_lap_lai
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 4. Bảng lịch bảo trì định kỳ (G6)
CREATE TABLE public.lich_bao_tri (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_bao_tri text UNIQUE NOT NULL,
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE RESTRICT,
  bat_dau timestamptz NOT NULL,
  ket_thuc timestamptz NOT NULL,
  mo_ta text NOT NULL,
  nhan_vien_phu_trach_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  dinh_ky_tuan integer NOT NULL DEFAULT 0 CHECK (dinh_ky_tuan >= 0),
  lich_goc_id uuid REFERENCES public.lich_bao_tri(id) ON DELETE SET NULL,
  chi_phi integer NOT NULL DEFAULT 0 CHECK (chi_phi >= 0),
  trang_thai text NOT NULL DEFAULT 'len_lich' CHECK (trang_thai IN ('len_lich', 'dang_thuc_hien', 'hoan_thanh', 'da_huy')),
  nhan_vien_tao_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (bat_dau < ket_thuc)
);

CREATE INDEX idx_lich_bao_tri_san_bat_dau
  ON public.lich_bao_tri (san_id, bat_dau);

CREATE TRIGGER trg_lich_bao_tri_updated_at
  BEFORE UPDATE ON public.lich_bao_tri
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_lich_bao_tri
  AFTER INSERT OR UPDATE OR DELETE ON public.lich_bao_tri
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 5. Bảng chiếm chỗ sân dùng chung (B4, C7, G6, H2)
CREATE TABLE public.chiem_cho_san (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE CASCADE,
  loai_nguon text NOT NULL CHECK (loai_nguon IN ('luot_dat', 'bao_tri', 'giai_dau')),
  nguon_id uuid NOT NULL,
  bat_dau timestamptz NOT NULL,
  ket_thuc timestamptz NOT NULL,
  dem_ve_sinh_phut integer NOT NULL DEFAULT 0 CHECK (dem_ve_sinh_phut >= 0),
  ket_thuc_co_dem timestamptz NOT NULL,
  khung_chiem tstzrange GENERATED ALWAYS AS (tstzrange(bat_dau, ket_thuc_co_dem, '[)')) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (bat_dau < ket_thuc AND ket_thuc <= ket_thuc_co_dem),
  UNIQUE (loai_nguon, nguon_id),
  CONSTRAINT chiem_cho_san_khong_chong EXCLUDE USING gist (
    san_id WITH =,
    khung_chiem WITH &&
  )
);

CREATE INDEX idx_chiem_cho_san_san_bat_dau
  ON public.chiem_cho_san (san_id, bat_dau);

-- Backfill dữ liệu lượt đặt đang hoạt động vào chiem_cho_san
INSERT INTO public.chiem_cho_san (
  san_id, loai_nguon, nguon_id, bat_dau, ket_thuc, dem_ve_sinh_phut, ket_thuc_co_dem
)
SELECT
  ld.san_id,
  'luot_dat',
  ld.id,
  ld.bat_dau,
  ld.ket_thuc,
  ld.dem_ve_sinh_phut_chup,
  ld.ket_thuc + make_interval(mins => ld.dem_ve_sinh_phut_chup)
FROM public.luot_dat ld
WHERE ld.trang_thai IN ('cho_coc', 'da_xac_nhan', 'dang_su_dung')
ON CONFLICT (loai_nguon, nguon_id) DO NOTHING;

-- 6. Cập nhật trigger đồng bộ từ luot_dat -> chiem_cho_san + lich_giu_cho
CREATE OR REPLACE FUNCTION private.dong_bo_lich_giu_cho()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ket_thuc_co_dem timestamptz;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.lich_giu_cho WHERE id = OLD.id;
    DELETE FROM public.chiem_cho_san WHERE loai_nguon = 'luot_dat' AND nguon_id = OLD.id;
    RETURN OLD;
  END IF;

  IF NEW.trang_thai IN ('cho_coc', 'da_xac_nhan', 'dang_su_dung') THEN
    v_ket_thuc_co_dem := NEW.ket_thuc + make_interval(mins => COALESCE(NEW.dem_ve_sinh_phut_chup, 0));

    INSERT INTO public.chiem_cho_san (
      san_id,
      loai_nguon,
      nguon_id,
      bat_dau,
      ket_thuc,
      dem_ve_sinh_phut,
      ket_thuc_co_dem
    )
    VALUES (
      NEW.san_id,
      'luot_dat',
      NEW.id,
      NEW.bat_dau,
      NEW.ket_thuc,
      COALESCE(NEW.dem_ve_sinh_phut_chup, 0),
      v_ket_thuc_co_dem
    )
    ON CONFLICT (loai_nguon, nguon_id) DO UPDATE SET
      san_id = EXCLUDED.san_id,
      bat_dau = EXCLUDED.bat_dau,
      ket_thuc = EXCLUDED.ket_thuc,
      dem_ve_sinh_phut = EXCLUDED.dem_ve_sinh_phut,
      ket_thuc_co_dem = EXCLUDED.ket_thuc_co_dem;

    INSERT INTO public.lich_giu_cho (
      id,
      san_id,
      bat_dau,
      ket_thuc,
      trang_thai,
      het_han_giu_cho,
      loai_nguon,
      dem_ve_sinh_phut
    )
    VALUES (
      NEW.id,
      NEW.san_id,
      NEW.bat_dau,
      NEW.ket_thuc,
      NEW.trang_thai,
      NEW.het_han_giu_cho,
      'luot_dat',
      COALESCE(NEW.dem_ve_sinh_phut_chup, 0)
    )
    ON CONFLICT (id) DO UPDATE SET
      san_id = EXCLUDED.san_id,
      bat_dau = EXCLUDED.bat_dau,
      ket_thuc = EXCLUDED.ket_thuc,
      trang_thai = EXCLUDED.trang_thai,
      het_han_giu_cho = EXCLUDED.het_han_giu_cho,
      loai_nguon = 'luot_dat',
      dem_ve_sinh_phut = EXCLUDED.dem_ve_sinh_phut;
  ELSE
    DELETE FROM public.lich_giu_cho WHERE id = NEW.id;
    DELETE FROM public.chiem_cho_san WHERE loai_nguon = 'luot_dat' AND nguon_id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

-- Trigger đồng bộ từ lich_bao_tri -> chiem_cho_san + lich_giu_cho
CREATE OR REPLACE FUNCTION private.dong_bo_lich_bao_tri()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.lich_giu_cho WHERE id = OLD.id;
    DELETE FROM public.chiem_cho_san WHERE loai_nguon = 'bao_tri' AND nguon_id = OLD.id;
    RETURN OLD;
  END IF;

  IF NEW.trang_thai IN ('len_lich', 'dang_thuc_hien') THEN
    INSERT INTO public.chiem_cho_san (
      san_id,
      loai_nguon,
      nguon_id,
      bat_dau,
      ket_thuc,
      dem_ve_sinh_phut,
      ket_thuc_co_dem
    )
    VALUES (
      NEW.san_id,
      'bao_tri',
      NEW.id,
      NEW.bat_dau,
      NEW.ket_thuc,
      0,
      NEW.ket_thuc
    )
    ON CONFLICT (loai_nguon, nguon_id) DO UPDATE SET
      san_id = EXCLUDED.san_id,
      bat_dau = EXCLUDED.bat_dau,
      ket_thuc = EXCLUDED.ket_thuc,
      dem_ve_sinh_phut = 0,
      ket_thuc_co_dem = EXCLUDED.ket_thuc_co_dem;

    INSERT INTO public.lich_giu_cho (
      id,
      san_id,
      bat_dau,
      ket_thuc,
      trang_thai,
      het_han_giu_cho,
      loai_nguon,
      dem_ve_sinh_phut
    )
    VALUES (
      NEW.id,
      NEW.san_id,
      NEW.bat_dau,
      NEW.ket_thuc,
      'da_xac_nhan',
      NULL,
      'bao_tri',
      0
    )
    ON CONFLICT (id) DO UPDATE SET
      san_id = EXCLUDED.san_id,
      bat_dau = EXCLUDED.bat_dau,
      ket_thuc = EXCLUDED.ket_thuc,
      trang_thai = 'da_xac_nhan',
      het_han_giu_cho = NULL,
      loai_nguon = 'bao_tri',
      dem_ve_sinh_phut = 0;
  ELSE
    DELETE FROM public.lich_giu_cho WHERE id = NEW.id;
    DELETE FROM public.chiem_cho_san WHERE loai_nguon = 'bao_tri' AND nguon_id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_lich_bao_tri_dong_bo
  AFTER INSERT OR UPDATE OR DELETE ON public.lich_bao_tri
  FOR EACH ROW EXECUTE FUNCTION private.dong_bo_lich_bao_tri();

-- 7. Cập nhật RPC dat_san: chụp dem_ve_sinh_phut_chup từ sân và gợi ý slot xét chiem_cho_san
CREATE OR REPLACE FUNCTION public.dat_san(
  p_san_id uuid,
  p_bat_dau timestamptz,
  p_ket_thuc timestamptz,
  p_khach_hang_id uuid DEFAULT NULL,
  p_khach_vang_lai jsonb DEFAULT NULL,
  p_kenh_dat public.kenh_dat DEFAULT 'online',
  p_xac_nhan_dieu_khoan boolean DEFAULT false,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_kenh public.kenh_dat := COALESCE(p_kenh_dat, 'online');
  v_khach_hang_id uuid;
  v_nhan_vien_tao_id uuid := NULL;
  v_la_khach_vang_lai boolean := false;
  v_vl_ho_ten text;
  v_vl_sdt text;
  v_kh_trang_thai public.trang_thai_khach_hang;
  v_diem_phat integer := 0;
  v_bat_buoc_coc_do_diem_phat boolean := false;
  v_nv_id uuid;

  v_buoc_phut integer := 30;
  v_thoi_gian_giu_cho_phut integer := 10;
  v_ty_le_coc integer := 30;
  v_dat_truoc_toi_da_ngay integer := 30;
  v_gio_huy_mien_phi integer := 24;
  v_nguong_diem_phat integer := 3;
  v_phien_ban_dieu_khoan text := 'v1.0-2026-12-01';

  v_ngay_choi date;
  v_ngay_ket_thuc date;
  v_hom_nay date;
  v_bat_dau_local timestamp;
  v_tu_phut integer;
  v_thoi_luong_phut integer;
  v_den_phut integer;
  v_thu integer;

  v_san public.san%ROWTYPE;
  v_gio_mo public.gio_mo_cua%ROWTYPE;
  v_loai_ngay public.loai_ngay;
  v_phut integer;
  v_dong_gia record;
  v_tien_san integer := 0;
  v_tien_coc integer := 0;
  v_het_han_giu_cho timestamptz;
  v_cac_doan_gia jsonb := '[]'::jsonb;
  v_ban_chup_bang_gia jsonb;
  v_ban_chup_chinh_sach jsonb;

  v_ma_khach text;
  v_ma_dat text;
  v_luot_dat_id uuid;
  v_goi_y_san jsonb;
  v_goi_y_gio jsonb;
  v_goi_y jsonb;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'CHUA_DANG_NHAP',
      'thong_bao', 'Vui lòng đăng nhập trước khi đặt sân.'
    );
  END IF;

  IF v_kenh = 'online' THEN
    SELECT kh.id, kh.trang_thai, kh.diem_phat_no_show
    INTO v_khach_hang_id, v_kh_trang_thai, v_diem_phat
    FROM public.khach_hang kh
    WHERE kh.user_id = v_uid
    LIMIT 1;

    IF v_khach_hang_id IS NULL THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'KHONG_TIM_THAY_KHACH_HANG',
        'thong_bao', 'Tài khoản hiện tại chưa có hồ sơ khách hàng.'
      );
    END IF;

    IF v_kh_trang_thai <> 'hoat_dong' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'KHACH_HANG_BI_KHOA',
        'thong_bao', 'Tài khoản khách hàng đang bị khóa.'
      );
    END IF;
  ELSE
    SELECT nv.id
    INTO v_nv_id
    FROM public.nhan_vien nv
    WHERE nv.user_id = v_uid
      AND nv.trang_thai = 'hoat_dong'
      AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
    LIMIT 1;

    IF v_nv_id IS NULL THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'KHONG_CO_QUYEN',
        'thong_bao', 'Chỉ lễ tân hoặc chủ trung tâm đang hoạt động mới được đặt hộ tại quầy.'
      );
    END IF;

    v_nhan_vien_tao_id := v_nv_id;

    IF p_khach_hang_id IS NOT NULL THEN
      SELECT kh.id, kh.trang_thai, kh.diem_phat_no_show
      INTO v_khach_hang_id, v_kh_trang_thai, v_diem_phat
      FROM public.khach_hang kh
      WHERE kh.id = p_khach_hang_id
      LIMIT 1;

      IF v_khach_hang_id IS NULL THEN
        RETURN jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_TIM_THAY_KHACH_HANG',
          'thong_bao', 'Không tìm thấy hồ sơ khách hàng đã chọn.'
        );
      END IF;

      IF v_kh_trang_thai <> 'hoat_dong' THEN
        RETURN jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHACH_HANG_BI_KHOA',
          'thong_bao', 'Khách hàng đã chọn đang bị khóa.'
        );
      END IF;
    ELSIF p_khach_vang_lai IS NOT NULL THEN
      v_vl_ho_ten := NULLIF(trim(COALESCE(p_khach_vang_lai ->> 'ho_ten', '')), '');
      v_vl_sdt := NULLIF(trim(COALESCE(p_khach_vang_lai ->> 'so_dien_thoai', '')), '');

      IF v_vl_ho_ten IS NULL THEN
        RETURN jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', 'Vui lòng nhập họ tên khách vãng lai.'
        );
      END IF;

      v_la_khach_vang_lai := true;
    ELSE
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'KHONG_HOP_LE',
        'thong_bao', 'Vui lòng chọn khách hàng hoặc nhập thông tin khách vãng lai.'
      );
    END IF;
  END IF;

  IF COALESCE(p_xac_nhan_dieu_khoan, false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'CHUA_XAC_NHAN_DIEU_KHOAN',
      'thong_bao', 'Vui lòng xác nhận đồng ý điều khoản và chính sách hủy trước khi đặt sân.'
    );
  END IF;

  IF p_san_id IS NULL OR p_bat_dau IS NULL OR p_ket_thuc IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Thiếu thông tin sân hoặc khung giờ đặt.'
    );
  END IF;

  IF p_bat_dau >= p_ket_thuc THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.'
    );
  END IF;

  IF p_bat_dau <> date_trunc('minute', p_bat_dau)
     OR p_ket_thuc <> date_trunc('minute', p_ket_thuc) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Giờ đặt sân không được chứa giây hoặc mili-giây.'
    );
  END IF;

  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'buoc_thoi_gian_phut'), 30) INTO v_buoc_phut;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'thoi_gian_giu_cho_phut'), 10) INTO v_thoi_gian_giu_cho_phut;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'ty_le_coc_toi_thieu'), 30) INTO v_ty_le_coc;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'dat_truoc_toi_da_ngay'), 30) INTO v_dat_truoc_toi_da_ngay;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'gio_huy_mien_phi'), 24) INTO v_gio_huy_mien_phi;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'diem_phat_khoa_khong_coc'), 3) INTO v_nguong_diem_phat;
  SELECT COALESCE((SELECT gia_tri FROM public.tham_so_he_thong WHERE khoa = 'phien_ban_dieu_khoan'), 'v1.0-2026-12-01') INTO v_phien_ban_dieu_khoan;

  v_ngay_choi := (p_bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_ngay_ket_thuc := ((p_ket_thuc - interval '1 millisecond') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

  IF v_ngay_choi <> v_ngay_ket_thuc THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Lượt đặt phải nằm trong cùng một ngày theo giờ Việt Nam.'
    );
  END IF;

  v_bat_dau_local := p_bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_tu_phut := (extract(hour FROM v_bat_dau_local)::integer * 60)
    + extract(minute FROM v_bat_dau_local)::integer;
  v_thoi_luong_phut := (extract(epoch FROM (p_ket_thuc - p_bat_dau))::bigint / 60)::integer;
  v_den_phut := v_tu_phut + v_thoi_luong_phut;

  IF v_thoi_luong_phut <= 0
     OR (v_tu_phut % v_buoc_phut) <> 0
     OR (v_den_phut % v_buoc_phut) <> 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', format('Giờ đặt và thời lượng phải là bội số của %s phút.', v_buoc_phut)
    );
  END IF;

  IF p_bat_dau < now() - interval '1 minute' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Không thể đặt sân cho thời điểm trong quá khứ.'
    );
  END IF;

  v_hom_nay := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  IF v_ngay_choi > v_hom_nay + v_dat_truoc_toi_da_ngay THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', format('Chỉ được đặt trước tối đa %s ngày.', v_dat_truoc_toi_da_ngay)
    );
  END IF;

  SELECT *
  INTO v_san
  FROM public.san s
  WHERE s.id = p_san_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_TIM_THAY_SAN',
      'thong_bao', 'Không tìm thấy sân đã chọn.'
    );
  END IF;

  IF v_san.trang_thai = 'bao_tri'
     OR EXISTS (
       SELECT 1
       FROM public.su_co sc
       WHERE sc.san_id = p_san_id
         AND sc.chan_dat_san = true
         AND sc.trang_thai <> 'da_khac_phuc'
     ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'SAN_BAO_TRI',
      'thong_bao', 'Sân đang bảo trì hoặc có sự cố chưa khắc phục, không nhận đặt mới.'
    );
  END IF;

  v_thu := extract(dow FROM v_bat_dau_local)::integer;

  SELECT *
  INTO v_gio_mo
  FROM public.gio_mo_cua g
  WHERE g.thu_trong_tuan = v_thu
    AND g.hieu_luc_tu <= v_ngay_choi
    AND (g.het_han_tu IS NULL OR v_ngay_choi < g.het_han_tu)
    AND g.dang_mo_cua = true
  LIMIT 1;

  IF NOT FOUND
     OR v_tu_phut < v_gio_mo.gio_mo_phut
     OR v_den_phut > v_gio_mo.gio_dong_phut THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'NGOAI_GIO_MO_CUA',
      'thong_bao', 'Khung giờ đặt nằm ngoài giờ mở cửa của trung tâm.'
    );
  END IF;

  PERFORM set_config('app.actor_override', 'he_thong', true);
  UPDATE public.luot_dat
  SET trang_thai = 'het_han',
      updated_at = now()
  WHERE san_id = p_san_id
    AND trang_thai = 'cho_coc'
    AND het_han_giu_cho <= now();
  PERFORM set_config('app.actor_override', '', true);

  IF EXISTS (SELECT 1 FROM public.ngay_le nl WHERE nl.ngay = v_ngay_choi) THEN
    v_loai_ngay := 'le';
  ELSIF v_thu IN (0, 6) THEN
    v_loai_ngay := 'cuoi_tuan';
  ELSE
    v_loai_ngay := 'thuong';
  END IF;

  v_phut := v_tu_phut;
  WHILE v_phut < v_den_phut LOOP
    SELECT bg.id, bg.ma_bang_gia, bg.tu_phut, bg.den_phut, bg.don_gia_gio
    INTO v_dong_gia
    FROM public.bang_gia bg
    WHERE bg.loai_mon = v_san.loai_mon
      AND bg.loai_ngay = v_loai_ngay
      AND bg.hieu_luc_tu <= v_ngay_choi
      AND (bg.het_han_tu IS NULL OR v_ngay_choi < bg.het_han_tu)
      AND bg.tu_phut <= v_phut
      AND v_phut < bg.den_phut
    LIMIT 1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'CHUA_CO_BANG_GIA',
        'thong_bao', 'Chưa có bảng giá cho khung giờ đã chọn.'
      );
    END IF;

    v_tien_san := v_tien_san + round((v_dong_gia.don_gia_gio::numeric * v_buoc_phut) / 60.0)::integer;
    v_cac_doan_gia := v_cac_doan_gia || jsonb_build_array(
      jsonb_build_object(
        'tu_phut', v_phut,
        'den_phut', v_phut + v_buoc_phut,
        'ma_bang_gia', v_dong_gia.ma_bang_gia,
        'don_gia_gio', v_dong_gia.don_gia_gio
      )
    );

    v_phut := v_phut + v_buoc_phut;
  END LOOP;

  v_bat_buoc_coc_do_diem_phat := COALESCE(v_diem_phat, 0) > v_nguong_diem_phat;
  v_tien_coc := round((v_tien_san::numeric * v_ty_le_coc) / 100.0)::integer;
  IF v_bat_buoc_coc_do_diem_phat AND v_tien_san > 0 THEN
    v_tien_coc := GREATEST(v_tien_coc, 1);
  END IF;

  v_het_han_giu_cho := now() + make_interval(mins => v_thoi_gian_giu_cho_phut);

  v_ban_chup_bang_gia := jsonb_build_object(
    'loai_mon', v_san.loai_mon,
    'loai_ngay', v_loai_ngay,
    'ngay_choi', v_ngay_choi,
    'cac_doan', v_cac_doan_gia
  );

  v_ban_chup_chinh_sach := jsonb_build_object(
    'ty_le_coc_toi_thieu', v_ty_le_coc,
    'thoi_gian_giu_cho_phut', v_thoi_gian_giu_cho_phut,
    'gio_huy_mien_phi', v_gio_huy_mien_phi,
    'phien_ban_dieu_khoan', v_phien_ban_dieu_khoan,
    'bat_buoc_coc_do_diem_phat', v_bat_buoc_coc_do_diem_phat,
    'dem_ve_sinh_phut', v_san.dem_ve_sinh_phut
  );

  v_ma_dat := 'LD-' || to_char(v_bat_dau_local, 'YYYYMMDD') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  BEGIN
    IF v_la_khach_vang_lai THEN
      v_ma_khach := 'KH-VL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      INSERT INTO public.khach_hang (
        user_id,
        ma_khach,
        ho_ten,
        so_dien_thoai
      )
      VALUES (
        NULL,
        v_ma_khach,
        v_vl_ho_ten,
        v_vl_sdt
      )
      RETURNING id INTO v_khach_hang_id;
    END IF;

    INSERT INTO public.luot_dat (
      ma_dat,
      khach_hang_id,
      san_id,
      nhan_vien_tao_id,
      kenh_dat,
      bat_dau,
      ket_thuc,
      dem_ve_sinh_phut_chup,
      tien_san,
      tien_coc_yeu_cau,
      tong_du_kien,
      het_han_giu_cho,
      trang_thai,
      trang_thai_thanh_toan,
      ban_chup_bang_gia,
      ban_chup_chinh_sach,
      phien_ban_dieu_khoan,
      thoi_diem_xac_nhan_dieu_khoan,
      ghi_chu
    )
    VALUES (
      v_ma_dat,
      v_khach_hang_id,
      p_san_id,
      v_nhan_vien_tao_id,
      v_kenh,
      p_bat_dau,
      p_ket_thuc,
      COALESCE(v_san.dem_ve_sinh_phut, 0),
      v_tien_san,
      v_tien_coc,
      v_tien_san,
      v_het_han_giu_cho,
      'cho_coc',
      'chua_thu',
      v_ban_chup_bang_gia,
      v_ban_chup_chinh_sach,
      v_phien_ban_dieu_khoan,
      now(),
      NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
    )
    RETURNING id INTO v_luot_dat_id;

    RETURN jsonb_build_object(
      'ok', true,
      'luot_dat_id', v_luot_dat_id,
      'ma_dat', v_ma_dat,
      'trang_thai', 'cho_coc',
      'trang_thai_thanh_toan', 'chua_thu',
      'tien_san', v_tien_san,
      'tien_coc_yeu_cau', v_tien_coc,
      'tong_du_kien', v_tien_san,
      'het_han_giu_cho', v_het_han_giu_cho,
      'phien_ban_dieu_khoan', v_phien_ban_dieu_khoan,
      'bat_buoc_coc_do_diem_phat', v_bat_buoc_coc_do_diem_phat,
      'dem_ve_sinh_phut', COALESCE(v_san.dem_ve_sinh_phut, 0)
    );
  EXCEPTION
    WHEN exclusion_violation THEN
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'loai', 'san_khac',
            'san_id', s_alt.id,
            'ma_san', s_alt.ma_san,
            'ten_san', s_alt.ten_san,
            'bat_dau', p_bat_dau,
            'ket_thuc', p_ket_thuc
          )
          ORDER BY s_alt.ma_san
        ),
        '[]'::jsonb
      )
      INTO v_goi_y_san
      FROM (
        SELECT s2.id, s2.ma_san, s2.ten_san
        FROM public.san s2
        WHERE s2.loai_mon = v_san.loai_mon
          AND s2.trang_thai <> 'bao_tri'
          AND s2.id <> p_san_id
          AND NOT EXISTS (
            SELECT 1 FROM public.su_co sc
            WHERE sc.san_id = s2.id AND sc.chan_dat_san = true AND sc.trang_thai <> 'da_khac_phuc'
          )
          AND NOT EXISTS (
            SELECT 1
            FROM public.chiem_cho_san ccs
            WHERE ccs.san_id = s2.id
              AND ccs.khung_chiem && tstzrange(
                p_bat_dau,
                p_ket_thuc + make_interval(mins => COALESCE(s2.dem_ve_sinh_phut, 0)),
                '[)'
              )
          )
        ORDER BY s2.ma_san
        LIMIT 3
      ) s_alt;

      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'loai', 'gio_khac',
            'san_id', v_san.id,
            'ma_san', v_san.ma_san,
            'ten_san', v_san.ten_san,
            'bat_dau', g_alt.slot_bat_dau,
            'ket_thuc', g_alt.slot_ket_thuc
          )
          ORDER BY abs(g_alt.slot_tu_phut - v_tu_phut), g_alt.slot_tu_phut
        ),
        '[]'::jsonb
      )
      INTO v_goi_y_gio
      FROM (
        SELECT
          m AS slot_tu_phut,
          (v_ngay_choi::timestamp + make_interval(mins => m)) AT TIME ZONE 'Asia/Ho_Chi_Minh' AS slot_bat_dau,
          (v_ngay_choi::timestamp + make_interval(mins => m + v_thoi_luong_phut)) AT TIME ZONE 'Asia/Ho_Chi_Minh' AS slot_ket_thuc
        FROM generate_series(
          v_gio_mo.gio_mo_phut,
          v_gio_mo.gio_dong_phut - v_thoi_luong_phut,
          v_buoc_phut
        ) AS m
        WHERE m <> v_tu_phut
          AND ((v_ngay_choi::timestamp + make_interval(mins => m)) AT TIME ZONE 'Asia/Ho_Chi_Minh') >= now() - interval '1 minute'
          AND NOT EXISTS (
            SELECT 1
            FROM public.chiem_cho_san ccs
            WHERE ccs.san_id = p_san_id
              AND ccs.khung_chiem && tstzrange(
                (v_ngay_choi::timestamp + make_interval(mins => m)) AT TIME ZONE 'Asia/Ho_Chi_Minh',
                ((v_ngay_choi::timestamp + make_interval(mins => m + v_thoi_luong_phut)) AT TIME ZONE 'Asia/Ho_Chi_Minh')
                  + make_interval(mins => COALESCE(v_san.dem_ve_sinh_phut, 0)),
                '[)'
              )
          )
        ORDER BY abs(m - v_tu_phut), m
        LIMIT 3
      ) g_alt;

      v_goi_y := COALESCE(v_goi_y_san, '[]'::jsonb) || COALESCE(v_goi_y_gio, '[]'::jsonb);

      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'XUNG_DOT',
        'thong_bao', 'Khung giờ này đã có người đặt hoặc đang giữ chỗ (hoặc đang bảo trì / chưa đủ đệm vệ sinh).',
        'goi_y', v_goi_y
      );
  END;
END;
$$;

-- 8. Cập nhật RPC doi_lich_dat_san để chụp dem_ve_sinh_phut_chup của sân mới
CREATE OR REPLACE FUNCTION public.doi_lich_dat_san(
  p_luot_dat_id uuid,
  p_san_moi_id uuid,
  p_bat_dau_moi timestamptz,
  p_ket_thuc_moi timestamptz,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_kh_id uuid;
  v_la_nv_quay boolean := false;
  v_ld public.luot_dat%ROWTYPE;
  v_san public.san%ROWTYPE;
  v_gio_mo public.gio_mo_cua%ROWTYPE;
  v_buoc_phut integer := 30;
  v_dat_truoc_toi_da_ngay integer := 30;
  v_ty_le_coc integer := 30;

  v_ngay_choi date;
  v_ngay_ket_thuc date;
  v_hom_nay date;
  v_bat_dau_local timestamp;
  v_tu_phut integer;
  v_thoi_luong_phut integer;
  v_den_phut integer;
  v_thu integer;
  v_loai_ngay public.loai_ngay;
  v_phut integer;
  v_dong_gia record;
  v_tien_san integer := 0;
  v_tien_coc integer := 0;
  v_cac_doan_gia jsonb := '[]'::jsonb;
  v_ban_chup_bang_gia jsonb;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[])
  INTO v_la_nv_quay;

  v_kh_id := private.khach_hang_id_hien_tai();

  SELECT *
  INTO v_ld
  FROM public.luot_dat ld
  WHERE ld.id = p_luot_dat_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF NOT v_la_nv_quay AND (v_kh_id IS NULL OR v_ld.khach_hang_id <> v_kh_id) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền dời lượt đặt này.');
  END IF;

  IF v_ld.trang_thai NOT IN ('cho_coc', 'da_xac_nhan') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể dời lịch ở trạng thái Chờ cọc hoặc Đã xác nhận.');
  END IF;

  IF p_san_moi_id IS NULL OR p_bat_dau_moi IS NULL OR p_ket_thuc_moi IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thiếu thông tin sân hoặc khung giờ mới.');
  END IF;

  IF p_bat_dau_moi >= p_ket_thuc_moi THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Giờ bắt đầu phải nhỏ hơn giờ kết thúc.');
  END IF;

  IF p_bat_dau_moi <> date_trunc('minute', p_bat_dau_moi)
     OR p_ket_thuc_moi <> date_trunc('minute', p_ket_thuc_moi) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Giờ đặt sân không được chứa giây hoặc mili-giây.');
  END IF;

  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'buoc_thoi_gian_phut'), 30) INTO v_buoc_phut;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'dat_truoc_toi_da_ngay'), 30) INTO v_dat_truoc_toi_da_ngay;
  v_ty_le_coc := COALESCE((v_ld.ban_chup_chinh_sach ->> 'ty_le_coc_toi_thieu')::integer, 30);

  v_ngay_choi := (p_bat_dau_moi AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_ngay_ket_thuc := ((p_ket_thuc_moi - interval '1 millisecond') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

  IF v_ngay_choi <> v_ngay_ket_thuc THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Lượt đặt phải nằm trong cùng một ngày theo giờ Việt Nam.');
  END IF;

  v_bat_dau_local := p_bat_dau_moi AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_tu_phut := (extract(hour FROM v_bat_dau_local)::integer * 60) + extract(minute FROM v_bat_dau_local)::integer;
  v_thoi_luong_phut := (extract(epoch FROM (p_ket_thuc_moi - p_bat_dau_moi))::bigint / 60)::integer;
  v_den_phut := v_tu_phut + v_thoi_luong_phut;

  IF v_thoi_luong_phut <= 0 OR (v_tu_phut % v_buoc_phut) <> 0 OR (v_den_phut % v_buoc_phut) <> 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', format('Giờ đặt và thời lượng phải là bội số của %s phút.', v_buoc_phut));
  END IF;

  IF p_bat_dau_moi < now() - interval '1 minute' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Không thể dời lịch về thời điểm trong quá khứ.');
  END IF;

  v_hom_nay := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  IF v_ngay_choi > v_hom_nay + v_dat_truoc_toi_da_ngay AND v_ld.lich_lap_lai_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', format('Chỉ được đặt trước tối đa %s ngày.', v_dat_truoc_toi_da_ngay));
  END IF;

  SELECT * INTO v_san FROM public.san s WHERE s.id = p_san_moi_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_SAN', 'thong_bao', 'Không tìm thấy sân mới.');
  END IF;

  IF v_san.trang_thai = 'bao_tri'
     OR EXISTS (
       SELECT 1 FROM public.su_co sc
       WHERE sc.san_id = p_san_moi_id AND sc.chan_dat_san = true AND sc.trang_thai <> 'da_khac_phuc'
     ) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'SAN_BAO_TRI', 'thong_bao', 'Sân mới đang bảo trì hoặc có sự cố chưa khắc phục.');
  END IF;

  v_thu := extract(dow FROM v_bat_dau_local)::integer;

  SELECT * INTO v_gio_mo
  FROM public.gio_mo_cua g
  WHERE g.thu_trong_tuan = v_thu
    AND g.hieu_luc_tu <= v_ngay_choi
    AND (g.het_han_tu IS NULL OR v_ngay_choi < g.het_han_tu)
    AND g.dang_mo_cua = true
  LIMIT 1;

  IF NOT FOUND OR v_tu_phut < v_gio_mo.gio_mo_phut OR v_den_phut > v_gio_mo.gio_dong_phut THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'NGOAI_GIO_MO_CUA', 'thong_bao', 'Khung giờ mới nằm ngoài giờ mở cửa.');
  END IF;

  PERFORM set_config('app.actor_override', 'he_thong', true);
  UPDATE public.luot_dat
  SET trang_thai = 'het_han', updated_at = now()
  WHERE san_id = p_san_moi_id AND trang_thai = 'cho_coc' AND het_han_giu_cho <= now();
  PERFORM set_config('app.actor_override', '', true);

  IF EXISTS (SELECT 1 FROM public.ngay_le nl WHERE nl.ngay = v_ngay_choi) THEN
    v_loai_ngay := 'le';
  ELSIF v_thu IN (0, 6) THEN
    v_loai_ngay := 'cuoi_tuan';
  ELSE
    v_loai_ngay := 'thuong';
  END IF;

  v_phut := v_tu_phut;
  WHILE v_phut < v_den_phut LOOP
    SELECT bg.id, bg.ma_bang_gia, bg.tu_phut, bg.den_phut, bg.don_gia_gio
    INTO v_dong_gia
    FROM public.bang_gia bg
    WHERE bg.loai_mon = v_san.loai_mon
      AND bg.loai_ngay = v_loai_ngay
      AND bg.hieu_luc_tu <= v_ngay_choi
      AND (bg.het_han_tu IS NULL OR v_ngay_choi < bg.het_han_tu)
      AND bg.tu_phut <= v_phut
      AND v_phut < bg.den_phut
    LIMIT 1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_CO_BANG_GIA', 'thong_bao', 'Chưa có bảng giá cho khung giờ mới.');
    END IF;

    v_tien_san := v_tien_san + round((v_dong_gia.don_gia_gio::numeric * v_buoc_phut) / 60.0)::integer;
    v_cac_doan_gia := v_cac_doan_gia || jsonb_build_array(
      jsonb_build_object(
        'tu_phut', v_phut,
        'den_phut', v_phut + v_buoc_phut,
        'ma_bang_gia', v_dong_gia.ma_bang_gia,
        'don_gia_gio', v_dong_gia.don_gia_gio
      )
    );
    v_phut := v_phut + v_buoc_phut;
  END LOOP;

  v_tien_coc := round((v_tien_san::numeric * v_ty_le_coc) / 100.0)::integer;
  IF COALESCE((v_ld.ban_chup_chinh_sach ->> 'bat_buoc_coc_do_diem_phat')::boolean, false) AND v_tien_san > 0 THEN
    v_tien_coc := GREATEST(v_tien_coc, 1);
  END IF;

  v_ban_chup_bang_gia := jsonb_build_object(
    'loai_mon', v_san.loai_mon,
    'loai_ngay', v_loai_ngay,
    'ngay_choi', v_ngay_choi,
    'cac_doan', v_cac_doan_gia
  );

  BEGIN
    UPDATE public.luot_dat
    SET san_id = p_san_moi_id,
        bat_dau = p_bat_dau_moi,
        ket_thuc = p_ket_thuc_moi,
        dem_ve_sinh_phut_chup = COALESCE(v_san.dem_ve_sinh_phut, 0),
        tien_san = v_tien_san,
        tien_coc_yeu_cau = v_tien_coc,
        ban_chup_bang_gia = v_ban_chup_bang_gia,
        ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
        updated_at = now()
    WHERE id = p_luot_dat_id;
  EXCEPTION
    WHEN exclusion_violation THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'XUNG_DOT',
        'thong_bao', 'Khung giờ mới đã có người đặt, đang bảo trì hoặc không đủ đệm vệ sinh. Lịch cũ được giữ nguyên.'
      );
  END;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'luot_dat_id', v_ld.id,
    'ma_dat', v_ld.ma_dat,
    'san_id', v_ld.san_id,
    'bat_dau', v_ld.bat_dau,
    'ket_thuc', v_ld.ket_thuc,
    'tien_san', v_ld.tien_san,
    'tien_coc_yeu_cau', v_ld.tien_coc_yeu_cau,
    'tong_du_kien', v_ld.tong_du_kien,
    'trang_thai', v_ld.trang_thai,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

-- 9. RPC cấu hình đệm vệ sinh theo sân (B4) — giữ nguyên bản chụp các lượt đã đặt
CREATE OR REPLACE FUNCTION public.cap_nhat_dem_ve_sinh_san(
  p_san_id uuid,
  p_dem_ve_sinh_phut integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_san public.san%ROWTYPE;
  v_so_cap_gan_hon integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được cấu hình đệm vệ sinh theo sân.');
  END IF;

  IF p_dem_ve_sinh_phut IS NULL OR p_dem_ve_sinh_phut < 0 OR p_dem_ve_sinh_phut > 120 OR (p_dem_ve_sinh_phut % 5) <> 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thời gian đệm vệ sinh phải từ 0 đến 120 phút (bội số của 5 phút).');
  END IF;

  SELECT * INTO v_san FROM public.san WHERE id = p_san_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_SAN', 'thong_bao', 'Không tìm thấy sân.');
  END IF;

  -- Đếm các cặp lượt đặt tương lai hiện đang có khoảng cách nhỏ hơn đệm mới (giữ nguyên bản chụp cũ)
  WITH future_slots AS (
    SELECT
      ld.bat_dau,
      ld.ket_thuc,
      LEAD(ld.bat_dau) OVER (ORDER BY ld.bat_dau) AS next_bat_dau
    FROM public.luot_dat ld
    WHERE ld.san_id = p_san_id
      AND ld.trang_thai IN ('cho_coc', 'da_xac_nhan', 'dang_su_dung')
      AND ld.ket_thuc > now()
  )
  SELECT COUNT(*)
  INTO v_so_cap_gan_hon
  FROM future_slots
  WHERE next_bat_dau IS NOT NULL
    AND next_bat_dau < ket_thuc + make_interval(mins => p_dem_ve_sinh_phut);

  UPDATE public.san
  SET dem_ve_sinh_phut = p_dem_ve_sinh_phut,
      updated_at = now()
  WHERE id = p_san_id;

  RETURN jsonb_build_object(
    'ok', true,
    'san_id', p_san_id,
    'dem_ve_sinh_phut', p_dem_ve_sinh_phut,
    'so_cap_luot_hien_huu_nho_hon_dem_moi', v_so_cap_gan_hon
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_dem_ve_sinh_san(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_dem_ve_sinh_san(uuid, integer) TO authenticated;

-- 10. RPC tạo chuỗi lịch lặp lại cho khách cố định (C7)
CREATE OR REPLACE FUNCTION public.tao_lich_lap_lai(
  p_san_id uuid,
  p_khach_hang_id uuid,
  p_ngay_bat_dau date,
  p_tu_phut integer,
  p_den_phut integer,
  p_so_tuan integer,
  p_bo_qua_trung boolean DEFAULT false,
  p_xac_nhan_dieu_khoan boolean DEFAULT true,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_nv_id uuid;
  v_kh public.khach_hang%ROWTYPE;
  v_san public.san%ROWTYPE;
  v_buoc_phut integer := 30;
  v_toi_da_tuan integer := 13;
  v_ty_le_coc integer := 30;
  v_gio_huy_mien_phi integer := 24;
  v_phien_ban_dieu_khoan text := 'v1.0-2026-12-01';
  v_thu integer;
  v_gio_mo public.gio_mo_cua%ROWTYPE;
  v_lich_lap_lai_id uuid;
  v_ma_chuoi text;
  v_tuan integer;
  v_ngay_choi date;
  v_bat_dau timestamptz;
  v_ket_thuc timestamptz;
  v_loai_ngay public.loai_ngay;
  v_phut integer;
  v_dong_gia record;
  v_tien_san integer;
  v_tien_coc integer;
  v_cac_doan_gia jsonb;
  v_ma_dat text;
  v_ld_id uuid;
  v_danh_sach_tao jsonb := '[]'::jsonb;
  v_danh_sach_trung jsonb := '[]'::jsonb;
  v_co_loi_gia boolean := false;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = v_uid
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được tạo lịch lặp lại cho khách cố định.');
  END IF;

  IF COALESCE(p_xac_nhan_dieu_khoan, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_XAC_NHAN_DIEU_KHOAN', 'thong_bao', 'Vui lòng xác nhận điều khoản trước khi tạo lịch lặp lại.');
  END IF;

  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'buoc_thoi_gian_phut'), 30) INTO v_buoc_phut;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'dat_lap_lai_toi_da_tuan'), 13) INTO v_toi_da_tuan;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'ty_le_coc_toi_thieu'), 30) INTO v_ty_le_coc;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'gio_huy_mien_phi'), 24) INTO v_gio_huy_mien_phi;
  SELECT COALESCE((SELECT gia_tri FROM public.tham_so_he_thong WHERE khoa = 'phien_ban_dieu_khoan'), 'v1.0-2026-12-01') INTO v_phien_ban_dieu_khoan;

  IF p_so_tuan IS NULL OR p_so_tuan < 2 OR p_so_tuan > v_toi_da_tuan THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', format('Số tuần lặp lại phải từ 2 đến %s tuần.', v_toi_da_tuan));
  END IF;

  IF p_ngay_bat_dau IS NULL OR p_tu_phut IS NULL OR p_den_phut IS NULL
     OR p_tu_phut < 0 OR p_den_phut > 1440 OR p_tu_phut >= p_den_phut
     OR (p_tu_phut % v_buoc_phut) <> 0 OR (p_den_phut % v_buoc_phut) <> 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', format('Khung giờ lặp lại phải hợp lệ và là bội số của %s phút.', v_buoc_phut));
  END IF;

  SELECT * INTO v_kh FROM public.khach_hang WHERE id = p_khach_hang_id;
  IF NOT FOUND OR v_kh.trang_thai <> 'hoat_dong' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_KHACH_HANG', 'thong_bao', 'Khách hàng không tồn tại hoặc đang bị khóa.');
  END IF;

  SELECT * INTO v_san FROM public.san WHERE id = p_san_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_SAN', 'thong_bao', 'Không tìm thấy sân.');
  END IF;

  IF v_san.trang_thai = 'bao_tri' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'SAN_BAO_TRI', 'thong_bao', 'Sân đang ở trạng thái bảo trì.');
  END IF;

  v_thu := extract(dow FROM p_ngay_bat_dau)::integer;

  SELECT * INTO v_gio_mo
  FROM public.gio_mo_cua g
  WHERE g.thu_trong_tuan = v_thu
    AND g.hieu_luc_tu <= p_ngay_bat_dau
    AND (g.het_han_tu IS NULL OR p_ngay_bat_dau < g.het_han_tu)
    AND g.dang_mo_cua = true
  LIMIT 1;

  IF NOT FOUND OR p_tu_phut < v_gio_mo.gio_mo_phut OR p_den_phut > v_gio_mo.gio_dong_phut THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'NGOAI_GIO_MO_CUA', 'thong_bao', 'Khung giờ nằm ngoài giờ mở cửa.');
  END IF;

  v_ma_chuoi := 'LL-' || to_char(p_ngay_bat_dau, 'YYYYMMDD') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  -- Đánh dấu khách cố định
  UPDATE public.khach_hang
  SET la_khach_co_dinh = true,
      updated_at = now()
  WHERE id = p_khach_hang_id AND la_khach_co_dinh = false;

  INSERT INTO public.lich_lap_lai (
    ma_chuoi, khach_hang_id, san_id, thu_trong_tuan, tu_phut, den_phut,
    ngay_bat_dau, so_tuan, nhan_vien_tao_id, ghi_chu
  )
  VALUES (
    v_ma_chuoi, p_khach_hang_id, p_san_id, v_thu, p_tu_phut, p_den_phut,
    p_ngay_bat_dau, p_so_tuan, v_nv_id, NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  RETURNING id INTO v_lich_lap_lai_id;

  FOR v_tuan IN 1..p_so_tuan LOOP
    v_ngay_choi := p_ngay_bat_dau + ((v_tuan - 1) * 7);
    v_bat_dau := (v_ngay_choi::timestamp + make_interval(mins => p_tu_phut)) AT TIME ZONE 'Asia/Ho_Chi_Minh';
    v_ket_thuc := (v_ngay_choi::timestamp + make_interval(mins => p_den_phut)) AT TIME ZONE 'Asia/Ho_Chi_Minh';

    IF v_bat_dau < now() - interval '1 minute' THEN
      v_danh_sach_trung := v_danh_sach_trung || jsonb_build_array(
        jsonb_build_object('tuan', v_tuan, 'ngay', v_ngay_choi, 'ly_do', 'Thời điểm nằm trong quá khứ.')
      );
      CONTINUE;
    END IF;

    IF EXISTS (SELECT 1 FROM public.ngay_le nl WHERE nl.ngay = v_ngay_choi) THEN
      v_loai_ngay := 'le';
    ELSIF v_thu IN (0, 6) THEN
      v_loai_ngay := 'cuoi_tuan';
    ELSE
      v_loai_ngay := 'thuong';
    END IF;

    v_tien_san := 0;
    v_cac_doan_gia := '[]'::jsonb;
    v_co_loi_gia := false;
    v_phut := p_tu_phut;

    WHILE v_phut < p_den_phut LOOP
      SELECT bg.ma_bang_gia, bg.don_gia_gio
      INTO v_dong_gia
      FROM public.bang_gia bg
      WHERE bg.loai_mon = v_san.loai_mon
        AND bg.loai_ngay = v_loai_ngay
        AND bg.hieu_luc_tu <= v_ngay_choi
        AND (bg.het_han_tu IS NULL OR v_ngay_choi < bg.het_han_tu)
        AND bg.tu_phut <= v_phut
        AND v_phut < bg.den_phut
      LIMIT 1;

      IF NOT FOUND THEN
        v_co_loi_gia := true;
        EXIT;
      END IF;

      v_tien_san := v_tien_san + round((v_dong_gia.don_gia_gio::numeric * v_buoc_phut) / 60.0)::integer;
      v_cac_doan_gia := v_cac_doan_gia || jsonb_build_array(
        jsonb_build_object(
          'tu_phut', v_phut,
          'den_phut', v_phut + v_buoc_phut,
          'ma_bang_gia', v_dong_gia.ma_bang_gia,
          'don_gia_gio', v_dong_gia.don_gia_gio
        )
      );
      v_phut := v_phut + v_buoc_phut;
    END LOOP;

    IF v_co_loi_gia THEN
      v_danh_sach_trung := v_danh_sach_trung || jsonb_build_array(
        jsonb_build_object('tuan', v_tuan, 'ngay', v_ngay_choi, 'ly_do', 'Chưa có bảng giá cho ngày này.')
      );
      CONTINUE;
    END IF;

    v_tien_coc := round((v_tien_san::numeric * v_ty_le_coc) / 100.0)::integer;
    v_ma_dat := 'LD-' || to_char(v_ngay_choi, 'YYYYMMDD') || '-'
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

    BEGIN
      INSERT INTO public.luot_dat (
        ma_dat, khach_hang_id, san_id, nhan_vien_tao_id, kenh_dat,
        bat_dau, ket_thuc, dem_ve_sinh_phut_chup,
        tien_san, tien_coc_yeu_cau, tong_du_kien,
        het_han_giu_cho, trang_thai, trang_thai_thanh_toan,
        ban_chup_bang_gia, ban_chup_chinh_sach,
        phien_ban_dieu_khoan, thoi_diem_xac_nhan_dieu_khoan,
        lich_lap_lai_id, ghi_chu
      )
      VALUES (
        v_ma_dat, p_khach_hang_id, p_san_id, v_nv_id, 'tai_quay',
        v_bat_dau, v_ket_thuc, COALESCE(v_san.dem_ve_sinh_phut, 0),
        v_tien_san, v_tien_coc, v_tien_san,
        NULL, 'da_xac_nhan', 'chua_thu',
        jsonb_build_object('loai_mon', v_san.loai_mon, 'loai_ngay', v_loai_ngay, 'ngay_choi', v_ngay_choi, 'cac_doan', v_cac_doan_gia),
        jsonb_build_object('ty_le_coc_toi_thieu', v_ty_le_coc, 'gio_huy_mien_phi', v_gio_huy_mien_phi, 'phien_ban_dieu_khoan', v_phien_ban_dieu_khoan, 'dem_ve_sinh_phut', v_san.dem_ve_sinh_phut, 'lich_lap_lai', v_ma_chuoi),
        v_phien_ban_dieu_khoan, now(),
        v_lich_lap_lai_id, COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Lịch lặp lại ' || v_ma_chuoi || ' - Tuần ' || v_tuan)
      )
      RETURNING id INTO v_ld_id;

      v_danh_sach_tao := v_danh_sach_tao || jsonb_build_array(
        jsonb_build_object('tuan', v_tuan, 'ngay', v_ngay_choi, 'luot_dat_id', v_ld_id, 'ma_dat', v_ma_dat, 'tien_san', v_tien_san)
      );
    EXCEPTION
      WHEN exclusion_violation THEN
        v_danh_sach_trung := v_danh_sach_trung || jsonb_build_array(
          jsonb_build_object('tuan', v_tuan, 'ngay', v_ngay_choi, 'ly_do', 'Trùng lịch đặt, bảo trì hoặc đệm vệ sinh.')
        );
    END;
  END LOOP;

  IF jsonb_array_length(v_danh_sach_trung) > 0 AND COALESCE(p_bo_qua_trung, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'XUNG_DOT_LICH_LAP_LAI:%', v_danh_sach_trung::text;
  END IF;

  IF jsonb_array_length(v_danh_sach_tao) = 0 THEN
    DELETE FROM public.lich_lap_lai WHERE id = v_lich_lap_lai_id;
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_TAO_DUOC_TUAN_NAO',
      'thong_bao', 'Tất cả các tuần trong chuỗi đều bị trùng lịch.',
      'tuan_trung', v_danh_sach_trung
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'lich_lap_lai_id', v_lich_lap_lai_id,
    'ma_chuoi', v_ma_chuoi,
    'so_tuan_da_tao', jsonb_array_length(v_danh_sach_tao),
    'so_tuan_trung', jsonb_array_length(v_danh_sach_trung),
    'cac_tuan_da_tao', v_danh_sach_tao,
    'tuan_trung', v_danh_sach_trung
  );
EXCEPTION
  WHEN OTHERS THEN
    IF SQLERRM LIKE 'XUNG_DOT_LICH_LAP_LAI:%' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'XUNG_DOT_TUAN',
        'thong_bao', 'Có tuần bị trùng lịch trong chuỗi lặp lại.',
        'tuan_trung', substr(SQLERRM, length('XUNG_DOT_LICH_LAP_LAI:') + 1)::jsonb
      );
    END IF;
    RAISE;
END;
$$;

REVOKE ALL ON FUNCTION public.tao_lich_lap_lai(uuid, uuid, date, integer, integer, integer, boolean, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_lich_lap_lai(uuid, uuid, date, integer, integer, integer, boolean, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.huy_chuoi_lich_lap_lai(
  p_lich_lap_lai_id uuid,
  p_ly_do text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_so_luot_huy integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được hủy chuỗi lịch lặp lại.');
  END IF;

  UPDATE public.lich_lap_lai
  SET trang_thai = 'da_huy',
      updated_at = now()
  WHERE id = p_lich_lap_lai_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy chuỗi lịch lặp lại.');
  END IF;

  UPDATE public.luot_dat
  SET trang_thai = 'da_huy',
      ly_do_huy = COALESCE(NULLIF(trim(COALESCE(p_ly_do, '')), ''), 'Hủy chuỗi lịch lặp lại'),
      updated_at = now()
  WHERE lich_lap_lai_id = p_lich_lap_lai_id
    AND trang_thai IN ('cho_coc', 'da_xac_nhan')
    AND bat_dau > now();

  GET DIAGNOSTICS v_so_luot_huy = ROW_COUNT;

  RETURN jsonb_build_object('ok', true, 'lich_lap_lai_id', p_lich_lap_lai_id, 'so_luot_da_huy', v_so_luot_huy);
END;
$$;

REVOKE ALL ON FUNCTION public.huy_chuoi_lich_lap_lai(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.huy_chuoi_lich_lap_lai(uuid, text) TO authenticated;

-- 11. RPC tạo & cập nhật lịch bảo trì định kỳ (G6)
CREATE OR REPLACE FUNCTION public.tao_lich_bao_tri(
  p_san_id uuid,
  p_bat_dau timestamptz,
  p_ket_thuc timestamptz,
  p_mo_ta text,
  p_nhan_vien_phu_trach_id uuid DEFAULT NULL,
  p_so_tuan_lap integer DEFAULT 1,
  p_chi_phi integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_so_tuan integer := GREATEST(1, LEAST(COALESCE(p_so_tuan_lap, 1), 12));
  v_tuan integer;
  v_bd timestamptz;
  v_kt timestamptz;
  v_lich_goc_id uuid := NULL;
  v_bt_id uuid;
  v_ma_bt text;
  v_anh_huong jsonb;
  v_danh_sach_tao jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được tạo lịch bảo trì.');
  END IF;

  IF p_san_id IS NULL OR p_bat_dau IS NULL OR p_ket_thuc IS NULL OR p_bat_dau >= p_ket_thuc THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Khoảng thời gian bảo trì không hợp lệ.');
  END IF;

  IF NULLIF(trim(COALESCE(p_mo_ta, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập mô tả nội dung bảo trì.');
  END IF;

  IF COALESCE(p_chi_phi, 0) < 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Chi phí dự kiến không được âm.');
  END IF;

  FOR v_tuan IN 1..v_so_tuan LOOP
    v_bd := p_bat_dau + make_interval(days => (v_tuan - 1) * 7);
    v_kt := p_ket_thuc + make_interval(days => (v_tuan - 1) * 7);

    v_ma_bt := 'BT-' || to_char(v_bd AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MI') || '-'
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));

    BEGIN
      INSERT INTO public.lich_bao_tri (
        ma_bao_tri, san_id, bat_dau, ket_thuc, mo_ta,
        nhan_vien_phu_trach_id, dinh_ky_tuan, lich_goc_id,
        chi_phi, trang_thai, nhan_vien_tao_id
      )
      VALUES (
        v_ma_bt, p_san_id, v_bd, v_kt, trim(p_mo_ta),
        COALESCE(p_nhan_vien_phu_trach_id, v_nv_id),
        CASE WHEN v_so_tuan > 1 THEN 1 ELSE 0 END,
        v_lich_goc_id,
        COALESCE(p_chi_phi, 0),
        'len_lich',
        v_nv_id
      )
      RETURNING id INTO v_bt_id;

      IF v_lich_goc_id IS NULL THEN
        v_lich_goc_id := v_bt_id;
      END IF;

      v_danh_sach_tao := v_danh_sach_tao || jsonb_build_array(
        jsonb_build_object('lich_bao_tri_id', v_bt_id, 'ma_bao_tri', v_ma_bt, 'bat_dau', v_bd, 'ket_thuc', v_kt)
      );
    EXCEPTION
      WHEN exclusion_violation THEN
        SELECT COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'loai_nguon', ccs.loai_nguon,
              'nguon_id', ccs.nguon_id,
              'bat_dau', ccs.bat_dau,
              'ket_thuc', ccs.ket_thuc,
              'ma_dat', ld.ma_dat
            )
          ),
          '[]'::jsonb
        )
        INTO v_anh_huong
        FROM public.chiem_cho_san ccs
        LEFT JOIN public.luot_dat ld ON ccs.loai_nguon = 'luot_dat' AND ld.id = ccs.nguon_id
        WHERE ccs.san_id = p_san_id
          AND ccs.khung_chiem && tstzrange(v_bd, v_kt, '[)');

        RAISE EXCEPTION 'XUNG_DOT_BAO_TRI:%', v_anh_huong::text;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'so_lich_da_tao', jsonb_array_length(v_danh_sach_tao),
    'cac_lich', v_danh_sach_tao
  );
EXCEPTION
  WHEN OTHERS THEN
    IF SQLERRM LIKE 'XUNG_DOT_BAO_TRI:%' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'XUNG_DOT',
        'thong_bao', 'Khung giờ bảo trì trùng với lượt đặt hoặc lịch chiếm sân hiện có. Vui lòng xử lý các lượt bị ảnh hưởng trước.',
        'luot_anh_huong', substr(SQLERRM, length('XUNG_DOT_BAO_TRI:') + 1)::jsonb
      );
    END IF;
    RAISE;
END;
$$;

REVOKE ALL ON FUNCTION public.tao_lich_bao_tri(uuid, timestamptz, timestamptz, text, uuid, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_lich_bao_tri(uuid, timestamptz, timestamptz, text, uuid, integer, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.cap_nhat_trang_thai_lich_bao_tri(
  p_lich_bao_tri_id uuid,
  p_trang_thai text,
  p_chi_phi integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_bt public.lich_bao_tri%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được cập nhật lịch bảo trì.');
  END IF;

  IF p_trang_thai NOT IN ('len_lich', 'dang_thuc_hien', 'hoan_thanh', 'da_huy') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Trạng thái bảo trì không hợp lệ.');
  END IF;

  SELECT * INTO v_bt FROM public.lich_bao_tri WHERE id = p_lich_bao_tri_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lịch bảo trì.');
  END IF;

  UPDATE public.lich_bao_tri
  SET trang_thai = p_trang_thai,
      chi_phi = COALESCE(p_chi_phi, chi_phi),
      updated_at = now()
  WHERE id = p_lich_bao_tri_id;

  RETURN jsonb_build_object('ok', true, 'lich_bao_tri_id', p_lich_bao_tri_id, 'trang_thai', p_trang_thai);
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_trang_thai_lich_bao_tri(uuid, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_trang_thai_lich_bao_tri(uuid, text, integer) TO authenticated;

-- 12. RLS tối thiểu cho các bảng mới
ALTER TABLE public.chiem_cho_san ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lich_lap_lai ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lich_bao_tri ENABLE ROW LEVEL SECURITY;

CREATE POLICY chiem_cho_san_select_public ON public.chiem_cho_san
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY lich_lap_lai_select_staff_or_owner ON public.lich_lap_lai
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[])
    OR khach_hang_id = private.khach_hang_id_hien_tai()
  );

CREATE POLICY lich_bao_tri_select_staff ON public.lich_bao_tri
  FOR SELECT TO authenticated
  USING (private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan', 'quan_ly_vat_tu', 'nhan_vien_ve_sinh']::public.vai_tro_nhan_vien[]));

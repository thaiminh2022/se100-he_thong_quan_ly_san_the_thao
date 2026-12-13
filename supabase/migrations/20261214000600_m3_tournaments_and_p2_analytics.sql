-- Milestone 3 P2 (#46, #47): Tổ chức giải đấu (H2) dùng chung chiem_cho_san & phân tích khách quen/mới, hiệu quả khuyến mãi (I7 P2).
SET search_path TO public, extensions;

-- 1. Bảng giải đấu (H2)
CREATE TABLE public.giai_dau (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_giai text UNIQUE NOT NULL,
  ten_giai text NOT NULL,
  loai_mon public.loai_mon_the_thao NOT NULL,
  ngay_bat_dau date NOT NULL,
  ngay_ket_thuc date NOT NULL,
  le_phi integer NOT NULL DEFAULT 0 CHECK (le_phi >= 0),
  so_luong_toi_da integer NOT NULL CHECK (so_luong_toi_da > 0),
  trang_thai text NOT NULL DEFAULT 'mo_dang_ky' CHECK (trang_thai IN ('mo_dang_ky', 'dang_dien_ra', 'ket_thuc', 'da_huy')),
  mo_ta text,
  nguoi_tao_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ngay_bat_dau <= ngay_ket_thuc)
);

CREATE TRIGGER trg_giai_dau_updated_at
  BEFORE UPDATE ON public.giai_dau
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_giai_dau
  AFTER INSERT OR UPDATE OR DELETE ON public.giai_dau
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 2. Đăng ký tham gia giải đấu
CREATE TABLE public.dang_ky_giai_dau (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  giai_dau_id uuid NOT NULL REFERENCES public.giai_dau(id) ON DELETE RESTRICT,
  khach_hang_id uuid NOT NULL REFERENCES public.khach_hang(id) ON DELETE RESTRICT,
  ten_doi_hoac_vdv text NOT NULL,
  so_dien_thoai text,
  trang_thai_dang_ky text NOT NULL DEFAULT 'da_dang_ky' CHECK (trang_thai_dang_ky IN ('da_dang_ky', 'da_huy')),
  trang_thai_thanh_toan text NOT NULL DEFAULT 'chua_thu' CHECK (trang_thai_thanh_toan IN ('chua_thu', 'da_thu_du')),
  ma_giao_dich_thu text UNIQUE,
  so_tien_da_thu integer NOT NULL DEFAULT 0 CHECK (so_tien_da_thu >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (giai_dau_id, khach_hang_id)
);

CREATE TRIGGER trg_dang_ky_giai_dau_updated_at
  BEFORE UPDATE ON public.dang_ky_giai_dau
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 3. Lịch thi đấu giải đấu -> đồng bộ sang chiem_cho_san + lich_giu_cho
CREATE TABLE public.giai_dau_lich (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  giai_dau_id uuid NOT NULL REFERENCES public.giai_dau(id) ON DELETE CASCADE,
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE RESTRICT,
  bat_dau timestamptz NOT NULL,
  ket_thuc timestamptz NOT NULL,
  ten_tran_dau text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (bat_dau < ket_thuc)
);

CREATE OR REPLACE FUNCTION private.dong_bo_giai_dau_lich()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.lich_giu_cho WHERE id = OLD.id;
    DELETE FROM public.chiem_cho_san WHERE loai_nguon = 'giai_dau' AND nguon_id = OLD.id;
    RETURN OLD;
  END IF;

  INSERT INTO public.chiem_cho_san (
    san_id, loai_nguon, nguon_id, bat_dau, ket_thuc, dem_ve_sinh_phut, ket_thuc_co_dem
  )
  VALUES (
    NEW.san_id, 'giai_dau', NEW.id, NEW.bat_dau, NEW.ket_thuc, 0, NEW.ket_thuc
  )
  ON CONFLICT (loai_nguon, nguon_id) DO UPDATE SET
    san_id = EXCLUDED.san_id,
    bat_dau = EXCLUDED.bat_dau,
    ket_thuc = EXCLUDED.ket_thuc,
    dem_ve_sinh_phut = 0,
    ket_thuc_co_dem = EXCLUDED.ket_thuc_co_dem;

  INSERT INTO public.lich_giu_cho (
    id, san_id, bat_dau, ket_thuc, trang_thai, het_han_giu_cho, loai_nguon, dem_ve_sinh_phut
  )
  VALUES (
    NEW.id, NEW.san_id, NEW.bat_dau, NEW.ket_thuc, 'da_xac_nhan', NULL, 'giai_dau', 0
  )
  ON CONFLICT (id) DO UPDATE SET
    san_id = EXCLUDED.san_id,
    bat_dau = EXCLUDED.bat_dau,
    ket_thuc = EXCLUDED.ket_thuc,
    trang_thai = 'da_xac_nhan',
    het_han_giu_cho = NULL,
    loai_nguon = 'giai_dau',
    dem_ve_sinh_phut = 0;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_giai_dau_lich_dong_bo
  AFTER INSERT OR UPDATE OR DELETE ON public.giai_dau_lich
  FOR EACH ROW EXECUTE FUNCTION private.dong_bo_giai_dau_lich();

-- 4. RPCs giải đấu (H2)
CREATE OR REPLACE FUNCTION public.tao_giai_dau(
  p_ten_giai text,
  p_loai_mon public.loai_mon_the_thao,
  p_ngay_bat_dau date,
  p_ngay_ket_thuc date,
  p_le_phi integer,
  p_so_luong_toi_da integer,
  p_mo_ta text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_ma_giai text;
  v_gd_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro = 'chu_trung_tam'
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được tạo giải đấu.');
  END IF;

  IF NULLIF(trim(COALESCE(p_ten_giai, '')), '') IS NULL
     OR p_ngay_bat_dau IS NULL OR p_ngay_ket_thuc IS NULL OR p_ngay_bat_dau > p_ngay_ket_thuc
     OR COALESCE(p_le_phi, 0) < 0 OR COALESCE(p_so_luong_toi_da, 0) <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thông tin giải đấu không hợp lệ.');
  END IF;

  v_ma_giai := 'GD-' || to_char(p_ngay_bat_dau, 'YYYYMMDD') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));

  INSERT INTO public.giai_dau (
    ma_giai, ten_giai, loai_mon, ngay_bat_dau, ngay_ket_thuc, le_phi, so_luong_toi_da, mo_ta, nguoi_tao_id
  )
  VALUES (
    v_ma_giai, trim(p_ten_giai), p_loai_mon, p_ngay_bat_dau, p_ngay_ket_thuc,
    p_le_phi, p_so_luong_toi_da, NULLIF(trim(COALESCE(p_mo_ta, '')), ''), v_nv_id
  )
  RETURNING id INTO v_gd_id;

  RETURN jsonb_build_object('ok', true, 'giai_dau_id', v_gd_id, 'ma_giai', v_ma_giai);
END;
$$;

REVOKE ALL ON FUNCTION public.tao_giai_dau(text, public.loai_mon_the_thao, date, date, integer, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_giai_dau(text, public.loai_mon_the_thao, date, date, integer, integer, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.dang_ky_tham_gia_giai_dau(
  p_giai_dau_id uuid,
  p_ten_doi_hoac_vdv text,
  p_so_dien_thoai text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_kh_id uuid;
  v_giai public.giai_dau%ROWTYPE;
  v_da_dang_ky integer := 0;
  v_dk_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập để đăng ký giải đấu.');
  END IF;

  v_kh_id := private.khach_hang_id_hien_tai();
  IF v_kh_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ khách hàng có tài khoản mới được đăng ký giải đấu.');
  END IF;

  IF NULLIF(trim(COALESCE(p_ten_doi_hoac_vdv, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập tên đội hoặc vận động viên.');
  END IF;

  SELECT * INTO v_giai FROM public.giai_dau WHERE id = p_giai_dau_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy giải đấu.');
  END IF;

  IF v_giai.trang_thai <> 'mo_dang_ky' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_DONG_DANG_KY', 'thong_bao', 'Giải đấu không còn mở đăng ký.');
  END IF;

  SELECT COUNT(*)
  INTO v_da_dang_ky
  FROM public.dang_ky_giai_dau dk
  WHERE dk.giai_dau_id = p_giai_dau_id AND dk.trang_thai_dang_ky = 'da_dang_ky';

  IF v_da_dang_ky >= v_giai.so_luong_toi_da THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_DU_SO_LUONG', 'thong_bao', 'Giải đấu đã đủ số lượng đội/VĐV tối đa.');
  END IF;

  INSERT INTO public.dang_ky_giai_dau (
    giai_dau_id, khach_hang_id, ten_doi_hoac_vdv, so_dien_thoai,
    trang_thai_thanh_toan
  )
  VALUES (
    p_giai_dau_id, v_kh_id, trim(p_ten_doi_hoac_vdv), NULLIF(trim(COALESCE(p_so_dien_thoai, '')), ''),
    CASE WHEN v_giai.le_phi = 0 THEN 'da_thu_du' ELSE 'chua_thu' END
  )
  RETURNING id INTO v_dk_id;

  RETURN jsonb_build_object(
    'ok', true,
    'dang_ky_id', v_dk_id,
    'le_phi', v_giai.le_phi,
    'trang_thai_thanh_toan', CASE WHEN v_giai.le_phi = 0 THEN 'da_thu_du' ELSE 'chua_thu' END
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_DANG_KY', 'thong_bao', 'Bạn đã đăng ký giải đấu này trước đó.');
END;
$$;

REVOKE ALL ON FUNCTION public.dang_ky_tham_gia_giai_dau(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dang_ky_tham_gia_giai_dau(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.thu_le_phi_giai_dau_gia_lap(
  p_dang_ky_id uuid,
  p_ma_giao_dich text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_kh_id uuid;
  v_la_nv boolean := false;
  v_dk public.dang_ky_giai_dau%ROWTYPE;
  v_giai public.giai_dau%ROWTYPE;
  v_ma_gd text := trim(COALESCE(p_ma_giao_dich, ''));
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  v_la_nv := private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]);
  v_kh_id := private.khach_hang_id_hien_tai();

  IF v_ma_gd = '' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thiếu mã giao dịch.');
  END IF;

  SELECT * INTO v_dk FROM public.dang_ky_giai_dau WHERE id = p_dang_ky_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy đăng ký giải đấu.');
  END IF;

  IF NOT v_la_nv AND (v_kh_id IS NULL OR v_dk.khach_hang_id <> v_kh_id) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Không có quyền thanh toán đăng ký này.');
  END IF;

  IF v_dk.trang_thai_thanh_toan = 'da_thu_du' THEN
    RETURN jsonb_build_object('ok', true, 'idempotent_duplicate', true, 'thong_bao', 'Lệ phí giải đấu đã được thu trước đó.');
  END IF;

  SELECT * INTO v_giai FROM public.giai_dau WHERE id = v_dk.giai_dau_id;

  UPDATE public.dang_ky_giai_dau
  SET trang_thai_thanh_toan = 'da_thu_du',
      ma_giao_dich_thu = v_ma_gd,
      so_tien_da_thu = v_giai.le_phi,
      updated_at = now()
  WHERE id = p_dang_ky_id;

  RETURN jsonb_build_object('ok', true, 'idempotent_duplicate', false, 'so_tien_da_thu', v_giai.le_phi, 'ma_giao_dich', v_ma_gd);
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', true, 'idempotent_duplicate', true, 'thong_bao', 'Mã giao dịch đã được ghi nhận trước đó.');
END;
$$;

REVOKE ALL ON FUNCTION public.thu_le_phi_giai_dau_gia_lap(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.thu_le_phi_giai_dau_gia_lap(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.gan_lich_san_giai_dau(
  p_giai_dau_id uuid,
  p_san_id uuid,
  p_bat_dau timestamptz,
  p_ket_thuc timestamptz,
  p_ten_tran_dau text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_lich_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được gán lịch sân giải đấu.');
  END IF;

  IF p_bat_dau IS NULL OR p_ket_thuc IS NULL OR p_bat_dau >= p_ket_thuc OR NULLIF(trim(COALESCE(p_ten_tran_dau, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thông tin lịch thi đấu không hợp lệ.');
  END IF;

  INSERT INTO public.giai_dau_lich (giai_dau_id, san_id, bat_dau, ket_thuc, ten_tran_dau)
  VALUES (p_giai_dau_id, p_san_id, p_bat_dau, p_ket_thuc, trim(p_ten_tran_dau))
  RETURNING id INTO v_lich_id;

  RETURN jsonb_build_object('ok', true, 'giai_dau_lich_id', v_lich_id);
EXCEPTION
  WHEN exclusion_violation THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'XUNG_DOT', 'thong_bao', 'Khung giờ thi đấu giải bị trùng với lượt đặt, bảo trì hoặc đệm vệ sinh.');
END;
$$;

REVOKE ALL ON FUNCTION public.gan_lich_san_giai_dau(uuid, uuid, timestamptz, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gan_lich_san_giai_dau(uuid, uuid, timestamptz, timestamptz, text) TO authenticated;

-- 5. Báo cáo phân tích khách quen/mới & hiệu quả khuyến mãi (I7 P2, #47)
CREATE OR REPLACE FUNCTION public.bao_cao_khach_hang_khuyen_mai(
  p_tu_ngay date,
  p_den_ngay date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tong_khach integer := 0;
  v_khach_moi integer := 0;
  v_khach_quen integer := 0;
  v_theo_chien_dich jsonb := '[]'::jsonb;
  v_tong_giam_voucher bigint := 0;
  v_tong_chi_tieu_hop_le bigint := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]) THEN
    RAISE EXCEPTION 'Không có quyền truy cập phân tích khách hàng & khuyến mãi.'
      USING ERRCODE = '42501';
  END IF;

  WITH khach_trong_ky AS (
    SELECT DISTINCT ld.khach_hang_id
    FROM public.luot_dat ld
    WHERE ld.trang_thai IN ('da_xac_nhan', 'dang_su_dung', 'hoan_thanh')
      AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
  ),
  phan_loai AS (
    SELECT
      k.khach_hang_id,
      EXISTS (
        SELECT 1 FROM public.luot_dat ld_old
        WHERE ld_old.khach_hang_id = k.khach_hang_id
          AND ld_old.trang_thai IN ('da_xac_nhan', 'dang_su_dung', 'hoan_thanh')
          AND (ld_old.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date < p_tu_ngay
      ) AS la_khach_quen
    FROM khach_trong_ky k
  )
  SELECT
    COUNT(*)::integer,
    COUNT(*) FILTER (WHERE NOT la_khach_quen)::integer,
    COUNT(*) FILTER (WHERE la_khach_quen)::integer
  INTO v_tong_khach, v_khach_moi, v_khach_quen
  FROM phan_loai;

  SELECT
    COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.so_luot_dung DESC, t.ma_voucher), '[]'::jsonb),
    COALESCE(SUM(t.tong_giam), 0)::bigint,
    COALESCE(SUM(t.tong_chi_tieu_hop_le), 0)::bigint
  INTO v_theo_chien_dich, v_tong_giam_voucher, v_tong_chi_tieu_hop_le
  FROM (
    SELECT
      v.id AS voucher_id,
      v.ma_voucher,
      v.ten_chuong_trinh,
      COUNT(ldv.id)::integer AS so_luot_dung,
      COALESCE(SUM(ldv.so_tien_giam), 0)::bigint AS tong_giam,
      COALESCE(SUM(ld.tong_du_kien), 0)::bigint AS tong_chi_tieu_hop_le
    FROM public.voucher v
    LEFT JOIN public.luot_dung_voucher ldv
      ON ldv.voucher_id = v.id
     AND (ldv.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    LEFT JOIN public.luot_dat ld ON ld.id = ldv.luot_dat_id
    GROUP BY v.id, v.ma_voucher, v.ten_chuong_trinh
  ) t;

  RETURN jsonb_build_object(
    'ok', true,
    'tong_khach_trong_ky', v_tong_khach,
    'so_khach_moi', v_khach_moi,
    'so_khach_quen', v_khach_quen,
    'tong_giam_voucher', v_tong_giam_voucher,
    'tong_chi_tieu_hop_le', v_tong_chi_tieu_hop_le,
    'theo_chien_dich', v_theo_chien_dich
  );
END;
$$;

REVOKE ALL ON FUNCTION public.bao_cao_khach_hang_khuyen_mai(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bao_cao_khach_hang_khuyen_mai(date, date) TO authenticated;

-- 6. RLS cho bảng giải đấu
ALTER TABLE public.giai_dau ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dang_ky_giai_dau ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.giai_dau_lich ENABLE ROW LEVEL SECURITY;

CREATE POLICY giai_dau_select_public ON public.giai_dau
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY giai_dau_lich_select_public ON public.giai_dau_lich
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY dang_ky_giai_dau_select ON public.dang_ky_giai_dau
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[])
    OR khach_hang_id = private.khach_hang_id_hien_tai()
  );

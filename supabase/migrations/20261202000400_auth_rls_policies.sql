-- Milestone 1 (#4): Bật RLS trên 14 bảng công khai, hàm trợ giúp private, trigger tạo hồ sơ khách hàng, thu hồi phiên và ma trận phân quyền (A1–A3, N1, T12).
SET search_path TO public, extensions;

-- 1. Bật ROW LEVEL SECURITY trên toàn bộ 14 bảng public
ALTER TABLE public.san ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bang_gia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_mo_cua ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ngay_le ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tham_so_he_thong ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.khach_hang ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nhan_vien ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.luot_dat ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lich_giu_cho ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hang_hoa_dung_cu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phieu_kho ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chi_tiet_phieu_kho ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thanh_toan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nhat_ky_thao_tac ENABLE ROW LEVEL SECURITY;

-- 2. Hàm trợ giúp phân quyền trong schema private (không bao giờ tin user_metadata)
CREATE OR REPLACE FUNCTION private.vai_tro_hien_tai()
RETURNS public.vai_tro_nhan_vien
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT nv.vai_tro
  FROM public.nhan_vien nv
  WHERE nv.user_id = (select auth.uid())
    AND nv.trang_thai = 'hoat_dong'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION private.la_nhan_vien_hoat_dong(
  p_roles public.vai_tro_nhan_vien[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(private.vai_tro_hien_tai() = ANY(p_roles), false);
$$;

CREATE OR REPLACE FUNCTION private.khach_hang_id_hien_tai()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT kh.id
  FROM public.khach_hang kh
  WHERE kh.user_id = (select auth.uid())
    AND kh.trang_thai = 'hoat_dong'
  LIMIT 1;
$$;

REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

REVOKE ALL ON FUNCTION private.vai_tro_hien_tai() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.la_nhan_vien_hoat_dong(public.vai_tro_nhan_vien[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.khach_hang_id_hien_tai() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION private.vai_tro_hien_tai() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.la_nhan_vien_hoat_dong(public.vai_tro_nhan_vien[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.khach_hang_id_hien_tai() TO authenticated, service_role;

-- 3. Trigger tự động tạo hồ sơ khách hàng khi đăng ký qua auth.users
CREATE OR REPLACE FUNCTION private.xu_ly_nguoi_dung_moi()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF COALESCE((NEW.raw_app_meta_data ->> 'is_staff')::boolean, false) = false THEN
    INSERT INTO public.khach_hang (
      user_id,
      ma_khach,
      ho_ten,
      so_dien_thoai,
      email
    )
    VALUES (
      NEW.id,
      'KH-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 4) || right(replace(NEW.id::text, '-', ''), 8)),
      COALESCE(
        NULLIF(trim(NEW.raw_user_meta_data ->> 'ho_ten'), ''),
        split_part(COALESCE(NEW.email, 'Khach'), '@', 1)
      ),
      NULLIF(trim(NEW.raw_user_meta_data ->> 'so_dien_thoai'), ''),
      NEW.email
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auth_users_xu_ly_nguoi_dung_moi
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.xu_ly_nguoi_dung_moi();

-- 4. Hàm thu hồi phiên đăng nhập nhân viên (A3 — chỉ cho service_role)
CREATE OR REPLACE FUNCTION public.thu_hoi_phien_nhan_vien(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  DELETE FROM auth.refresh_tokens
  WHERE user_id = p_user_id::text;

  DELETE FROM auth.sessions
  WHERE user_id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.thu_hoi_phien_nhan_vien(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.thu_hoi_phien_nhan_vien(uuid) TO service_role;

-- 5. Chính sách RLS theo từng bảng

-- 5.1 Danh mục công khai: san, bang_gia, gio_mo_cua, ngay_le, tham_so_he_thong
CREATE POLICY "san_select_cong_khai"
  ON public.san FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "san_insert_chu_trung_tam"
  ON public.san FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "san_update_chu_trung_tam"
  ON public.san FOR UPDATE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  )
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "san_delete_chu_trung_tam"
  ON public.san FOR DELETE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "bang_gia_select_cong_khai"
  ON public.bang_gia FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "bang_gia_insert_chu_trung_tam"
  ON public.bang_gia FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "bang_gia_update_chu_trung_tam"
  ON public.bang_gia FOR UPDATE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  )
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "bang_gia_delete_chu_trung_tam"
  ON public.bang_gia FOR DELETE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "gio_mo_cua_select_cong_khai"
  ON public.gio_mo_cua FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "gio_mo_cua_insert_chu_trung_tam"
  ON public.gio_mo_cua FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "gio_mo_cua_update_chu_trung_tam"
  ON public.gio_mo_cua FOR UPDATE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  )
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "gio_mo_cua_delete_chu_trung_tam"
  ON public.gio_mo_cua FOR DELETE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "ngay_le_select_cong_khai"
  ON public.ngay_le FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "ngay_le_insert_chu_trung_tam"
  ON public.ngay_le FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "ngay_le_update_chu_trung_tam"
  ON public.ngay_le FOR UPDATE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  )
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "ngay_le_delete_chu_trung_tam"
  ON public.ngay_le FOR DELETE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "tham_so_he_thong_select_cong_khai"
  ON public.tham_so_he_thong FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "tham_so_he_thong_insert_chu_trung_tam"
  ON public.tham_so_he_thong FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "tham_so_he_thong_update_chu_trung_tam"
  ON public.tham_so_he_thong FOR UPDATE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  )
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "tham_so_he_thong_delete_chu_trung_tam"
  ON public.tham_so_he_thong FOR DELETE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

-- 5.2 lich_giu_cho (không PII — đọc công khai, chỉ trigger được ghi)
CREATE POLICY "lich_giu_cho_select_cong_khai"
  ON public.lich_giu_cho FOR SELECT
  TO anon, authenticated
  USING (true);

-- 5.3 nhan_vien
CREATE POLICY "nhan_vien_select_ban_than_hoac_chu"
  ON public.nhan_vien FOR SELECT
  TO authenticated
  USING (
    (user_id = (select auth.uid()) AND trang_thai = 'hoat_dong')
    OR private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "nhan_vien_insert_chu_trung_tam"
  ON public.nhan_vien FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "nhan_vien_update_chu_trung_tam"
  ON public.nhan_vien FOR UPDATE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  )
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

CREATE POLICY "nhan_vien_delete_chu_trung_tam"
  ON public.nhan_vien FOR DELETE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
  );

-- 5.4 khach_hang (cấm nhan_vien_ve_sinh, quan_ly_vat_tu, anon; không cho UPDATE trực tiếp qua REST ở M1)
CREATE POLICY "khach_hang_select_chinh_minh_hoac_nv_phu_trach"
  ON public.khach_hang FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
  );

CREATE POLICY "khach_hang_insert_chinh_minh_hoac_le_tan"
  ON public.khach_hang FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    OR private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]
    )
  );

-- 5.5 luot_dat (cấm nhan_vien_ve_sinh, quan_ly_vat_tu, anon; mọi thao tác ghi qua RPC)
CREATE POLICY "luot_dat_select_chinh_minh_hoac_nv_phu_trach"
  ON public.luot_dat FOR SELECT
  TO authenticated
  USING (
    khach_hang_id = private.khach_hang_id_hien_tai()
    OR private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
  );

-- 5.6 thanh_toan (cấm quan_ly_vat_tu, nhan_vien_ve_sinh, anon; mọi INSERT qua webhook RPC bằng service_role)
CREATE POLICY "thanh_toan_select_chu_don_hoac_nv_phu_trach"
  ON public.thanh_toan FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.luot_dat ld
      WHERE ld.id = luot_dat_id
        AND ld.khach_hang_id = private.khach_hang_id_hien_tai()
    )
    OR private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
  );

-- 5.7 hang_hoa_dung_cu, phieu_kho, chi_tiet_phieu_kho
CREATE POLICY "hang_hoa_dung_cu_select_nhan_vien"
  ON public.hang_hoa_dung_cu FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
  );

CREATE POLICY "hang_hoa_dung_cu_insert_kho"
  ON public.hang_hoa_dung_cu FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
    )
  );

CREATE POLICY "hang_hoa_dung_cu_update_kho"
  ON public.hang_hoa_dung_cu FOR UPDATE
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
    )
  )
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
    )
  );

CREATE POLICY "phieu_kho_select_nhan_vien"
  ON public.phieu_kho FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
  );

CREATE POLICY "phieu_kho_insert_kho"
  ON public.phieu_kho FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
    )
  );

CREATE POLICY "chi_tiet_phieu_kho_select_nhan_vien"
  ON public.chi_tiet_phieu_kho FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
  );

CREATE POLICY "chi_tiet_phieu_kho_insert_kho"
  ON public.chi_tiet_phieu_kho FOR INSERT
  TO authenticated
  WITH CHECK (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
    )
  );

-- 5.8 nhat_ky_thao_tac (chỉ chu_trung_tam và ke_toan)
CREATE POLICY "nhat_ky_thao_tac_select_chu_va_ke_toan"
  ON public.nhat_ky_thao_tac FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
  );

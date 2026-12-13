-- Milestone 2 (#33): Bật RLS trên 7 bảng mới và thêm public.su_co vào supabase_realtime.
SET search_path TO public, extensions;

-- 1. Bật ROW LEVEL SECURITY trên tất cả 7 bảng mới
ALTER TABLE public.ca_lam ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.yeu_cau_hoan_tien ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chi_tiet_hoa_don ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phieu_thue_dung_cu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.su_co ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xu_ly_luot_anh_huong ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nhat_ky_thong_bao ENABLE ROW LEVEL SECURITY;

-- 2. Chính sách SELECT tối thiểu theo ma trận phân quyền mục 4 (ghi dữ liệu qua RPC SECURITY DEFINER)

-- 2.1 ca_lam: Chủ & Kế toán xem tất cả; Lễ tân xem ca của chính mình
CREATE POLICY "ca_lam_select_theo_vai_tro"
  ON public.ca_lam FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]
    )
    OR (
      private.la_nhan_vien_hoat_dong(ARRAY['le_tan']::public.vai_tro_nhan_vien[])
      AND nhan_vien_id IN (
        SELECT nv.id
        FROM public.nhan_vien nv
        WHERE nv.user_id = (select auth.uid())
          AND nv.trang_thai = 'hoat_dong'
      )
    )
  );

-- 2.2 yeu_cau_hoan_tien: Chủ, Kế toán, Lễ tân xem tất cả; Khách xem của lượt đặt của mình
CREATE POLICY "yeu_cau_hoan_tien_select_theo_quyen"
  ON public.yeu_cau_hoan_tien FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'ke_toan', 'le_tan']::public.vai_tro_nhan_vien[]
    )
    OR EXISTS (
      SELECT 1
      FROM public.luot_dat ld
      WHERE ld.id = luot_dat_id
        AND ld.khach_hang_id = private.khach_hang_id_hien_tai()
    )
  );

-- 2.3 chi_tiet_hoa_don: Chủ, Kế toán, Lễ tân, Quản lý vật tư xem tất cả; Khách xem lượt của mình
CREATE POLICY "chi_tiet_hoa_don_select_theo_quyen"
  ON public.chi_tiet_hoa_don FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'ke_toan', 'le_tan', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
    )
    OR EXISTS (
      SELECT 1
      FROM public.luot_dat ld
      WHERE ld.id = luot_dat_id
        AND ld.khach_hang_id = private.khach_hang_id_hien_tai()
    )
  );

-- 2.4 phieu_thue_dung_cu: Chủ, Kế toán, Lễ tân, Quản lý vật tư xem tất cả; Khách xem lượt của mình
CREATE POLICY "phieu_thue_dung_cu_select_theo_quyen"
  ON public.phieu_thue_dung_cu FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'ke_toan', 'le_tan', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
    )
    OR EXISTS (
      SELECT 1
      FROM public.luot_dat ld
      WHERE ld.id = luot_dat_id
        AND ld.khach_hang_id = private.khach_hang_id_hien_tai()
    )
  );

-- 2.5 su_co: Mọi nhân viên hoạt động xem tất cả; Khách xem ticket mình báo
CREATE POLICY "su_co_select_theo_quyen"
  ON public.su_co FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY[
        'chu_trung_tam',
        'le_tan',
        'ke_toan',
        'quan_ly_vat_tu',
        'nhan_vien_ve_sinh'
      ]::public.vai_tro_nhan_vien[]
    )
    OR nguoi_bao_uid = (select auth.uid())
  );

-- 2.6 xu_ly_luot_anh_huong: Chủ, Kế toán, Lễ tân xem tất cả; Khách xem lượt của mình
CREATE POLICY "xu_ly_luot_anh_huong_select_theo_quyen"
  ON public.xu_ly_luot_anh_huong FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'ke_toan', 'le_tan']::public.vai_tro_nhan_vien[]
    )
    OR EXISTS (
      SELECT 1
      FROM public.luot_dat ld
      WHERE ld.id = luot_dat_id
        AND ld.khach_hang_id = private.khach_hang_id_hien_tai()
    )
  );

-- 2.7 nhat_ky_thong_bao: Chủ, Kế toán, Lễ tân xem tất cả
CREATE POLICY "nhat_ky_thong_bao_select_nhan_vien"
  ON public.nhat_ky_thong_bao FOR SELECT
  TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(
      ARRAY['chu_trung_tam', 'ke_toan', 'le_tan']::public.vai_tro_nhan_vien[]
    )
  );

-- 3. Bật Realtime cho bảng su_co
ALTER PUBLICATION supabase_realtime
  ADD TABLE public.su_co;

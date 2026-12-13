-- Milestone 3 (#43): Nhập chi phí bảo trì, điện nước & Báo cáo nâng cao I4–I7 (phần P1).
SET search_path TO public, extensions;

-- 1. Bảng chi phí vận hành (I6)
CREATE TABLE public.chi_phi_van_hanh (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ngay_chi date NOT NULL,
  loai_chi_phi text NOT NULL CHECK (loai_chi_phi IN ('bao_tri', 'dien_nuoc', 'khac')),
  so_tien integer NOT NULL CHECK (so_tien > 0),
  mo_ta text NOT NULL,
  su_co_id uuid REFERENCES public.su_co(id) ON DELETE SET NULL,
  nhan_vien_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_chi_phi_van_hanh_ngay_chi
  ON public.chi_phi_van_hanh (ngay_chi DESC, loai_chi_phi);

CREATE TRIGGER trg_chi_phi_van_hanh_updated_at
  BEFORE UPDATE ON public.chi_phi_van_hanh
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_chi_phi_van_hanh
  AFTER INSERT OR UPDATE OR DELETE ON public.chi_phi_van_hanh
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

ALTER TABLE public.chi_phi_van_hanh ENABLE ROW LEVEL SECURITY;

CREATE POLICY chi_phi_van_hanh_select ON public.chi_phi_van_hanh
  FOR SELECT TO authenticated
  USING (private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]));

-- 2. RPC nhập chi phí vận hành (Chủ trung tâm & Kế toán)
CREATE OR REPLACE FUNCTION public.nhap_chi_phi_van_hanh(
  p_ngay_chi date,
  p_loai_chi_phi text,
  p_so_tien integer,
  p_mo_ta text,
  p_su_co_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_cp_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'ke_toan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Kế toán mới được nhập chi phí vận hành.');
  END IF;

  IF p_ngay_chi IS NULL OR p_loai_chi_phi NOT IN ('bao_tri', 'dien_nuoc', 'khac') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Ngày chi hoặc loại chi phí không hợp lệ.');
  END IF;

  IF p_so_tien IS NULL OR p_so_tien <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số tiền chi phí phải là số nguyên dương.');
  END IF;

  IF NULLIF(trim(COALESCE(p_mo_ta, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập mô tả chi phí.');
  END IF;

  INSERT INTO public.chi_phi_van_hanh (
    ngay_chi, loai_chi_phi, so_tien, mo_ta, su_co_id, nhan_vien_id
  )
  VALUES (
    p_ngay_chi, p_loai_chi_phi, p_so_tien, trim(p_mo_ta), p_su_co_id, v_nv_id
  )
  RETURNING id INTO v_cp_id;

  RETURN jsonb_build_object('ok', true, 'chi_phi_id', v_cp_id);
END;
$$;

REVOKE ALL ON FUNCTION public.nhap_chi_phi_van_hanh(date, text, integer, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nhap_chi_phi_van_hanh(date, text, integer, text, uuid) TO authenticated;

-- 3. RPC báo cáo nâng cao I4–I7 (P1) — Chủ trung tâm & Kế toán (42501 cho vai trò khác)
CREATE OR REPLACE FUNCTION public.bao_cao_nang_cao(
  p_tu_ngay date,
  p_den_ngay date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tong_luot integer := 0;
  v_luot_huy integer := 0;
  v_luot_vang_mat integer := 0;
  v_luot_hoan_thanh integer := 0;

  v_hang_duoi_nguong jsonb := '[]'::jsonb;
  v_dung_cu_hien_trang jsonb := '[]'::jsonb;
  v_bao_hong_trong_ky jsonb := '[]'::jsonb;

  v_doanh_thu_san bigint := 0;
  v_doanh_thu_dich_vu bigint := 0;
  v_giam_gia bigint := 0;
  v_tong_doanh_thu bigint := 0;
  v_cp_bao_tri bigint := 0;
  v_cp_dien_nuoc bigint := 0;
  v_cp_khac bigint := 0;
  v_tong_chi_phi bigint := 0;
  v_loi_nhuan bigint := 0;
  v_bien_loi_nhuan numeric := 0;

  v_tong_su_co integer := 0;
  v_su_co_theo_muc_do jsonb := '[]'::jsonb;
  v_su_co_theo_trang_thai jsonb := '[]'::jsonb;
  v_tong_danh_gia integer := 0;
  v_diem_trung_binh numeric := 0;
  v_dg_cho_xu_ly integer := 0;
  v_dg_da_phan_hoi integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]) THEN
    RAISE EXCEPTION 'Không có quyền truy cập báo cáo nâng cao.'
      USING ERRCODE = '42501';
  END IF;

  IF p_tu_ngay IS NULL OR p_den_ngay IS NULL OR p_tu_ngay > p_den_ngay THEN
    RAISE EXCEPTION 'Khoảng ngày báo cáo không hợp lệ.'
      USING ERRCODE = '22023';
  END IF;

  -- I4: Tỷ lệ hủy và khách không nhận sân (mẫu số: các lượt đặt có ngày chơi trong kỳ, không tính cho_coc/het_han)
  SELECT
    COUNT(*) FILTER (WHERE ld.trang_thai IN ('da_xac_nhan', 'dang_su_dung', 'hoan_thanh', 'da_huy', 'vang_mat'))::integer,
    COUNT(*) FILTER (WHERE ld.trang_thai = 'da_huy')::integer,
    COUNT(*) FILTER (WHERE ld.trang_thai = 'vang_mat')::integer,
    COUNT(*) FILTER (WHERE ld.trang_thai = 'hoan_thanh')::integer
  INTO v_tong_luot, v_luot_huy, v_luot_vang_mat, v_luot_hoan_thanh
  FROM public.luot_dat ld
  WHERE (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay;

  -- I5: Tồn kho dưới ngưỡng & tình trạng dụng cụ cho thuê / hư hỏng mất
  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.so_luong_kha_dung ASC, t.ma_hang), '[]'::jsonb)
  INTO v_hang_duoi_nguong
  FROM (
    SELECT id, ma_hang, ten_hang, loai, ton_kho, so_luong_kha_dung, muc_canh_bao
    FROM public.hang_hoa_dung_cu
    WHERE so_luong_kha_dung <= muc_canh_bao
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.ma_hang), '[]'::jsonb)
  INTO v_dung_cu_hien_trang
  FROM (
    SELECT id, ma_hang, ten_hang, ton_kho, so_luong_kha_dung, tinh_trang
    FROM public.hang_hoa_dung_cu
    WHERE loai = 'cho_thue'
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.created_at DESC), '[]'::jsonb)
  INTO v_bao_hong_trong_ky
  FROM (
    SELECT
      bh.ma_phieu,
      hh.ten_hang,
      bh.so_luong,
      bh.tinh_trang,
      bh.muc_do_hu_hong,
      bh.muc_den_xac_nhan,
      bh.ly_do,
      bh.created_at
    FROM public.phieu_bao_hong_tai_san bh
    JOIN public.hang_hoa_dung_cu hh ON hh.id = bh.hang_hoa_id
    WHERE (bh.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
  ) t;

  -- I6: Doanh thu vs Chi phí bảo trì, điện nước & biên lợi nhuận
  SELECT COALESCE(SUM(ld.tien_san), 0)::bigint
  INTO v_doanh_thu_san
  FROM public.luot_dat ld
  WHERE ld.trang_thai = 'hoan_thanh'
    AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay;

  SELECT
    COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai IN ('fb', 'thue_dung_cu', 'phi_phat_sinh')), 0)::bigint,
    COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai = 'giam_gia'), 0)::bigint
  INTO v_doanh_thu_dich_vu, v_giam_gia
  FROM public.chi_tiet_hoa_don ct
  JOIN public.luot_dat ld ON ld.id = ct.luot_dat_id
  WHERE ld.trang_thai = 'hoan_thanh'
    AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay;

  v_tong_doanh_thu := GREATEST(0, v_doanh_thu_san + v_doanh_thu_dich_vu - v_giam_gia);

  SELECT
    COALESCE(SUM(cp.so_tien) FILTER (WHERE cp.loai_chi_phi = 'bao_tri'), 0)::bigint,
    COALESCE(SUM(cp.so_tien) FILTER (WHERE cp.loai_chi_phi = 'dien_nuoc'), 0)::bigint,
    COALESCE(SUM(cp.so_tien) FILTER (WHERE cp.loai_chi_phi = 'khac'), 0)::bigint
  INTO v_cp_bao_tri, v_cp_dien_nuoc, v_cp_khac
  FROM public.chi_phi_van_hanh cp
  WHERE cp.ngay_chi BETWEEN p_tu_ngay AND p_den_ngay;

  v_tong_chi_phi := v_cp_bao_tri + v_cp_dien_nuoc + v_cp_khac;
  v_loi_nhuan := v_tong_doanh_thu - v_tong_chi_phi;
  v_bien_loi_nhuan := CASE
    WHEN v_tong_doanh_thu > 0 THEN ROUND((v_loi_nhuan::numeric / v_tong_doanh_thu::numeric) * 100.0, 2)
    ELSE 0
  END;

  -- I7 (P1): Sự cố & Khiếu nại/Đánh giá
  SELECT COUNT(*)::integer
  INTO v_tong_su_co
  FROM public.su_co sc
  WHERE (sc.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_su_co_theo_muc_do
  FROM (
    SELECT muc_do, COUNT(*)::integer AS so_luong
    FROM public.su_co sc
    WHERE (sc.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    GROUP BY muc_do
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_su_co_theo_trang_thai
  FROM (
    SELECT trang_thai, COUNT(*)::integer AS so_luong
    FROM public.su_co sc
    WHERE (sc.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    GROUP BY trang_thai
  ) t;

  SELECT
    COUNT(*)::integer,
    COALESCE(ROUND(AVG(dg.so_sao)::numeric, 2), 0),
    COUNT(*) FILTER (WHERE dg.trang_thai = 'cho_xu_ly')::integer,
    COUNT(*) FILTER (WHERE dg.trang_thai = 'da_phan_hoi')::integer
  INTO v_tong_danh_gia, v_diem_trung_binh, v_dg_cho_xu_ly, v_dg_da_phan_hoi
  FROM public.phan_hoi_danh_gia dg
  WHERE (dg.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay;

  RETURN jsonb_build_object(
    'ok', true,
    'i4_huy_vang_mat', jsonb_build_object(
      'tong_luot_mau_so', v_tong_luot,
      'so_luot_hoan_thanh', v_luot_hoan_thanh,
      'so_luot_huy', v_luot_huy,
      'so_luot_vang_mat', v_luot_vang_mat,
      'ty_le_huy_pct', CASE WHEN v_tong_luot > 0 THEN ROUND((v_luot_huy::numeric / v_tong_luot::numeric) * 100.0, 2) ELSE 0 END,
      'ty_le_vang_mat_pct', CASE WHEN v_tong_luot > 0 THEN ROUND((v_luot_vang_mat::numeric / v_tong_luot::numeric) * 100.0, 2) ELSE 0 END
    ),
    'i5_kho_dung_cu', jsonb_build_object(
      'hang_duoi_nguong', v_hang_duoi_nguong,
      'dung_cu_cho_thue', v_dung_cu_hien_trang,
      'bao_hong_trong_ky', v_bao_hong_trong_ky
    ),
    'i6_chi_phi_loi_nhuan', jsonb_build_object(
      'doanh_thu_san', v_doanh_thu_san,
      'doanh_thu_dich_vu', v_doanh_thu_dich_vu,
      'giam_gia', v_giam_gia,
      'tong_doanh_thu', v_tong_doanh_thu,
      'chi_phi_bao_tri', v_cp_bao_tri,
      'chi_phi_dien_nuoc', v_cp_dien_nuoc,
      'chi_phi_khac', v_cp_khac,
      'tong_chi_phi', v_tong_chi_phi,
      'loi_nhuan', v_loi_nhuan,
      'bien_loi_nhuan_pct', v_bien_loi_nhuan
    ),
    'i7_su_co_danh_gia', jsonb_build_object(
      'tong_su_co', v_tong_su_co,
      'theo_muc_do', v_su_co_theo_muc_do,
      'theo_trang_thai', v_su_co_theo_trang_thai,
      'tong_danh_gia', v_tong_danh_gia,
      'diem_trung_binh', v_diem_trung_binh,
      'cho_xu_ly', v_dg_cho_xu_ly,
      'da_phan_hoi', v_dg_da_phan_hoi
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.bao_cao_nang_cao(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bao_cao_nang_cao(date, date) TO authenticated;

-- Milestone 2 (#20-#26): RPC thu tại quầy (D2), ca làm & đối soát (G1, D5, T11), hoàn tiền duyệt (D4, T6),
-- giảm giá hóa đơn (D3), bán F&B (E1, T8), cho thuê & trả dụng cụ (E2), phiếu nhập/xuất kho (E3).
SET search_path TO public, extensions;

-- 1. Mở ca làm (G1)
CREATE OR REPLACE FUNCTION public.mo_ca_lam(
  p_tien_mat_dau_ca integer DEFAULT 0,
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
  v_ca_id uuid;
  v_ma_ca text;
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
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ lễ tân hoặc chủ trung tâm mới được mở ca làm.');
  END IF;

  IF p_tien_mat_dau_ca IS NULL OR p_tien_mat_dau_ca < 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Tiền mặt đầu ca phải là số nguyên không âm.');
  END IF;

  IF EXISTS (SELECT 1 FROM public.ca_lam cl WHERE cl.nhan_vien_id = v_nv_id AND cl.trang_thai = 'dang_mo') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_CO_CA_DANG_MO', 'thong_bao', 'Bạn đang có một ca làm chưa chốt.');
  END IF;

  v_ma_ca := 'CA-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDD') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.ca_lam (
    ma_ca,
    nhan_vien_id,
    tien_mat_dau_ca,
    ghi_chu
  )
  VALUES (
    v_ma_ca,
    v_nv_id,
    p_tien_mat_dau_ca,
    NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  RETURNING id INTO v_ca_id;

  RETURN jsonb_build_object(
    'ok', true,
    'ca_lam_id', v_ca_id,
    'ma_ca', v_ma_ca,
    'tien_mat_dau_ca', p_tien_mat_dau_ca,
    'trang_thai', 'dang_mo'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.mo_ca_lam(integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mo_ca_lam(integer, text) TO authenticated;

-- 2. Chốt ca làm & đối soát chênh lệch (D5, G1, T11)
CREATE OR REPLACE FUNCTION public.chot_ca_lam(
  p_ca_lam_id uuid,
  p_thuc_te_tien_mat integer,
  p_thuc_te_pos integer,
  p_thuc_te_qr integer,
  p_ly_do_chenh_lech text DEFAULT NULL,
  p_nguoi_phu_trach_id uuid DEFAULT NULL,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_nv public.nhan_vien%ROWTYPE;
  v_ca public.ca_lam%ROWTYPE;
  v_dk_tien_mat integer := 0;
  v_dk_pos integer := 0;
  v_dk_qr integer := 0;
  v_dk_online integer := 0;
  v_dk_hoan integer := 0;
  v_cl_tien_mat integer := 0;
  v_cl_pos integer := 0;
  v_cl_qr integer := 0;
  v_co_chenh_lech boolean := false;
  v_ly_do text;
  v_trang_thai_xl public.trang_thai_xu_ly_chenh_lech;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = v_uid AND nv.trang_thai = 'hoat_dong'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Tài khoản nhân viên không hợp lệ.');
  END IF;

  SELECT * INTO v_ca
  FROM public.ca_lam cl
  WHERE cl.id = p_ca_lam_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy ca làm.');
  END IF;

  IF v_ca.nhan_vien_id <> v_nv.id AND v_nv.vai_tro NOT IN ('chu_trung_tam', 'ke_toan') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền chốt ca làm của nhân viên khác.');
  END IF;

  IF v_ca.trang_thai = 'da_chot' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CA_DA_CHOT', 'thong_bao', 'Ca làm này đã được chốt trước đó.');
  END IF;

  IF p_thuc_te_tien_mat IS NULL OR p_thuc_te_tien_mat < 0
     OR p_thuc_te_pos IS NULL OR p_thuc_te_pos < 0
     OR p_thuc_te_qr IS NULL OR p_thuc_te_qr < 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số tiền thực tế kiểm đếm phải là số nguyên không âm.');
  END IF;

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong' AND tt.phuong_thuc = 'tien_mat'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong' AND tt.phuong_thuc = 'pos_gia_lap'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong' AND tt.phuong_thuc = 'qr_tinh_gia_lap'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong' AND tt.phuong_thuc = 'cong_online_gia_lap'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_dk_tien_mat, v_dk_pos, v_dk_qr, v_dk_online, v_dk_hoan
  FROM public.thanh_toan tt
  WHERE tt.ca_lam_id = p_ca_lam_id;

  v_cl_tien_mat := p_thuc_te_tien_mat - (v_ca.tien_mat_dau_ca + v_dk_tien_mat);
  v_cl_pos := p_thuc_te_pos - v_dk_pos;
  v_cl_qr := p_thuc_te_qr - v_dk_qr;
  v_co_chenh_lech := (v_cl_tien_mat <> 0 OR v_cl_pos <> 0 OR v_cl_qr <> 0);
  v_ly_do := NULLIF(trim(COALESCE(p_ly_do_chenh_lech, '')), '');

  IF v_co_chenh_lech THEN
    IF v_ly_do IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'THIEU_LY_DO_CHENH_LECH', 'thong_bao', 'Có chênh lệch khi chốt ca. Vui lòng nhập lý do chênh lệch.');
    END IF;
    IF p_nguoi_phu_trach_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.nhan_vien WHERE id = p_nguoi_phu_trach_id) THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'THIEU_NGUOI_PHU_TRACH', 'thong_bao', 'Có chênh lệch khi chốt ca. Vui lòng chọn người phụ trách.');
    END IF;
    v_trang_thai_xl := 'cho_xu_ly';
  ELSE
    v_trang_thai_xl := 'khong_chenh_lech';
  END IF;

  UPDATE public.ca_lam
  SET trang_thai = 'da_chot',
      thoi_diem_chot = now(),
      du_kien_tien_mat = v_dk_tien_mat,
      du_kien_pos = v_dk_pos,
      du_kien_qr = v_dk_qr,
      du_kien_online = v_dk_online,
      du_kien_hoan_tien = v_dk_hoan,
      thuc_te_tien_mat = p_thuc_te_tien_mat,
      thuc_te_pos = p_thuc_te_pos,
      thuc_te_qr = p_thuc_te_qr,
      chenh_lech_tien_mat = v_cl_tien_mat,
      chenh_lech_pos = v_cl_pos,
      chenh_lech_qr = v_cl_qr,
      ly_do_chenh_lech = v_ly_do,
      nguoi_phu_trach_id = CASE WHEN v_co_chenh_lech THEN p_nguoi_phu_trach_id ELSE NULL END,
      trang_thai_xu_ly = v_trang_thai_xl,
      ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
      updated_at = now()
  WHERE id = p_ca_lam_id;

  RETURN jsonb_build_object(
    'ok', true,
    'ca_lam_id', p_ca_lam_id,
    'ma_ca', v_ca.ma_ca,
    'trang_thai', 'da_chot',
    'chenh_lech_tien_mat', v_cl_tien_mat,
    'chenh_lech_pos', v_cl_pos,
    'chenh_lech_qr', v_cl_qr,
    'trang_thai_xu_ly', v_trang_thai_xl
  );
END;
$$;

REVOKE ALL ON FUNCTION public.chot_ca_lam(uuid, integer, integer, integer, text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chot_ca_lam(uuid, integer, integer, integer, text, uuid, text) TO authenticated;

-- 3. Cập nhật trạng thái xử lý chênh lệch ca làm (chỉ Chủ trung tâm & Kế toán)
CREATE OR REPLACE FUNCTION public.cap_nhat_xu_ly_chenh_lech_ca(
  p_ca_lam_id uuid,
  p_trang_thai_xu_ly public.trang_thai_xu_ly_chenh_lech,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ca public.ca_lam%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Kế toán mới được cập nhật xử lý chênh lệch ca.');
  END IF;

  SELECT * INTO v_ca FROM public.ca_lam WHERE id = p_ca_lam_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy ca làm.');
  END IF;

  IF v_ca.trang_thai <> 'da_chot' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ cập nhật xử lý chênh lệch cho ca đã chốt.');
  END IF;

  UPDATE public.ca_lam
  SET trang_thai_xu_ly = p_trang_thai_xu_ly,
      ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
      updated_at = now()
  WHERE id = p_ca_lam_id;

  RETURN jsonb_build_object('ok', true, 'ca_lam_id', p_ca_lam_id, 'trang_thai_xu_ly', p_trang_thai_xu_ly);
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_xu_ly_chenh_lech_ca(uuid, public.trang_thai_xu_ly_chenh_lech, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_xu_ly_chenh_lech_ca(uuid, public.trang_thai_xu_ly_chenh_lech, text) TO authenticated;

-- 4. Thu tiền tại quầy (D2, G1): tiền mặt, POS giả, QR tĩnh giả
CREATE OR REPLACE FUNCTION public.thu_tien_tai_quay(
  p_luot_dat_id uuid,
  p_so_tien integer,
  p_phuong_thuc public.phuong_thuc_thanh_toan,
  p_ma_tham_chieu text DEFAULT NULL,
  p_tien_khach_dua integer DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL,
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
  v_ca_id uuid;
  v_ld public.luot_dat%ROWTYPE;
  v_ma_gd text;
  v_ma_tham_chieu text;
  v_tien_khach_dua integer := NULL;
  v_tien_tra_lai integer := NULL;
  v_tt_id uuid;
  v_tong_dich_vu integer := 0;
  v_tong_giam integer := 0;
  v_tong_phai_tra integer := 0;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_net_thu integer := 0;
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
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ lễ tân hoặc chủ trung tâm mới được thu tiền tại quầy.');
  END IF;

  -- G1: Bắt buộc có ca đang mở
  SELECT cl.id INTO v_ca_id
  FROM public.ca_lam cl
  WHERE cl.nhan_vien_id = v_nv_id
    AND cl.trang_thai = 'dang_mo'
  LIMIT 1;

  IF v_ca_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_MO_CA', 'thong_bao', 'Bạn phải mở ca làm trước khi thu tiền tại quầy.');
  END IF;

  IF p_so_tien IS NULL OR p_so_tien <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'SO_TIEN_KHONG_HOP_LE', 'thong_bao', 'Số tiền thu phải lớn hơn 0.');
  END IF;

  IF p_phuong_thuc NOT IN ('tien_mat', 'pos_gia_lap', 'qr_tinh_gia_lap') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'PHUONG_THUC_KHONG_HOP_LE', 'thong_bao', 'Thu tại quầy chỉ hỗ trợ tiền mặt, POS hoặc QR tĩnh.');
  END IF;

  v_ma_tham_chieu := NULLIF(trim(COALESCE(p_ma_tham_chieu, '')), '');

  IF p_phuong_thuc = 'tien_mat' THEN
    v_tien_khach_dua := COALESCE(p_tien_khach_dua, p_so_tien);
    IF v_tien_khach_dua < p_so_tien THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'TIEN_KHACH_DUA_THIEU', 'thong_bao', 'Số tiền khách đưa nhỏ hơn số tiền cần thu.');
    END IF;
    v_tien_tra_lai := v_tien_khach_dua - p_so_tien;
  ELSE
    IF v_ma_tham_chieu IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'THIEU_MA_THAM_CHIEU', 'thong_bao', 'POS và QR tĩnh bắt buộc nhập mã tham chiếu giao dịch.');
    END IF;
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat ld WHERE ld.id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.trang_thai IN ('da_huy', 'het_han', 'vang_mat') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Không thể thu tiền cho lượt đặt đã hủy, hết hạn hoặc vắng mặt.');
  END IF;

  IF v_ld.trang_thai = 'cho_coc' AND v_ld.het_han_giu_cho IS NOT NULL AND v_ld.het_han_giu_cho <= now() THEN
    PERFORM set_config('app.actor_override', 'he_thong', true);
    UPDATE public.luot_dat SET trang_thai = 'het_han', updated_at = now() WHERE id = v_ld.id;
    PERFORM set_config('app.actor_override', '', true);
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'HET_HAN_GIU_CHO', 'thong_bao', 'Lượt đặt đã hết hạn giữ chỗ 10 phút.');
  END IF;

  v_ma_gd := COALESCE(
    NULLIF(trim(COALESCE(p_idempotency_key, '')), ''),
    'GD-QUAY-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
  );

  INSERT INTO public.thanh_toan (
    ma_giao_dich,
    luot_dat_id,
    loai,
    so_tien,
    phuong_thuc,
    ma_tham_chieu,
    trang_thai,
    thu_ngan_id,
    ca_lam_id,
    tien_khach_dua,
    tien_tra_lai,
    ghi_chu
  )
  VALUES (
    v_ma_gd,
    p_luot_dat_id,
    'thu',
    p_so_tien,
    p_phuong_thuc,
    COALESCE(v_ma_tham_chieu, v_ma_gd),
    'thanh_cong',
    v_nv_id,
    v_ca_id,
    v_tien_khach_dua,
    v_tien_tra_lai,
    NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  ON CONFLICT (ma_giao_dich) DO NOTHING
  RETURNING id INTO v_tt_id;

  IF v_tt_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent_duplicate', true,
      'ma_giao_dich', v_ma_gd,
      'luot_dat_id', v_ld.id,
      'trang_thai', v_ld.trang_thai,
      'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
    );
  END IF;

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan tt
  WHERE tt.luot_dat_id = p_luot_dat_id;

  v_net_thu := v_tong_thu - v_tong_hoan;

  IF v_ld.trang_thai = 'cho_coc' AND v_net_thu >= v_ld.tien_coc_yeu_cau THEN
    UPDATE public.luot_dat
    SET trang_thai = 'da_xac_nhan',
        updated_at = now()
    WHERE id = p_luot_dat_id;
  END IF;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  SELECT
    COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai IN ('fb', 'thue_dung_cu', 'phi_phat_sinh')), 0),
    COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai = 'giam_gia'), 0)
  INTO v_tong_dich_vu, v_tong_giam
  FROM public.chi_tiet_hoa_don ct
  WHERE ct.luot_dat_id = p_luot_dat_id;

  v_tong_phai_tra := GREATEST(0, v_ld.tien_san + v_tong_dich_vu - LEAST(v_tong_giam, v_ld.tien_san + v_tong_dich_vu));

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent_duplicate', false,
    'thanh_toan_id', v_tt_id,
    'ma_giao_dich', v_ma_gd,
    'ca_lam_id', v_ca_id,
    'tien_tra_lai', COALESCE(v_tien_tra_lai, 0),
    'trang_thai', v_ld.trang_thai,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan,
    'con_phai_thu', v_tong_phai_tra - v_net_thu
  );
END;
$$;

REVOKE ALL ON FUNCTION public.thu_tien_tai_quay(uuid, integer, public.phuong_thuc_thanh_toan, text, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.thu_tien_tai_quay(uuid, integer, public.phuong_thuc_thanh_toan, text, integer, text, text) TO authenticated;

-- 5. Áp dụng giảm giá / phụ phí vào hóa đơn gộp (D3, T8)
CREATE OR REPLACE FUNCTION public.ap_dung_giam_gia_hoa_don(
  p_luot_dat_id uuid,
  p_ten_muc text,
  p_so_tien integer,
  p_ma_giam_gia text DEFAULT NULL,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_ld public.luot_dat%ROWTYPE;
  v_ct_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ lễ tân hoặc chủ trung tâm mới được áp dụng giảm giá.');
  END IF;

  IF p_so_tien IS NULL OR p_so_tien <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số tiền giảm giá phải lớn hơn 0.');
  END IF;

  IF NULLIF(trim(COALESCE(p_ten_muc, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập tên khoản giảm giá.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  INSERT INTO public.chi_tiet_hoa_don (
    luot_dat_id,
    loai,
    ten_muc,
    so_luong,
    don_gia,
    ma_giam_gia,
    nhan_vien_id,
    ghi_chu
  )
  VALUES (
    p_luot_dat_id,
    'giam_gia',
    trim(p_ten_muc),
    1,
    p_so_tien,
    NULLIF(trim(COALESCE(p_ma_giam_gia, '')), ''),
    v_nv_id,
    NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  RETURNING id INTO v_ct_id;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'chi_tiet_id', v_ct_id,
    'tong_du_kien', v_ld.tong_du_kien,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ap_dung_giam_gia_hoa_don(uuid, text, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ap_dung_giam_gia_hoa_don(uuid, text, integer, text, text) TO authenticated;

-- 6. Hoàn tiền có phê duyệt (D4, T6)
CREATE OR REPLACE FUNCTION public.tao_yeu_cau_hoan_tien(
  p_luot_dat_id uuid,
  p_so_tien integer,
  p_ly_do text,
  p_nguon_goc text DEFAULT 'dieu_chinh'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_nv_id uuid;
  v_ld public.luot_dat%ROWTYPE;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_tong_cho_hoan integer := 0;
  v_kha_dung_hoan integer := 0;
  v_yc_id uuid;
  v_ma_yc text;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = v_uid
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan', 'ke_toan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền tạo yêu cầu hoàn tiền.');
  END IF;

  IF p_so_tien IS NULL OR p_so_tien <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số tiền hoàn phải lớn hơn 0.');
  END IF;

  IF NULLIF(trim(COALESCE(p_ly_do, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập lý do hoàn tiền.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan tt
  WHERE tt.luot_dat_id = p_luot_dat_id;

  SELECT COALESCE(SUM(yc.so_tien), 0)
  INTO v_tong_cho_hoan
  FROM public.yeu_cau_hoan_tien yc
  WHERE yc.luot_dat_id = p_luot_dat_id
    AND yc.trang_thai IN ('cho_duyet', 'da_duyet');

  v_kha_dung_hoan := GREATEST(0, v_tong_thu - v_tong_hoan - v_tong_cho_hoan);

  IF p_so_tien > v_kha_dung_hoan THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'VUOT_SO_DA_THU',
      'thong_bao', format('Số tiền hoàn (%s) vượt quá số tiền còn có thể hoàn (%s).', p_so_tien, v_kha_dung_hoan)
    );
  END IF;

  v_ma_yc := 'HT-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDD') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.yeu_cau_hoan_tien (
    ma_yeu_cau,
    luot_dat_id,
    so_tien,
    ly_do,
    nguon_goc,
    trang_thai,
    nguoi_yeu_cau_id,
    nguoi_yeu_cau_uid
  )
  VALUES (
    v_ma_yc,
    p_luot_dat_id,
    p_so_tien,
    trim(p_ly_do),
    COALESCE(p_nguon_goc, 'dieu_chinh'),
    'cho_duyet',
    v_nv_id,
    v_uid
  )
  RETURNING id INTO v_yc_id;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);

  RETURN jsonb_build_object(
    'ok', true,
    'yeu_cau_id', v_yc_id,
    'ma_yeu_cau', v_ma_yc,
    'trang_thai', 'cho_duyet'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tao_yeu_cau_hoan_tien(uuid, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_yeu_cau_hoan_tien(uuid, integer, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.duyet_yeu_cau_hoan_tien(
  p_yeu_cau_id uuid,
  p_chap_thuan boolean,
  p_ly_do_tu_choi text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_yc public.yeu_cau_hoan_tien%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro = 'chu_trung_tam'
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới có quyền phê duyệt hoàn tiền.');
  END IF;

  SELECT * INTO v_yc FROM public.yeu_cau_hoan_tien WHERE id = p_yeu_cau_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy yêu cầu hoàn tiền.');
  END IF;

  IF v_yc.trang_thai <> 'cho_duyet' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Yêu cầu hoàn tiền không còn ở trạng thái Chờ duyệt.');
  END IF;

  IF p_chap_thuan THEN
    UPDATE public.yeu_cau_hoan_tien
    SET trang_thai = 'da_duyet',
        nguoi_duyet_id = v_nv_id,
        thoi_diem_duyet = now(),
        updated_at = now()
    WHERE id = p_yeu_cau_id;

    RETURN jsonb_build_object('ok', true, 'yeu_cau_id', p_yeu_cau_id, 'trang_thai', 'da_duyet');
  ELSE
    IF NULLIF(trim(COALESCE(p_ly_do_tu_choi, '')), '') IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'THIEU_LY_DO', 'thong_bao', 'Vui lòng nhập lý do từ chối.');
    END IF;

    UPDATE public.yeu_cau_hoan_tien
    SET trang_thai = 'tu_choi',
        nguoi_duyet_id = v_nv_id,
        thoi_diem_duyet = now(),
        ly_do_tu_choi = trim(p_ly_do_tu_choi),
        updated_at = now()
    WHERE id = p_yeu_cau_id;

    PERFORM private.dong_bo_trang_thai_thanh_toan(v_yc.luot_dat_id);
    RETURN jsonb_build_object('ok', true, 'yeu_cau_id', p_yeu_cau_id, 'trang_thai', 'tu_choi');
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.duyet_yeu_cau_hoan_tien(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.duyet_yeu_cau_hoan_tien(uuid, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.xac_nhan_da_hoan_tien(
  p_yeu_cau_id uuid,
  p_chung_tu_xac_nhan text,
  p_phuong_thuc public.phuong_thuc_thanh_toan DEFAULT 'qr_tinh_gia_lap'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_yc public.yeu_cau_hoan_tien%ROWTYPE;
  v_ld public.luot_dat%ROWTYPE;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_ca_id uuid := NULL;
  v_tt_id uuid;
  v_ma_gd text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro = 'chu_trung_tam'
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được xác nhận đã hoàn tiền.');
  END IF;

  IF NULLIF(trim(COALESCE(p_chung_tu_xac_nhan, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'THIEU_CHUNG_TU', 'thong_bao', 'Bắt buộc có mã/chứng từ xác nhận trước khi đánh dấu Đã hoàn.');
  END IF;

  SELECT * INTO v_yc FROM public.yeu_cau_hoan_tien WHERE id = p_yeu_cau_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy yêu cầu hoàn tiền.');
  END IF;

  IF v_yc.trang_thai <> 'da_duyet' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể xác nhận hoàn tiền cho yêu cầu đã được duyệt.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = v_yc.luot_dat_id FOR UPDATE;

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan tt
  WHERE tt.luot_dat_id = v_yc.luot_dat_id;

  IF v_tong_hoan + v_yc.so_tien > v_tong_thu THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VUOT_SO_DA_THU', 'thong_bao', 'Tổng hoàn sẽ vượt quá tổng số tiền đã thu thành công.');
  END IF;

  SELECT cl.id INTO v_ca_id
  FROM public.ca_lam cl
  WHERE cl.nhan_vien_id = v_nv_id AND cl.trang_thai = 'dang_mo'
  LIMIT 1;

  v_ma_gd := 'GD-HOAN-' || v_yc.ma_yeu_cau;

  INSERT INTO public.thanh_toan (
    ma_giao_dich,
    luot_dat_id,
    loai,
    so_tien,
    phuong_thuc,
    ma_tham_chieu,
    trang_thai,
    thu_ngan_id,
    ca_lam_id,
    ghi_chu
  )
  VALUES (
    v_ma_gd,
    v_yc.luot_dat_id,
    'hoan',
    v_yc.so_tien,
    COALESCE(p_phuong_thuc, 'qr_tinh_gia_lap'),
    trim(p_chung_tu_xac_nhan),
    'thanh_cong',
    v_nv_id,
    v_ca_id,
    v_yc.ly_do
  )
  RETURNING id INTO v_tt_id;

  UPDATE public.yeu_cau_hoan_tien
  SET trang_thai = 'da_hoan',
      chung_tu_xac_nhan = trim(p_chung_tu_xac_nhan),
      phuong_thuc_hoan = COALESCE(p_phuong_thuc, 'qr_tinh_gia_lap'),
      thanh_toan_id = v_tt_id,
      thoi_diem_hoan = now(),
      updated_at = now()
  WHERE id = p_yeu_cau_id;

  PERFORM private.dong_bo_trang_thai_thanh_toan(v_yc.luot_dat_id);

  RETURN jsonb_build_object(
    'ok', true,
    'yeu_cau_id', p_yeu_cau_id,
    'thanh_toan_id', v_tt_id,
    'ma_giao_dich', v_ma_gd,
    'trang_thai', 'da_hoan'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.xac_nhan_da_hoan_tien(uuid, text, public.phuong_thuc_thanh_toan) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xac_nhan_da_hoan_tien(uuid, text, public.phuong_thuc_thanh_toan) TO authenticated;

-- 7. Bán F&B và phụ kiện gắn vào hóa đơn lượt đặt (E1, T8)
CREATE OR REPLACE FUNCTION public.ban_hang_gan_luot_dat(
  p_luot_dat_id uuid,
  p_hang_hoa_id uuid,
  p_so_luong integer,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_ld public.luot_dat%ROWTYPE;
  v_hh public.hang_hoa_dung_cu%ROWTYPE;
  v_phieu_id uuid;
  v_ma_phieu text;
  v_ct_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền bán hàng hóa.');
  END IF;

  IF p_so_luong IS NULL OR p_so_luong <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số lượng bán phải lớn hơn 0.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.trang_thai IN ('da_huy', 'het_han', 'vang_mat') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Không thể thêm dịch vụ cho lượt đặt đã hủy/hết hạn/vắng mặt.');
  END IF;

  SELECT * INTO v_hh FROM public.hang_hoa_dung_cu WHERE id = p_hang_hoa_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_HANG', 'thong_bao', 'Không tìm thấy mặt hàng.');
  END IF;

  IF v_hh.loai <> 'ban_dut' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'LOAI_HANG_KHONG_HOP_LE', 'thong_bao', 'Mặt hàng này là dụng cụ cho thuê, không phải hàng bán đứt.');
  END IF;

  IF v_hh.so_luong_kha_dung < p_so_luong OR v_hh.ton_kho < p_so_luong THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_DU_TON', 'thong_bao', format('Mặt hàng "%s" chỉ còn %s khả dụng.', v_hh.ten_hang, v_hh.so_luong_kha_dung));
  END IF;

  UPDATE public.hang_hoa_dung_cu
  SET ton_kho = ton_kho - p_so_luong,
      so_luong_kha_dung = so_luong_kha_dung - p_so_luong,
      updated_at = now()
  WHERE id = p_hang_hoa_id;

  v_ma_phieu := 'XK-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.phieu_kho (ma_phieu, loai_phieu, luot_dat_id, nhan_vien_id, ghi_chu)
  VALUES (v_ma_phieu, 'xuat', p_luot_dat_id, v_nv_id, COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Bán F&B/phụ kiện cho lượt ' || v_ld.ma_dat))
  RETURNING id INTO v_phieu_id;

  INSERT INTO public.chi_tiet_phieu_kho (phieu_kho_id, hang_hoa_id, so_luong, don_gia)
  VALUES (v_phieu_id, p_hang_hoa_id, p_so_luong, v_hh.gia_ban);

  INSERT INTO public.chi_tiet_hoa_don (
    luot_dat_id, loai, hang_hoa_id, phieu_kho_id, ten_muc, so_luong, don_gia, nhan_vien_id, ghi_chu
  )
  VALUES (
    p_luot_dat_id, 'fb', p_hang_hoa_id, v_phieu_id, v_hh.ten_hang, p_so_luong, v_hh.gia_ban, v_nv_id, NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  RETURNING id INTO v_ct_id;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'chi_tiet_id', v_ct_id,
    'phieu_kho_id', v_phieu_id,
    'ma_phieu', v_ma_phieu,
    'tong_du_kien', v_ld.tong_du_kien,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ban_hang_gan_luot_dat(uuid, uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ban_hang_gan_luot_dat(uuid, uuid, integer, text) TO authenticated;

-- 8. Cho thuê & nhận trả dụng cụ (E2, T8)
CREATE OR REPLACE FUNCTION public.cho_thue_dung_cu(
  p_luot_dat_id uuid,
  p_hang_hoa_id uuid,
  p_so_luong integer,
  p_tien_coc_dung_cu integer DEFAULT NULL,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_ld public.luot_dat%ROWTYPE;
  v_hh public.hang_hoa_dung_cu%ROWTYPE;
  v_coc_moi_cai integer;
  v_tong_coc integer;
  v_phieu_kho_id uuid;
  v_ma_phieu text;
  v_ct_id uuid;
  v_phieu_thue_id uuid;
  v_ma_phieu_thue text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền cho thuê dụng cụ.');
  END IF;

  IF p_so_luong IS NULL OR p_so_luong <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số lượng thuê phải lớn hơn 0.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.trang_thai IN ('da_huy', 'het_han', 'vang_mat') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Không thể cho thuê dụng cụ cho lượt đặt đã hủy/hết hạn/vắng mặt.');
  END IF;

  SELECT * INTO v_hh FROM public.hang_hoa_dung_cu WHERE id = p_hang_hoa_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_HANG', 'thong_bao', 'Không tìm thấy dụng cụ.');
  END IF;

  IF v_hh.loai <> 'cho_thue' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'LOAI_HANG_KHONG_HOP_LE', 'thong_bao', 'Mặt hàng này là hàng bán đứt, không cho thuê.');
  END IF;

  IF v_hh.so_luong_kha_dung < p_so_luong THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_DU_KHA_DUNG', 'thong_bao', format('Dụng cụ "%s" chỉ còn %s sẵn sàng.', v_hh.ten_hang, v_hh.so_luong_kha_dung));
  END IF;

  v_coc_moi_cai := COALESCE(p_tien_coc_dung_cu, v_hh.tien_coc_mac_dinh);
  IF v_coc_moi_cai < 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Tiền cọc dụng cụ không được âm.');
  END IF;
  v_tong_coc := v_coc_moi_cai * p_so_luong;

  UPDATE public.hang_hoa_dung_cu
  SET so_luong_kha_dung = so_luong_kha_dung - p_so_luong,
      tinh_trang = CASE WHEN so_luong_kha_dung - p_so_luong = 0 THEN 'dang_thue'::public.tinh_trang_dung_cu ELSE tinh_trang END,
      updated_at = now()
  WHERE id = p_hang_hoa_id;

  v_ma_phieu := 'CT-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.phieu_kho (ma_phieu, loai_phieu, luot_dat_id, nhan_vien_id, ghi_chu)
  VALUES (v_ma_phieu, 'cho_thue', p_luot_dat_id, v_nv_id, COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Cho thuê dụng cụ lượt ' || v_ld.ma_dat))
  RETURNING id INTO v_phieu_kho_id;

  INSERT INTO public.chi_tiet_phieu_kho (phieu_kho_id, hang_hoa_id, so_luong, don_gia)
  VALUES (v_phieu_kho_id, p_hang_hoa_id, p_so_luong, v_hh.gia_thue);

  INSERT INTO public.chi_tiet_hoa_don (
    luot_dat_id, loai, hang_hoa_id, phieu_kho_id, ten_muc, so_luong, don_gia, nhan_vien_id, ghi_chu
  )
  VALUES (
    p_luot_dat_id, 'thue_dung_cu', p_hang_hoa_id, v_phieu_kho_id, v_hh.ten_hang, p_so_luong, v_hh.gia_thue, v_nv_id, NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  RETURNING id INTO v_ct_id;

  v_ma_phieu_thue := 'TD-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.phieu_thue_dung_cu (
    ma_phieu_thue, luot_dat_id, hang_hoa_id, so_luong, don_gia_thue, tien_coc_dung_cu,
    trang_thai, phieu_kho_thue_id, chi_tiet_hoa_don_id, nhan_vien_cho_thue_id, ghi_chu
  )
  VALUES (
    v_ma_phieu_thue, p_luot_dat_id, p_hang_hoa_id, p_so_luong, v_hh.gia_thue, v_tong_coc,
    'dang_thue', v_phieu_kho_id, v_ct_id, v_nv_id, NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  RETURNING id INTO v_phieu_thue_id;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'phieu_thue_id', v_phieu_thue_id,
    'ma_phieu_thue', v_ma_phieu_thue,
    'tien_coc_dung_cu', v_tong_coc,
    'tong_du_kien', v_ld.tong_du_kien,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cho_thue_dung_cu(uuid, uuid, integer, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cho_thue_dung_cu(uuid, uuid, integer, integer, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.nhan_tra_dung_cu(
  p_phieu_thue_id uuid,
  p_tinh_trang_tra public.trang_thai_thue_dung_cu DEFAULT 'da_tra',
  p_hoan_coc boolean DEFAULT true,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_pt public.phieu_thue_dung_cu%ROWTYPE;
  v_hh public.hang_hoa_dung_cu%ROWTYPE;
  v_phieu_kho_id uuid;
  v_ma_phieu text;
  v_loai_phieu public.loai_phieu_kho;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền nhận trả dụng cụ.');
  END IF;

  IF p_tinh_trang_tra = 'dang_thue' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Tình trạng trả không hợp lệ.');
  END IF;

  SELECT * INTO v_pt FROM public.phieu_thue_dung_cu WHERE id = p_phieu_thue_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy phiếu thuê dụng cụ.');
  END IF;

  IF v_pt.trang_thai <> 'dang_thue' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_NHAN_TRA_TRUOC_DO', 'thong_bao', 'Phiếu thuê dụng cụ này đã được xử lý trả trước đó.');
  END IF;

  SELECT * INTO v_hh FROM public.hang_hoa_dung_cu WHERE id = v_pt.hang_hoa_id FOR UPDATE;

  IF p_tinh_trang_tra = 'da_tra' THEN
    v_loai_phieu := 'tra';
    UPDATE public.hang_hoa_dung_cu
    SET so_luong_kha_dung = LEAST(ton_kho, so_luong_kha_dung + v_pt.so_luong),
        tinh_trang = 'san_sang',
        updated_at = now()
    WHERE id = v_pt.hang_hoa_id;
  ELSE
    v_loai_phieu := 'bao_hong';
    UPDATE public.hang_hoa_dung_cu
    SET ton_kho = GREATEST(0, ton_kho - v_pt.so_luong),
        so_luong_kha_dung = LEAST(GREATEST(0, ton_kho - v_pt.so_luong), so_luong_kha_dung),
        tinh_trang = CASE WHEN GREATEST(0, ton_kho - v_pt.so_luong) = 0 THEN 'hu_hong_mat'::public.tinh_trang_dung_cu ELSE tinh_trang END,
        updated_at = now()
    WHERE id = v_pt.hang_hoa_id;
  END IF;

  v_ma_phieu := 'TR-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.phieu_kho (ma_phieu, loai_phieu, luot_dat_id, nhan_vien_id, ghi_chu)
  VALUES (v_ma_phieu, v_loai_phieu, v_pt.luot_dat_id, v_nv_id, COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Nhận trả dụng cụ ' || v_pt.ma_phieu_thue))
  RETURNING id INTO v_phieu_kho_id;

  INSERT INTO public.chi_tiet_phieu_kho (phieu_kho_id, hang_hoa_id, so_luong, don_gia)
  VALUES (v_phieu_kho_id, v_pt.hang_hoa_id, v_pt.so_luong, v_pt.don_gia_thue);

  UPDATE public.phieu_thue_dung_cu
  SET trang_thai = p_tinh_trang_tra,
      phieu_kho_tra_id = v_phieu_kho_id,
      nhan_vien_nhan_tra_id = v_nv_id,
      thoi_diem_tra = now(),
      da_hoan_coc_dung_cu = COALESCE(p_hoan_coc, true),
      ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
      updated_at = now()
  WHERE id = p_phieu_thue_id;

  RETURN jsonb_build_object(
    'ok', true,
    'phieu_thue_id', p_phieu_thue_id,
    'trang_thai', p_tinh_trang_tra,
    'phieu_kho_tra_id', v_phieu_kho_id,
    'da_hoan_coc_dung_cu', COALESCE(p_hoan_coc, true)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.nhan_tra_dung_cu(uuid, public.trang_thai_thue_dung_cu, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nhan_tra_dung_cu(uuid, public.trang_thai_thue_dung_cu, boolean, text) TO authenticated;

-- 9. Lập phiếu nhập / xuất / báo hỏng kho (E3)
CREATE OR REPLACE FUNCTION public.lap_phieu_kho(
  p_loai_phieu public.loai_phieu_kho,
  p_cac_dong jsonb,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_phieu_id uuid;
  v_ma_phieu text;
  v_rec record;
  v_hh public.hang_hoa_dung_cu%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Quản lý vật tư hoặc Chủ trung tâm mới được lập phiếu kho.');
  END IF;

  IF p_loai_phieu NOT IN ('nhap', 'xuat', 'bao_hong') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'LOAI_PHIEU_KHONG_HOP_LE', 'thong_bao', 'Loại phiếu kho phải là Nhập, Xuất hoặc Báo hỏng.');
  END IF;

  IF p_cac_dong IS NULL OR jsonb_typeof(p_cac_dong) <> 'array' OR jsonb_array_length(p_cac_dong) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Phiếu kho phải có ít nhất một mặt hàng.');
  END IF;

  v_ma_phieu := CASE p_loai_phieu
    WHEN 'nhap' THEN 'NK-'
    WHEN 'xuat' THEN 'XK-'
    ELSE 'BH-'
  END || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.phieu_kho (ma_phieu, loai_phieu, nhan_vien_id, ghi_chu)
  VALUES (v_ma_phieu, p_loai_phieu, v_nv_id, NULLIF(trim(COALESCE(p_ghi_chu, '')), ''))
  RETURNING id INTO v_phieu_id;

  FOR v_rec IN
    SELECT
      (item ->> 'hang_hoa_id')::uuid AS hang_hoa_id,
      (item ->> 'so_luong')::integer AS so_luong,
      COALESCE((item ->> 'don_gia')::integer, 0) AS don_gia
    FROM jsonb_array_elements(p_cac_dong) AS item
    ORDER BY (item ->> 'hang_hoa_id')::uuid
  LOOP
    IF v_rec.so_luong IS NULL OR v_rec.so_luong <= 0 THEN
      RAISE EXCEPTION 'Số lượng mặt hàng phải lớn hơn 0.';
    END IF;
    IF v_rec.don_gia < 0 THEN
      RAISE EXCEPTION 'Đơn giá mặt hàng không được âm.';
    END IF;

    SELECT * INTO v_hh FROM public.hang_hoa_dung_cu WHERE id = v_rec.hang_hoa_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Không tìm thấy mặt hàng trong kho.';
    END IF;

    IF p_loai_phieu = 'nhap' THEN
      UPDATE public.hang_hoa_dung_cu
      SET ton_kho = ton_kho + v_rec.so_luong,
          so_luong_kha_dung = so_luong_kha_dung + v_rec.so_luong,
          tinh_trang = 'san_sang',
          updated_at = now()
      WHERE id = v_rec.hang_hoa_id;
    ELSIF p_loai_phieu = 'xuat' THEN
      IF v_hh.so_luong_kha_dung < v_rec.so_luong OR v_hh.ton_kho < v_rec.so_luong THEN
        RAISE EXCEPTION 'Mặt hàng "%" không đủ tồn khả dụng để xuất kho.', v_hh.ten_hang;
      END IF;
      UPDATE public.hang_hoa_dung_cu
      SET ton_kho = ton_kho - v_rec.so_luong,
          so_luong_kha_dung = so_luong_kha_dung - v_rec.so_luong,
          updated_at = now()
      WHERE id = v_rec.hang_hoa_id;
    ELSE
      IF v_hh.ton_kho < v_rec.so_luong THEN
        RAISE EXCEPTION 'Số lượng báo hỏng của "%" vượt quá tồn kho.', v_hh.ten_hang;
      END IF;
      UPDATE public.hang_hoa_dung_cu
      SET ton_kho = ton_kho - v_rec.so_luong,
          so_luong_kha_dung = LEAST(so_luong_kha_dung, ton_kho - v_rec.so_luong),
          updated_at = now()
      WHERE id = v_rec.hang_hoa_id;
    END IF;

    INSERT INTO public.chi_tiet_phieu_kho (phieu_kho_id, hang_hoa_id, so_luong, don_gia)
    VALUES (v_phieu_id, v_rec.hang_hoa_id, v_rec.so_luong, v_rec.don_gia);
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'phieu_kho_id', v_phieu_id,
    'ma_phieu', v_ma_phieu,
    'loai_phieu', p_loai_phieu
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'LOI_PHIEU_KHO', 'thong_bao', SQLERRM);
END;
$$;

REVOKE ALL ON FUNCTION public.lap_phieu_kho(public.loai_phieu_kho, jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lap_phieu_kho(public.loai_phieu_kho, jsonb, text) TO authenticated;

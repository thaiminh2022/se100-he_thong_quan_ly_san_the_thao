-- R11 P1 (tiếp theo): chốt ca trừ tiền hoàn trong ca theo kênh (D5, T11).
-- Bản cũ tính tiền mặt dự kiến = đầu ca + thu tiền mặt, bỏ qua tiền mặt đã hoàn cho khách trong ca,
-- nên mọi ca có hoàn tiền mặt đều báo thiếu đúng bằng số đã hoàn.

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
  v_hoan_tien_mat integer := 0;
  v_hoan_pos integer := 0;
  v_hoan_qr integer := 0;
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
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong' AND tt.phuong_thuc = 'tien_mat'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong' AND tt.phuong_thuc = 'pos_gia_lap'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong' AND tt.phuong_thuc = 'qr_tinh_gia_lap'), 0)
  INTO v_dk_tien_mat, v_dk_pos, v_dk_qr, v_dk_online, v_dk_hoan, v_hoan_tien_mat, v_hoan_pos, v_hoan_qr
  FROM public.thanh_toan tt
  WHERE tt.ca_lam_id = p_ca_lam_id;

  -- Tiền hoàn trong ca đi ra qua đúng kênh: trừ khi tính chênh lệch (du_kien_* vẫn lưu số thu gộp).
  v_cl_tien_mat := p_thuc_te_tien_mat - (v_ca.tien_mat_dau_ca + v_dk_tien_mat - v_hoan_tien_mat);
  v_cl_pos := p_thuc_te_pos - (v_dk_pos - v_hoan_pos);
  v_cl_qr := p_thuc_te_qr - (v_dk_qr - v_hoan_qr);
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

-- R11 P1: voucher (F2) và giảm giá tay (D3) không áp trên lượt da_huy / het_han / vang_mat.
CREATE OR REPLACE FUNCTION public.ap_dung_voucher_hoa_don(
  p_luot_dat_id uuid,
  p_ma_voucher text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_ma text := upper(trim(COALESCE(p_ma_voucher, '')));
  v_ld public.luot_dat%ROWTYPE;
  v_kh public.khach_hang%ROWTYPE;
  v_v public.voucher%ROWTYPE;
  v_hom_nay date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_tong_truoc_giam integer := 0;
  v_so_tien_giam integer := 0;
  v_ct_id uuid;
  v_thu_tu_hang_kh integer := 0;
  v_thu_tu_hang_yc integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được áp dụng voucher vào hóa đơn.');
  END IF;

  IF v_ma = '' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập mã voucher.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  -- R11: không áp giảm giá/voucher trên lượt đã kết thúc không thu tiền sân (tránh đốt lượt voucher).
  IF v_ld.trang_thai IN ('da_huy', 'het_han', 'vang_mat') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Không thể áp dụng giảm giá cho lượt đặt đã hủy, hết hạn hoặc vắng mặt.');
  END IF;

  SELECT * INTO v_kh FROM public.khach_hang WHERE id = v_ld.khach_hang_id;

  SELECT * INTO v_v FROM public.voucher WHERE upper(ma_voucher) = v_ma FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_VOUCHER', 'thong_bao', 'Mã voucher không tồn tại.');
  END IF;

  IF v_v.trang_thai <> 'da_duyet' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_CHUA_DUYET', 'thong_bao', 'Voucher chưa được Chủ trung tâm phê duyệt hoặc đang tạm dừng.');
  END IF;

  IF v_hom_nay < v_v.hieu_luc_tu OR (v_v.het_han_tu IS NOT NULL AND v_hom_nay >= v_v.het_han_tu) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_HET_HAN', 'thong_bao', 'Voucher đã hết hạn hoặc chưa đến ngày hiệu lực.');
  END IF;

  IF v_v.so_luot_toi_da IS NOT NULL AND v_v.da_dung >= v_v.so_luot_toi_da THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_HET_LUOT', 'thong_bao', 'Voucher đã hết lượt sử dụng.');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.luot_dung_voucher ldv
    WHERE ldv.voucher_id = v_v.id AND ldv.luot_dat_id = p_luot_dat_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_DA_DUNG', 'thong_bao', 'Voucher này đã được áp dụng cho lượt đặt hiện tại.');
  END IF;

  v_thu_tu_hang_kh := CASE v_kh.hang_hoi_vien WHEN 'vang' THEN 3 WHEN 'bac' THEN 2 WHEN 'dong' THEN 1 ELSE 0 END;
  v_thu_tu_hang_yc := CASE v_v.hang_toi_thieu WHEN 'vang' THEN 3 WHEN 'bac' THEN 2 WHEN 'dong' THEN 1 ELSE 0 END;
  IF v_thu_tu_hang_kh < v_thu_tu_hang_yc THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_DU_HANG_HOI_VIEN', 'thong_bao', 'Hạng hội viên của khách hàng chưa đủ điều kiện áp dụng voucher này.');
  END IF;

  SELECT v_ld.tien_san + COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai IN ('fb', 'thue_dung_cu', 'phi_phat_sinh')), 0)
  INTO v_tong_truoc_giam
  FROM public.chi_tiet_hoa_don ct
  WHERE ct.luot_dat_id = p_luot_dat_id;

  IF v_tong_truoc_giam < v_v.don_toi_thieu THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DAT_DON_TOI_THIEU', 'thong_bao', format('Hóa đơn cần tối thiểu %s đ để áp dụng voucher.', v_v.don_toi_thieu));
  END IF;

  IF v_v.loai_giam = 'phan_tram' THEN
    v_so_tien_giam := round((v_tong_truoc_giam::numeric * v_v.gia_tri) / 100.0)::integer;
    IF v_v.giam_toi_da IS NOT NULL THEN
      v_so_tien_giam := LEAST(v_so_tien_giam, v_v.giam_toi_da);
    END IF;
  ELSE
    v_so_tien_giam := v_v.gia_tri;
  END IF;

  v_so_tien_giam := LEAST(v_so_tien_giam, v_tong_truoc_giam);
  IF v_so_tien_giam <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số tiền giảm của voucher bằng 0.');
  END IF;

  INSERT INTO public.chi_tiet_hoa_don (
    luot_dat_id, loai, ten_muc, so_luong, don_gia, ma_giam_gia, nhan_vien_id, ghi_chu
  )
  VALUES (
    p_luot_dat_id, 'giam_gia', 'Voucher ' || v_v.ma_voucher || ' - ' || v_v.ten_chuong_trinh,
    1, v_so_tien_giam, v_v.ma_voucher, v_nv_id, 'Áp dụng voucher đã duyệt'
  )
  RETURNING id INTO v_ct_id;

  INSERT INTO public.luot_dung_voucher (
    voucher_id, luot_dat_id, khach_hang_id, so_tien_giam, chi_tiet_hoa_don_id
  )
  VALUES (
    v_v.id, p_luot_dat_id, v_ld.khach_hang_id, v_so_tien_giam, v_ct_id
  );

  UPDATE public.voucher
  SET da_dung = da_dung + 1,
      updated_at = now()
  WHERE id = v_v.id;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'ma_voucher', v_v.ma_voucher,
    'so_tien_giam', v_so_tien_giam,
    'tong_du_kien', v_ld.tong_du_kien,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ap_dung_voucher_hoa_don(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ap_dung_voucher_hoa_don(uuid, text) TO authenticated;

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

  -- R11: không áp giảm giá/voucher trên lượt đã kết thúc không thu tiền sân (tránh đốt lượt voucher).
  IF v_ld.trang_thai IN ('da_huy', 'het_han', 'vang_mat') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Không thể áp dụng giảm giá cho lượt đặt đã hủy, hết hạn hoặc vắng mặt.');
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

-- R11 P1: tác vụ hẹn giờ đồng bộ trạng thái thanh toán sau khi đổi trạng thái lượt (mục 6.4).
-- Bản cũ bỏ qua private.dong_bo_trang_thai_thanh_toan: giữ chỗ hết hạn đã trả một phần vẫn
-- 'thu_mot_phan', vắng mặt đã trả đủ vẫn 'da_thu_du' thay vì 'cho_hoan' phần vượt phí.
CREATE OR REPLACE FUNCTION public.xu_ly_het_han_giu_cho()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
  v_so_luong integer := 0;
BEGIN
  PERFORM set_config('app.actor_override', 'he_thong_cron', true);

  FOR v_id IN
    SELECT ld.id
    FROM public.luot_dat ld
    WHERE ld.trang_thai = 'cho_coc'
      AND ld.het_han_giu_cho IS NOT NULL
      AND ld.het_han_giu_cho <= now()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.luot_dat
    SET trang_thai = 'het_han',
        updated_at = now()
    WHERE id = v_id;

    PERFORM private.dong_bo_trang_thai_thanh_toan(v_id);
    v_so_luong := v_so_luong + 1;
  END LOOP;

  PERFORM set_config('app.actor_override', '', true);

  RETURN jsonb_build_object('ok', true, 'so_luot_het_han', v_so_luong);
END;
$$;

REVOKE ALL ON FUNCTION public.xu_ly_het_han_giu_cho() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.xu_ly_het_han_giu_cho() TO service_role;

CREATE OR REPLACE FUNCTION public.xu_ly_vang_mat_tu_dong()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tre_check_in_phut integer := 15;
  v_rec record;
  v_so_luong integer := 0;
BEGIN
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'tre_check_in_phut'), 15)
  INTO v_tre_check_in_phut;

  PERFORM set_config('app.actor_override', 'he_thong_cron', true);

  FOR v_rec IN
    SELECT ld.id, ld.khach_hang_id, ld.tien_coc_yeu_cau, ld.da_ghi_diem_phat_no_show
    FROM public.luot_dat ld
    WHERE ld.trang_thai = 'da_xac_nhan'
      AND ld.bat_dau + make_interval(mins => v_tre_check_in_phut) <= now()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.luot_dat
    SET trang_thai = 'vang_mat',
        phi_huy = v_rec.tien_coc_yeu_cau,
        da_ghi_diem_phat_no_show = true,
        updated_at = now()
    WHERE id = v_rec.id;

    IF v_rec.da_ghi_diem_phat_no_show = false THEN
      UPDATE public.khach_hang
      SET diem_phat_no_show = diem_phat_no_show + 1,
          updated_at = now()
      WHERE id = v_rec.khach_hang_id;
    END IF;

    PERFORM private.dong_bo_trang_thai_thanh_toan(v_rec.id);
    v_so_luong := v_so_luong + 1;
  END LOOP;

  PERFORM set_config('app.actor_override', '', true);

  RETURN jsonb_build_object('ok', true, 'so_luot_vang_mat', v_so_luong);
END;
$$;

REVOKE ALL ON FUNCTION public.xu_ly_vang_mat_tu_dong() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.xu_ly_vang_mat_tu_dong() TO service_role;

-- R11 P1: hủy chuỗi lịch lặp lại (C7) đồng bộ trạng thái thanh toán từng lượt bị hủy.
-- Bản cũ cập nhật thô 'da_huy' nên tuần đã trả trước vẫn 'da_thu_du' và không vào hàng đợi hoàn.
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
  v_id uuid;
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

  FOR v_id IN
    SELECT ld.id
    FROM public.luot_dat ld
    WHERE ld.lich_lap_lai_id = p_lich_lap_lai_id
      AND ld.trang_thai IN ('cho_coc', 'da_xac_nhan')
      AND ld.bat_dau > now()
    FOR UPDATE
  LOOP
    UPDATE public.luot_dat
    SET trang_thai = 'da_huy',
        ly_do_huy = COALESCE(NULLIF(trim(COALESCE(p_ly_do, '')), ''), 'Hủy chuỗi lịch lặp lại'),
        updated_at = now()
    WHERE id = v_id;

    -- Tuần đã trả trước chuyển 'cho_hoan' để vào hàng đợi hoàn tiền (mục 6.4).
    PERFORM private.dong_bo_trang_thai_thanh_toan(v_id);
    v_so_luot_huy := v_so_luot_huy + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'lich_lap_lai_id', p_lich_lap_lai_id, 'so_luot_da_huy', v_so_luot_huy);
END;
$$;

REVOKE ALL ON FUNCTION public.huy_chuoi_lich_lap_lai(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.huy_chuoi_lich_lap_lai(uuid, text) TO authenticated;

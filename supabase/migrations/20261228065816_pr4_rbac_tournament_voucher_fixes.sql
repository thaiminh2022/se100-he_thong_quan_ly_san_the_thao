-- PR 4: Sửa lỗi RBAC kho vật tư, kiểm tra đầy đủ cho lịch giải đấu & bảo trì,
-- và nâng cấp voucher linh hoạt (checklist đối tượng/hạng áp dụng gồm khách vãng lai, chặn giam_toi_da <= 0).

-- 1. RBAC Kho vật tư: chỉ Chủ trung tâm được duyệt/từ chối yêu cầu bổ sung kho;
--    Quản lý vật tư chỉ tạo yêu cầu và xác nhận đã nhập kho sau khi đã duyệt.
CREATE OR REPLACE FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(
  p_yeu_cau_id uuid,
  p_trang_thai text,
  p_phieu_kho_id uuid DEFAULT NULL,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv public.nhan_vien%ROWTYPE;
  v_yc public.yeu_cau_bo_sung_kho%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'quan_ly_vat_tu')
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền cập nhật yêu cầu bổ sung kho.');
  END IF;

  IF p_trang_thai NOT IN ('da_duyet', 'da_nhap_kho', 'tu_choi') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Trạng thái yêu cầu bổ sung không hợp lệ.');
  END IF;

  IF p_trang_thai IN ('da_duyet', 'tu_choi') AND v_nv.vai_tro <> 'chu_trung_tam' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_CO_QUYEN',
      'thong_bao', 'Chỉ Chủ trung tâm mới được phê duyệt hoặc từ chối yêu cầu bổ sung kho.'
    );
  END IF;

  SELECT * INTO v_yc
  FROM public.yeu_cau_bo_sung_kho
  WHERE id = p_yeu_cau_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy yêu cầu bổ sung kho.');
  END IF;

  IF p_trang_thai IN ('da_duyet', 'tu_choi') AND v_yc.trang_thai <> 'cho_duyet' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'TRANG_THAI_KHONG_HOP_LE',
      'thong_bao', 'Chỉ có thể duyệt hoặc từ chối yêu cầu đang ở trạng thái Chờ duyệt.'
    );
  END IF;

  IF p_trang_thai = 'da_nhap_kho' AND v_yc.trang_thai <> 'da_duyet' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'TRANG_THAI_KHONG_HOP_LE',
      'thong_bao', 'Yêu cầu bổ sung kho cần được Chủ trung tâm duyệt trước khi xác nhận đã nhập kho.'
    );
  END IF;

  UPDATE public.yeu_cau_bo_sung_kho
  SET trang_thai = p_trang_thai,
      phieu_kho_id = COALESCE(p_phieu_kho_id, phieu_kho_id),
      ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
      updated_at = now()
  WHERE id = p_yeu_cau_id;

  RETURN jsonb_build_object('ok', true, 'yeu_cau_id', p_yeu_cau_id, 'trang_thai', p_trang_thai);
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(uuid, text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(uuid, text, uuid, text) TO authenticated;

-- 2. Gán lịch sân giải đấu: kiểm tra sân bảo trì, khớp môn, giờ mở cửa và không ở quá khứ.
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
  v_giai public.giai_dau%ROWTYPE;
  v_san public.san%ROWTYPE;
  v_bat_dau_local timestamp;
  v_ket_thuc_local timestamp;
  v_ngay_choi date;
  v_thu integer;
  v_tu_phut integer;
  v_den_phut integer;
  v_gio_mo public.gio_mo_cua%ROWTYPE;
  v_lich_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được gán lịch sân giải đấu.');
  END IF;

  IF p_giai_dau_id IS NULL OR p_san_id IS NULL OR p_bat_dau IS NULL OR p_ket_thuc IS NULL
     OR p_bat_dau >= p_ket_thuc OR NULLIF(trim(COALESCE(p_ten_tran_dau, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thông tin lịch thi đấu không hợp lệ.');
  END IF;

  IF p_bat_dau <= now() THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'THOI_GIAN_QUA_KHU', 'thong_bao', 'Không thể gán lịch thi đấu vào thời điểm đã qua.');
  END IF;

  SELECT * INTO v_giai FROM public.giai_dau WHERE id = p_giai_dau_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy giải đấu.');
  END IF;

  SELECT * INTO v_san FROM public.san WHERE id = p_san_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy sân được chọn.');
  END IF;

  IF v_san.trang_thai = 'bao_tri' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'SAN_BAO_TRI', 'thong_bao', 'Sân đang ở trạng thái bảo trì, không thể gán lịch giải đấu.');
  END IF;

  IF v_giai.loai_mon <> v_san.loai_mon THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'SAI_BO_MON', 'thong_bao', 'Sân được chọn không cùng bộ môn với giải đấu.');
  END IF;

  v_bat_dau_local := p_bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_ket_thuc_local := p_ket_thuc AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_ngay_choi := v_bat_dau_local::date;

  IF v_ket_thuc_local::date <> v_ngay_choi THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'NGOAI_GIO_MO_CUA', 'thong_bao', 'Lịch thi đấu giải phải nằm trong cùng một ngày mở cửa.');
  END IF;

  v_tu_phut := (extract(hour FROM v_bat_dau_local)::integer * 60) + extract(minute FROM v_bat_dau_local)::integer;
  v_den_phut := (extract(hour FROM v_ket_thuc_local)::integer * 60) + extract(minute FROM v_ket_thuc_local)::integer;
  v_thu := extract(dow FROM v_bat_dau_local)::integer;

  SELECT *
  INTO v_gio_mo
  FROM public.gio_mo_cua g
  WHERE g.thu_trong_tuan = v_thu
    AND g.hieu_luc_tu <= v_ngay_choi
    AND (g.het_han_tu IS NULL OR v_ngay_choi < g.het_han_tu)
    AND g.dang_mo_cua = true
  LIMIT 1;

  IF NOT FOUND OR v_tu_phut < v_gio_mo.gio_mo_phut OR v_den_phut > v_gio_mo.gio_dong_phut THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'NGOAI_GIO_MO_CUA', 'thong_bao', 'Khung giờ thi đấu giải nằm ngoài giờ mở cửa của trung tâm.');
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

-- 3. Tạo lịch bảo trì: chặn tạo lịch có thời gian kết thúc trong quá khứ.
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

  IF p_ket_thuc <= now() THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'THOI_GIAN_QUA_KHU', 'thong_bao', 'Không thể tạo lịch bảo trì trong quá khứ.');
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

-- 4. Voucher linh hoạt: bổ sung cột hang_ap_dung text[] (gồm khach_vang_lai, thuong, dong, bac, vang)
--    và chặn lưu giam_toi_da <= 0.
ALTER TABLE public.voucher
  ADD COLUMN IF NOT EXISTS hang_ap_dung text[];

ALTER TABLE public.voucher
  DROP CONSTRAINT IF EXISTS voucher_hang_ap_dung_hop_le;

ALTER TABLE public.voucher
  ADD CONSTRAINT voucher_hang_ap_dung_hop_le
  CHECK (
    hang_ap_dung IS NULL OR (
      cardinality(hang_ap_dung) > 0
      AND hang_ap_dung <@ ARRAY['khach_vang_lai', 'thuong', 'dong', 'bac', 'vang']::text[]
    )
  );

DROP FUNCTION IF EXISTS public.tao_voucher(text, text, text, integer, integer, integer, public.hang_hoi_vien, integer, date, date);

CREATE OR REPLACE FUNCTION public.tao_voucher(
  p_ma_voucher text,
  p_ten_chuong_trinh text,
  p_loai_giam text,
  p_gia_tri integer,
  p_giam_toi_da integer DEFAULT NULL,
  p_don_toi_thieu integer DEFAULT 0,
  p_hang_toi_thieu public.hang_hoi_vien DEFAULT 'thuong',
  p_so_luot_toi_da integer DEFAULT NULL,
  p_hieu_luc_tu date DEFAULT CURRENT_DATE,
  p_het_han_tu date DEFAULT NULL,
  p_hang_ap_dung text[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv public.nhan_vien%ROWTYPE;
  v_ma text := upper(trim(COALESCE(p_ma_voucher, '')));
  v_v_id uuid;
  v_trang_thai text := 'cho_duyet';
  v_giam_toi_da integer;
  v_hang_ap_dung text[];
  v_hang_toi_thieu public.hang_hoi_vien := COALESCE(p_hang_toi_thieu, 'thuong');
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền tạo voucher.');
  END IF;

  IF v_ma = '' OR NULLIF(trim(COALESCE(p_ten_chuong_trinh, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập mã và tên chương trình voucher.');
  END IF;

  IF p_loai_giam = 'phan_tram' THEN
    IF p_giam_toi_da IS NOT NULL AND p_giam_toi_da <= 0 THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Mức giảm tối đa phải lớn hơn 0 (hoặc bỏ tick giới hạn).');
    END IF;
    v_giam_toi_da := p_giam_toi_da;
  ELSE
    v_giam_toi_da := NULL;
  END IF;

  IF p_so_luot_toi_da IS NOT NULL AND p_so_luot_toi_da <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số lượt sử dụng tối đa phải lớn hơn 0.');
  END IF;

  IF p_hang_ap_dung IS NOT NULL THEN
    SELECT array_agg(DISTINCT elem)
    INTO v_hang_ap_dung
    FROM unnest(p_hang_ap_dung) AS elem;

    IF v_hang_ap_dung IS NULL OR cardinality(v_hang_ap_dung) = 0
       OR NOT (v_hang_ap_dung <@ ARRAY['khach_vang_lai', 'thuong', 'dong', 'bac', 'vang']::text[]) THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng chọn ít nhất một đối tượng áp dụng hợp lệ.');
    END IF;

    IF 'thuong' = ANY(v_hang_ap_dung) OR 'khach_vang_lai' = ANY(v_hang_ap_dung) THEN
      v_hang_toi_thieu := 'thuong';
    ELSIF 'dong' = ANY(v_hang_ap_dung) THEN
      v_hang_toi_thieu := 'dong';
    ELSIF 'bac' = ANY(v_hang_ap_dung) THEN
      v_hang_toi_thieu := 'bac';
    ELSE
      v_hang_toi_thieu := 'vang';
    END IF;
  END IF;

  IF v_nv.vai_tro = 'chu_trung_tam' THEN
    v_trang_thai := 'da_duyet';
  END IF;

  INSERT INTO public.voucher (
    ma_voucher, ten_chuong_trinh, loai_giam, gia_tri, giam_toi_da,
    don_toi_thieu, hang_toi_thieu, hang_ap_dung, so_luot_toi_da, hieu_luc_tu, het_han_tu,
    trang_thai, nguoi_tao_id,
    nguoi_duyet_id, thoi_diem_duyet
  )
  VALUES (
    v_ma, trim(p_ten_chuong_trinh), p_loai_giam, p_gia_tri, v_giam_toi_da,
    COALESCE(p_don_toi_thieu, 0), v_hang_toi_thieu, v_hang_ap_dung, p_so_luot_toi_da,
    COALESCE(p_hieu_luc_tu, CURRENT_DATE), p_het_han_tu,
    v_trang_thai, v_nv.id,
    CASE WHEN v_trang_thai = 'da_duyet' THEN v_nv.id ELSE NULL END,
    CASE WHEN v_trang_thai = 'da_duyet' THEN now() ELSE NULL END
  )
  RETURNING id INTO v_v_id;

  RETURN jsonb_build_object('ok', true, 'voucher_id', v_v_id, 'ma_voucher', v_ma, 'trang_thai', v_trang_thai);
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRUNG_MA', 'thong_bao', 'Mã voucher này đã tồn tại.');
  WHEN check_violation THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thông số giá trị hoặc ngày hiệu lực voucher không hợp lệ.');
END;
$$;

REVOKE ALL ON FUNCTION public.tao_voucher(text, text, text, integer, integer, integer, public.hang_hoi_vien, integer, date, date, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_voucher(text, text, text, integer, integer, integer, public.hang_hoi_vien, integer, date, date, text[]) TO authenticated;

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
  v_doi_tuong_kh text;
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

  IF v_v.hang_ap_dung IS NOT NULL THEN
    v_doi_tuong_kh := CASE
      WHEN v_kh.user_id IS NULL THEN 'khach_vang_lai'
      ELSE v_kh.hang_hoi_vien::text
    END;
    IF NOT (v_doi_tuong_kh = ANY(v_v.hang_ap_dung)) THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_DU_HANG_HOI_VIEN', 'thong_bao', 'Đối tượng hoặc hạng hội viên của khách hàng không thuộc phạm vi áp dụng voucher này.');
    END IF;
  ELSE
    v_thu_tu_hang_kh := CASE v_kh.hang_hoi_vien WHEN 'vang' THEN 3 WHEN 'bac' THEN 2 WHEN 'dong' THEN 1 ELSE 0 END;
    v_thu_tu_hang_yc := CASE v_v.hang_toi_thieu WHEN 'vang' THEN 3 WHEN 'bac' THEN 2 WHEN 'dong' THEN 1 ELSE 0 END;
    IF v_thu_tu_hang_kh < v_thu_tu_hang_yc THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_DU_HANG_HOI_VIEN', 'thong_bao', 'Hạng hội viên của khách hàng chưa đủ điều kiện áp dụng voucher này.');
    END IF;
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

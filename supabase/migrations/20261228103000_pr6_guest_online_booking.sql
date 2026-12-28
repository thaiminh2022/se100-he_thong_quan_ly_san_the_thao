-- =============================================================================
-- PR 6: Khách vãng lai tự đặt sân online không cần tài khoản
-- - Thêm cột access_token uuid trên public.luot_dat (tra cứu đơn không cần đăng nhập)
-- - Thêm RPC public.dat_san_khach_vang_lai_online(...) (bắt buộc Họ tên + SĐT + trả trước 100%,
--   hỗ trợ đặt 1 hoặc nhiều khung giờ nguyên tử, dùng chung exclusion constraint chống trùng)
-- - Thêm RPC public.gan_luot_dat_vang_lai_vao_tai_khoan(p_access_token uuid) để gắn đơn vào
--   tài khoản mới sau khi khách đăng ký
-- =============================================================================

ALTER TABLE public.luot_dat
  ADD COLUMN IF NOT EXISTS access_token uuid DEFAULT gen_random_uuid();

UPDATE public.luot_dat
SET access_token = gen_random_uuid()
WHERE access_token IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_luot_dat_access_token
  ON public.luot_dat (access_token)
  WHERE access_token IS NOT NULL;

CREATE OR REPLACE FUNCTION public.dat_san_khach_vang_lai_online(
  p_cac_khung_gio jsonb,
  p_ho_ten text,
  p_so_dien_thoai text,
  p_xac_nhan_dieu_khoan boolean DEFAULT false,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ho_ten text := trim(COALESCE(p_ho_ten, ''));
  v_sdt text := trim(COALESCE(p_so_dien_thoai, ''));
  v_so_luong integer;
  v_ma_nhom_dat text;
  v_ma_khach text;
  v_khach_hang_id uuid;

  v_buoc_phut integer := 30;
  v_thoi_gian_giu_cho_phut integer := 10;
  v_dat_truoc_toi_da_ngay integer := 30;
  v_gio_huy_mien_phi integer := 24;
  v_phien_ban_dieu_khoan text := 'v1.0-2026-12-01';

  v_item jsonb;
  v_idx integer := 0;
  v_san_id uuid;
  v_bat_dau timestamptz;
  v_ket_thuc timestamptz;
  v_san public.san%ROWTYPE;
  v_gio_mo public.gio_mo_cua%ROWTYPE;
  v_bat_dau_local timestamp;
  v_ngay_choi date;
  v_ngay_ket_thuc date;
  v_hom_nay date;
  v_tu_phut integer;
  v_thoi_luong_phut integer;
  v_den_phut integer;
  v_thu integer;
  v_loai_ngay public.loai_ngay;
  v_phut integer;
  v_dong_gia record;
  v_tien_san integer;
  v_het_han_giu_cho timestamptz;
  v_cac_doan_gia jsonb;
  v_ban_chup_bang_gia jsonb;
  v_ban_chup_chinh_sach jsonb;
  v_ma_dat text;
  v_luot_dat_id uuid;
  v_access_token uuid;

  v_first_ma_dat text := NULL;
  v_first_token uuid := NULL;
  v_tong_tien_san integer := 0;
  v_cac_luot_dat jsonb := '[]'::jsonb;
  v_loi jsonb := NULL;
BEGIN
  IF char_length(v_ho_ten) < 2 OR char_length(v_ho_ten) > 120 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Vui lòng nhập họ và tên hợp lệ (từ 2 đến 120 ký tự).'
    );
  END IF;

  IF v_sdt !~ '^[0-9+\s()-]{8,15}$' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Vui lòng nhập số điện thoại hợp lệ (8–15 ký tự số).'
    );
  END IF;

  IF COALESCE(p_xac_nhan_dieu_khoan, false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'CHUA_XAC_NHAN_DIEU_KHOAN',
      'thong_bao', 'Vui lòng xác nhận điều khoản sử dụng và chính sách hủy trước khi đặt sân.'
    );
  END IF;

  IF p_cac_khung_gio IS NULL OR jsonb_typeof(p_cac_khung_gio) <> 'array' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Danh sách khung giờ đặt sân không hợp lệ.'
    );
  END IF;

  v_so_luong := jsonb_array_length(p_cac_khung_gio);
  IF v_so_luong < 1 OR v_so_luong > 10 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Vui lòng chọn từ 1 đến 10 khung giờ mỗi lần đặt.'
    );
  END IF;

  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'buoc_thoi_gian_phut'), 30),
         COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'thoi_gian_giu_cho_phut'), 10),
         COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'dat_truoc_toi_da_ngay'), 30),
         COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'gio_huy_mien_phi'), 24),
         COALESCE((SELECT gia_tri FROM public.tham_so_he_thong WHERE khoa = 'phien_ban_dieu_khoan'), 'v1.0-2026-12-01')
  INTO v_buoc_phut, v_thoi_gian_giu_cho_phut, v_dat_truoc_toi_da_ngay, v_gio_huy_mien_phi, v_phien_ban_dieu_khoan;

  IF v_so_luong > 1 THEN
    v_ma_nhom_dat := 'NHOM-'
      || to_char(timezone('Asia/Ho_Chi_Minh', now()), 'YYYYMMDD')
      || '-'
      || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));
  ELSE
    v_ma_nhom_dat := NULL;
  END IF;

  v_hom_nay := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

  BEGIN
    v_ma_khach := 'KH-VL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    INSERT INTO public.khach_hang (user_id, ma_khach, ho_ten, so_dien_thoai)
    VALUES (NULL, v_ma_khach, v_ho_ten, v_sdt)
    RETURNING id INTO v_khach_hang_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_cac_khung_gio)
    LOOP
      v_idx := v_idx + 1;

      IF jsonb_typeof(v_item) <> 'object'
        OR NULLIF(trim(COALESCE(v_item->>'san_id', '')), '') IS NULL
        OR NULLIF(trim(COALESCE(v_item->>'bat_dau', '')), '') IS NULL
        OR NULLIF(trim(COALESCE(v_item->>'ket_thuc', '')), '') IS NULL
      THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', format('Khung giờ #%s thiếu thông tin sân hoặc thời gian.', v_idx)
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      v_san_id := (v_item->>'san_id')::uuid;
      v_bat_dau := (v_item->>'bat_dau')::timestamptz;
      v_ket_thuc := (v_item->>'ket_thuc')::timestamptz;

      IF v_bat_dau >= v_ket_thuc THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', 'Giờ bắt đầu phải sớm hơn giờ kết thúc.'
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      v_bat_dau_local := v_bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh';
      v_ngay_choi := v_bat_dau_local::date;
      v_ngay_ket_thuc := ((v_ket_thuc - interval '1 second') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

      IF v_ngay_choi <> v_ngay_ket_thuc THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', 'Khung giờ đặt sân phải nằm trọn trong cùng một ngày.'
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      v_tu_phut := extract(hour FROM v_bat_dau_local)::integer * 60 + extract(minute FROM v_bat_dau_local)::integer;
      v_thoi_luong_phut := round(extract(epoch FROM (v_ket_thuc - v_bat_dau)) / 60.0)::integer;
      v_den_phut := v_tu_phut + v_thoi_luong_phut;

      IF v_thoi_luong_phut < v_buoc_phut
        OR (v_tu_phut % v_buoc_phut) <> 0
        OR (v_den_phut % v_buoc_phut) <> 0
      THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', format('Giờ đặt và thời lượng phải là bội số của %s phút.', v_buoc_phut)
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      IF v_bat_dau < now() - interval '1 minute' THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', 'Không thể đặt sân cho thời điểm trong quá khứ.'
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      IF v_ngay_choi > v_hom_nay + v_dat_truoc_toi_da_ngay THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', format('Chỉ được đặt trước tối đa %s ngày.', v_dat_truoc_toi_da_ngay)
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      SELECT * INTO v_san FROM public.san s WHERE s.id = v_san_id;
      IF NOT FOUND THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_TIM_THAY_SAN',
          'thong_bao', 'Không tìm thấy sân đã chọn.'
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      IF v_san.trang_thai = 'bao_tri'
        OR EXISTS (
          SELECT 1 FROM public.su_co sc
          WHERE sc.san_id = v_san_id
            AND sc.chan_dat_san = true
            AND sc.trang_thai <> 'da_khac_phuc'
        )
      THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'SAN_BAO_TRI',
          'thong_bao', format('Sân %s đang bảo trì hoặc có sự cố, không nhận đặt mới.', v_san.ma_san)
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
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
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'NGOAI_GIO_MO_CUA',
          'thong_bao', 'Khung giờ đặt nằm ngoài giờ mở cửa của trung tâm.'
        );
        RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
      END IF;

      PERFORM set_config('app.actor_override', 'he_thong', true);
      UPDATE public.luot_dat
      SET trang_thai = 'het_han', updated_at = now()
      WHERE san_id = v_san_id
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

      v_tien_san := 0;
      v_cac_doan_gia := '[]'::jsonb;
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
          v_loi := jsonb_build_object(
            'ok', false,
            'ma_loi', 'CHUA_CO_BANG_GIA',
            'thong_bao', 'Chưa có bảng giá cho khung giờ đã chọn.'
          );
          RAISE EXCEPTION 'GUEST_BOOKING_FAILED';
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

      v_het_han_giu_cho := now() + make_interval(mins => v_thoi_gian_giu_cho_phut);

      v_ban_chup_bang_gia := jsonb_build_object(
        'loai_mon', v_san.loai_mon,
        'loai_ngay', v_loai_ngay,
        'ngay_choi', v_ngay_choi,
        'cac_doan', v_cac_doan_gia
      );

      v_ban_chup_chinh_sach := jsonb_build_object(
        'ty_le_coc_toi_thieu', 100,
        'thoi_gian_giu_cho_phut', v_thoi_gian_giu_cho_phut,
        'gio_huy_mien_phi', v_gio_huy_mien_phi,
        'phien_ban_dieu_khoan', v_phien_ban_dieu_khoan,
        'khach_vang_lai_online', true,
        'dem_ve_sinh_phut', v_san.dem_ve_sinh_phut
      );

      v_ma_dat := 'LD-' || to_char(v_bat_dau_local, 'YYYYMMDD') || '-'
        || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

      PERFORM set_config('app.actor_override', 'khach_vang_lai', true);
      INSERT INTO public.luot_dat (
        ma_dat,
        ma_nhom_dat,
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
        v_ma_nhom_dat,
        v_khach_hang_id,
        v_san_id,
        NULL,
        'online',
        v_bat_dau,
        v_ket_thuc,
        COALESCE(v_san.dem_ve_sinh_phut, 0),
        v_tien_san,
        v_tien_san,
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
      RETURNING id, access_token INTO v_luot_dat_id, v_access_token;
      PERFORM set_config('app.actor_override', '', true);

      IF v_first_ma_dat IS NULL THEN
        v_first_ma_dat := v_ma_dat;
        v_first_token := v_access_token;
      END IF;

      v_tong_tien_san := v_tong_tien_san + v_tien_san;
      v_cac_luot_dat := v_cac_luot_dat || jsonb_build_array(
        jsonb_build_object(
          'luot_dat_id', v_luot_dat_id,
          'ma_dat', v_ma_dat,
          'access_token', v_access_token,
          'tien_san', v_tien_san
        )
      );
    END LOOP;
  EXCEPTION
    WHEN exclusion_violation THEN
      PERFORM set_config('app.actor_override', '', true);
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'TRUNG_LICH',
        'thong_bao', 'Một trong các khung giờ bạn chọn vừa có người đặt trước. Vui lòng chọn khung giờ khác.'
      );
    WHEN OTHERS THEN
      PERFORM set_config('app.actor_override', '', true);
      IF v_loi IS NOT NULL THEN
        RETURN v_loi;
      END IF;
      RAISE;
  END;

  RETURN jsonb_build_object(
    'ok', true,
    'ma_dat', v_first_ma_dat,
    'access_token', v_first_token,
    'ma_nhom_dat', v_ma_nhom_dat,
    'tong_tien_san', v_tong_tien_san,
    'tong_tien_coc', v_tong_tien_san,
    'cac_luot_dat', v_cac_luot_dat
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.dat_san_khach_vang_lai_online(
  jsonb, text, text, boolean, text
) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.gan_luot_dat_vang_lai_vao_tai_khoan(
  p_access_token uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_kh_moi_id uuid;
  v_ld public.luot_dat%ROWTYPE;
  v_kh_cu_user_id uuid;
  v_so_luot integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'thong_bao', 'Chưa đăng nhập.');
  END IF;

  SELECT id INTO v_kh_moi_id
  FROM public.khach_hang
  WHERE user_id = v_uid
  LIMIT 1;

  IF v_kh_moi_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'thong_bao', 'Không tìm thấy hồ sơ khách hàng.');
  END IF;

  SELECT * INTO v_ld
  FROM public.luot_dat
  WHERE access_token = p_access_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'thong_bao', 'Không tìm thấy lượt đặt cần liên kết.');
  END IF;

  SELECT user_id INTO v_kh_cu_user_id
  FROM public.khach_hang
  WHERE id = v_ld.khach_hang_id;

  IF v_kh_cu_user_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'thong_bao', 'Lượt đặt này đã thuộc về một tài khoản.');
  END IF;

  IF v_ld.ma_nhom_dat IS NOT NULL THEN
    UPDATE public.luot_dat
    SET khach_hang_id = v_kh_moi_id, updated_at = now()
    WHERE ma_nhom_dat = v_ld.ma_nhom_dat
      AND khach_hang_id = v_ld.khach_hang_id;
    GET DIAGNOSTICS v_so_luot = ROW_COUNT;
  ELSE
    UPDATE public.luot_dat
    SET khach_hang_id = v_kh_moi_id, updated_at = now()
    WHERE id = v_ld.id;
    GET DIAGNOSTICS v_so_luot = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object('ok', true, 'so_luot_da_gan', v_so_luot);
END;
$$;

GRANT EXECUTE ON FUNCTION public.gan_luot_dat_vang_lai_vao_tai_khoan(uuid) TO authenticated;

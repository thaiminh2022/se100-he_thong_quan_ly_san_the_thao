-- Milestone 2 (#17, #18, #19, #28): Vòng đời lượt đặt, dời/đổi/gia hạn/hủy nguyên vẹn (C4, T13),
-- check-in/check-out (C6), khóa đặt không cọc khi > 3 điểm phạt (F3), và pg_cron (C5, C6, T2, T5).
SET search_path TO public, extensions;

-- 1. Helper đồng bộ tổng phải trả & trạng thái thanh toán của lượt đặt
CREATE OR REPLACE FUNCTION private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ld public.luot_dat%ROWTYPE;
  v_tong_dich_vu integer := 0;
  v_tong_giam_tho integer := 0;
  v_tong_giam integer := 0;
  v_tong_phai_tra integer := 0;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_net_thu integer := 0;
  v_co_yeu_cau_hoan_mo boolean := false;
  v_con_lai integer := 0;
  v_new_tt public.trang_thai_thanh_toan;
BEGIN
  SELECT *
  INTO v_ld
  FROM public.luot_dat ld
  WHERE ld.id = p_luot_dat_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT
    COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai IN ('fb', 'thue_dung_cu', 'phi_phat_sinh')), 0),
    COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai = 'giam_gia'), 0)
  INTO v_tong_dich_vu, v_tong_giam_tho
  FROM public.chi_tiet_hoa_don ct
  WHERE ct.luot_dat_id = p_luot_dat_id;

  v_tong_giam := LEAST(v_tong_giam_tho, v_ld.tien_san + v_tong_dich_vu);
  v_tong_phai_tra := GREATEST(0, v_ld.tien_san + v_tong_dich_vu - v_tong_giam);

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan tt
  WHERE tt.luot_dat_id = p_luot_dat_id;

  v_net_thu := v_tong_thu - v_tong_hoan;

  SELECT EXISTS (
    SELECT 1
    FROM public.yeu_cau_hoan_tien yc
    WHERE yc.luot_dat_id = p_luot_dat_id
      AND yc.trang_thai IN ('cho_duyet', 'da_duyet')
  )
  INTO v_co_yeu_cau_hoan_mo;

  IF v_ld.trang_thai IN ('da_huy', 'het_han', 'vang_mat') THEN
    IF v_co_yeu_cau_hoan_mo OR v_net_thu > v_ld.phi_huy THEN
      v_new_tt := 'cho_hoan';
    ELSIF v_tong_hoan > 0 AND (v_tong_thu = v_tong_hoan OR v_net_thu <= v_ld.phi_huy) THEN
      v_new_tt := 'da_hoan';
    ELSIF v_net_thu > 0 THEN
      v_new_tt := 'thu_mot_phan';
    ELSE
      v_new_tt := 'chua_thu';
    END IF;
  ELSE
    v_con_lai := v_tong_phai_tra - v_net_thu;
    IF v_co_yeu_cau_hoan_mo OR v_con_lai < 0 THEN
      v_new_tt := 'cho_hoan';
    ELSIF v_tong_hoan > 0 AND v_tong_thu = v_tong_hoan THEN
      v_new_tt := 'da_hoan';
    ELSIF v_con_lai = 0 THEN
      v_new_tt := 'da_thu_du';
    ELSIF v_net_thu = 0 THEN
      v_new_tt := 'chua_thu';
    ELSE
      v_new_tt := 'thu_mot_phan';
    END IF;
  END IF;

  UPDATE public.luot_dat
  SET tong_du_kien = v_tong_phai_tra,
      trang_thai_thanh_toan = v_new_tt,
      updated_at = now()
  WHERE id = p_luot_dat_id;
END;
$$;

REVOKE ALL ON FUNCTION private.dong_bo_trang_thai_thanh_toan(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.dong_bo_trang_thai_thanh_toan(uuid) TO authenticated, service_role;

-- 2. Cập nhật RPC dat_san: chặn sân có ticket sự cố mở & cưỡng chế F3 (> 3 điểm phạt)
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
    'bat_buoc_coc_do_diem_phat', v_bat_buoc_coc_do_diem_phat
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
      'bat_buoc_coc_do_diem_phat', v_bat_buoc_coc_do_diem_phat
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
            FROM public.luot_dat ld
            WHERE ld.san_id = s2.id
              AND ld.khung_gio && tstzrange(p_bat_dau, p_ket_thuc, '[)')
              AND (
                ld.trang_thai IN ('da_xac_nhan', 'dang_su_dung')
                OR (ld.trang_thai = 'cho_coc' AND ld.het_han_giu_cho > now())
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
            FROM public.luot_dat ld
            WHERE ld.san_id = p_san_id
              AND ld.khung_gio && tstzrange(
                (v_ngay_choi::timestamp + make_interval(mins => m)) AT TIME ZONE 'Asia/Ho_Chi_Minh',
                (v_ngay_choi::timestamp + make_interval(mins => m + v_thoi_luong_phut)) AT TIME ZONE 'Asia/Ho_Chi_Minh',
                '[)'
              )
              AND (
                ld.trang_thai IN ('da_xac_nhan', 'dang_su_dung')
                OR (ld.trang_thai = 'cho_coc' AND ld.het_han_giu_cho > now())
              )
          )
        ORDER BY abs(m - v_tu_phut), m
        LIMIT 3
      ) g_alt;

      v_goi_y := COALESCE(v_goi_y_san, '[]'::jsonb) || COALESCE(v_goi_y_gio, '[]'::jsonb);

      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'XUNG_DOT',
        'thong_bao', 'Khung giờ này đã có người đặt hoặc đang giữ chỗ.',
        'goi_y', v_goi_y
      );
  END;
END;
$$;

-- 3. RPC dời lịch / đổi sân nguyên vẹn (C4, T13)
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
  IF v_ngay_choi > v_hom_nay + v_dat_truoc_toi_da_ngay THEN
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

  -- Giải phóng giữ chỗ quá hạn trên sân mới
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
        'thong_bao', 'Khung giờ mới đã có người đặt hoặc đang giữ chỗ. Lịch cũ được giữ nguyên.'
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

REVOKE ALL ON FUNCTION public.doi_lich_dat_san(uuid, uuid, timestamptz, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.doi_lich_dat_san(uuid, uuid, timestamptz, timestamptz, text) TO authenticated;

-- 4. RPC gia hạn lượt đặt (C4)
CREATE OR REPLACE FUNCTION public.gia_han_luot_dat(
  p_luot_dat_id uuid,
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
  v_ngay_choi date;
  v_ngay_ket_thuc date;
  v_ket_thuc_cu_local timestamp;
  v_ket_thuc_moi_local timestamp;
  v_tu_phut integer;
  v_den_phut integer;
  v_thu integer;
  v_loai_ngay public.loai_ngay;
  v_phut integer;
  v_dong_gia record;
  v_tien_them integer := 0;
  v_cac_doan_them jsonb := '[]'::jsonb;
  v_cac_doan_cu jsonb;
  v_tien_san_moi integer;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[])
  INTO v_la_nv_quay;
  v_kh_id := private.khach_hang_id_hien_tai();

  SELECT * INTO v_ld FROM public.luot_dat ld WHERE ld.id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF NOT v_la_nv_quay AND (v_kh_id IS NULL OR v_ld.khach_hang_id <> v_kh_id) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền gia hạn lượt đặt này.');
  END IF;

  IF v_ld.trang_thai NOT IN ('da_xac_nhan', 'dang_su_dung') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể gia hạn lượt đặt Đã xác nhận hoặc Đang sử dụng.');
  END IF;

  IF p_ket_thuc_moi IS NULL OR p_ket_thuc_moi <= v_ld.ket_thuc THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Giờ kết thúc mới phải lớn hơn giờ kết thúc hiện tại.');
  END IF;

  IF p_ket_thuc_moi <> date_trunc('minute', p_ket_thuc_moi) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Giờ kết thúc mới không được chứa giây hoặc mili-giây.');
  END IF;

  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'buoc_thoi_gian_phut'), 30) INTO v_buoc_phut;

  v_ngay_choi := (v_ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_ngay_ket_thuc := ((p_ket_thuc_moi - interval '1 millisecond') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

  IF v_ngay_choi <> v_ngay_ket_thuc THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thời gian gia hạn phải nằm trong cùng ngày theo giờ Việt Nam.');
  END IF;

  v_ket_thuc_cu_local := v_ld.ket_thuc AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_ket_thuc_moi_local := p_ket_thuc_moi AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_tu_phut := (extract(hour FROM v_ket_thuc_cu_local)::integer * 60) + extract(minute FROM v_ket_thuc_cu_local)::integer;
  v_den_phut := v_tu_phut + ((extract(epoch FROM (p_ket_thuc_moi - v_ld.ket_thuc))::bigint / 60)::integer);

  IF (v_den_phut % v_buoc_phut) <> 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', format('Thời lượng gia hạn phải là bội số của %s phút.', v_buoc_phut));
  END IF;

  SELECT * INTO v_san FROM public.san s WHERE s.id = v_ld.san_id;
  IF v_san.trang_thai = 'bao_tri'
     OR EXISTS (
       SELECT 1 FROM public.su_co sc
       WHERE sc.san_id = v_ld.san_id AND sc.chan_dat_san = true AND sc.trang_thai <> 'da_khac_phuc'
     ) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'SAN_BAO_TRI', 'thong_bao', 'Sân đang bảo trì hoặc có sự cố chưa khắc phục.');
  END IF;

  v_thu := extract(dow FROM v_ket_thuc_cu_local)::integer;
  SELECT * INTO v_gio_mo
  FROM public.gio_mo_cua g
  WHERE g.thu_trong_tuan = v_thu
    AND g.hieu_luc_tu <= v_ngay_choi
    AND (g.het_han_tu IS NULL OR v_ngay_choi < g.het_han_tu)
    AND g.dang_mo_cua = true
  LIMIT 1;

  IF NOT FOUND OR v_den_phut > v_gio_mo.gio_dong_phut THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'NGOAI_GIO_MO_CUA', 'thong_bao', 'Thời gian gia hạn vượt quá giờ đóng cửa.');
  END IF;

  PERFORM set_config('app.actor_override', 'he_thong', true);
  UPDATE public.luot_dat
  SET trang_thai = 'het_han', updated_at = now()
  WHERE san_id = v_ld.san_id AND trang_thai = 'cho_coc' AND het_han_giu_cho <= now();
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
    SELECT bg.id, bg.ma_bang_gia, bg.don_gia_gio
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
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_CO_BANG_GIA', 'thong_bao', 'Chưa có bảng giá cho khoảng gia hạn.');
    END IF;

    v_tien_them := v_tien_them + round((v_dong_gia.don_gia_gio::numeric * v_buoc_phut) / 60.0)::integer;
    v_cac_doan_them := v_cac_doan_them || jsonb_build_array(
      jsonb_build_object(
        'tu_phut', v_phut,
        'den_phut', v_phut + v_buoc_phut,
        'ma_bang_gia', v_dong_gia.ma_bang_gia,
        'don_gia_gio', v_dong_gia.don_gia_gio
      )
    );
    v_phut := v_phut + v_buoc_phut;
  END LOOP;

  v_cac_doan_cu := COALESCE(v_ld.ban_chup_bang_gia -> 'cac_doan', '[]'::jsonb);
  v_tien_san_moi := v_ld.tien_san + v_tien_them;

  BEGIN
    UPDATE public.luot_dat
    SET ket_thuc = p_ket_thuc_moi,
        tien_san = v_tien_san_moi,
        ban_chup_bang_gia = jsonb_set(COALESCE(v_ld.ban_chup_bang_gia, '{}'::jsonb), '{cac_doan}', v_cac_doan_cu || v_cac_doan_them),
        ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
        updated_at = now()
    WHERE id = p_luot_dat_id;
  EXCEPTION
    WHEN exclusion_violation THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'XUNG_DOT', 'thong_bao', 'Khoảng thời gian gia hạn đã có lượt đặt khác.');
  END;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'luot_dat_id', v_ld.id,
    'ma_dat', v_ld.ma_dat,
    'ket_thuc', v_ld.ket_thuc,
    'tien_san_them', v_tien_them,
    'tien_san', v_ld.tien_san,
    'tong_du_kien', v_ld.tong_du_kien,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gia_han_luot_dat(uuid, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gia_han_luot_dat(uuid, timestamptz, text) TO authenticated;

-- 5. RPC hủy lượt đặt theo chính sách đã lưu & tạo yêu cầu hoàn tiền nếu có (C4, D4, T6)
CREATE OR REPLACE FUNCTION public.huy_luot_dat(
  p_luot_dat_id uuid,
  p_ly_do text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_kh_id uuid;
  v_nv_id uuid;
  v_la_nv_quay boolean := false;
  v_ld public.luot_dat%ROWTYPE;
  v_gio_huy_mien_phi integer := 24;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_net_thu integer := 0;
  v_duoc_hoan_coc boolean := false;
  v_phi_huy integer := 0;
  v_tien_hoan integer := 0;
  v_yeu_cau_id uuid := NULL;
  v_ma_yeu_cau text := NULL;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = v_uid AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;
  v_la_nv_quay := v_nv_id IS NOT NULL;
  v_kh_id := private.khach_hang_id_hien_tai();

  SELECT * INTO v_ld FROM public.luot_dat ld WHERE ld.id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF NOT v_la_nv_quay AND (v_kh_id IS NULL OR v_ld.khach_hang_id <> v_kh_id) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền hủy lượt đặt này.');
  END IF;

  IF v_ld.trang_thai NOT IN ('cho_coc', 'da_xac_nhan') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể hủy lượt đặt ở trạng thái Chờ cọc hoặc Đã xác nhận.');
  END IF;

  v_gio_huy_mien_phi := COALESCE((v_ld.ban_chup_chinh_sach ->> 'gio_huy_mien_phi')::integer, 24);

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan tt
  WHERE tt.luot_dat_id = p_luot_dat_id;

  v_net_thu := GREATEST(0, v_tong_thu - v_tong_hoan);

  IF (v_ld.bat_dau - now()) >= make_interval(hours => v_gio_huy_mien_phi) THEN
    v_duoc_hoan_coc := true;
    v_phi_huy := 0;
    v_tien_hoan := v_net_thu;
  ELSE
    v_duoc_hoan_coc := false;
    v_phi_huy := v_ld.tien_coc_yeu_cau;
    v_tien_hoan := GREATEST(0, v_net_thu - v_phi_huy);
  END IF;

  UPDATE public.luot_dat
  SET trang_thai = 'da_huy',
      ly_do_huy = COALESCE(NULLIF(trim(COALESCE(p_ly_do, '')), ''), 'Khách hàng/Lễ tân hủy lượt'),
      phi_huy = v_phi_huy,
      updated_at = now()
  WHERE id = p_luot_dat_id;

  IF v_tien_hoan > 0 THEN
    v_ma_yeu_cau := 'HT-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDD') || '-'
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
      v_ma_yeu_cau,
      p_luot_dat_id,
      v_tien_hoan,
      COALESCE(NULLIF(trim(COALESCE(p_ly_do, '')), ''), 'Hoàn tiền do hủy lượt đặt ' || v_ld.ma_dat),
      'huy_luot_dat',
      'cho_duyet',
      v_nv_id,
      v_uid
    )
    RETURNING id INTO v_yeu_cau_id;
  END IF;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'luot_dat_id', v_ld.id,
    'ma_dat', v_ld.ma_dat,
    'trang_thai', v_ld.trang_thai,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan,
    'duoc_hoan_coc', v_duoc_hoan_coc,
    'phi_huy', v_phi_huy,
    'tien_hoan', v_tien_hoan,
    'yeu_cau_hoan_tien_id', v_yeu_cau_id,
    'ma_yeu_cau', v_ma_yeu_cau
  );
END;
$$;

REVOKE ALL ON FUNCTION public.huy_luot_dat(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.huy_luot_dat(uuid, text) TO authenticated;

-- 6. RPC check-in & check-out cho lễ tân (C6)
CREATE OR REPLACE FUNCTION public.check_in_luot_dat(p_luot_dat_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ld public.luot_dat%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ lễ tân hoặc chủ trung tâm mới được check-in.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.trang_thai <> 'da_xac_nhan' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể check-in lượt đặt ở trạng thái Đã xác nhận.');
  END IF;

  UPDATE public.luot_dat
  SET trang_thai = 'dang_su_dung',
      thoi_diem_check_in = now(),
      updated_at = now()
  WHERE id = p_luot_dat_id;

  UPDATE public.san
  SET trang_thai = 'dang_dung',
      updated_at = now()
  WHERE id = v_ld.san_id
    AND trang_thai = 'trong';

  RETURN jsonb_build_object(
    'ok', true,
    'luot_dat_id', v_ld.id,
    'ma_dat', v_ld.ma_dat,
    'trang_thai', 'dang_su_dung'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_in_luot_dat(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_in_luot_dat(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.check_out_luot_dat(p_luot_dat_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ld public.luot_dat%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ lễ tân hoặc chủ trung tâm mới được check-out.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.trang_thai <> 'dang_su_dung' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể check-out lượt đặt ở trạng thái Đang sử dụng.');
  END IF;

  UPDATE public.luot_dat
  SET trang_thai = 'hoan_thanh',
      thoi_diem_check_out = now(),
      updated_at = now()
  WHERE id = p_luot_dat_id;

  IF NOT EXISTS (
    SELECT 1 FROM public.luot_dat ld2
    WHERE ld2.san_id = v_ld.san_id AND ld2.id <> p_luot_dat_id AND ld2.trang_thai = 'dang_su_dung'
  ) THEN
    UPDATE public.san
    SET trang_thai = 'trong',
        updated_at = now()
    WHERE id = v_ld.san_id
      AND trang_thai = 'dang_dung';
  END IF;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'luot_dat_id', v_ld.id,
    'ma_dat', v_ld.ma_dat,
    'trang_thai', v_ld.trang_thai,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_out_luot_dat(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_out_luot_dat(uuid) TO authenticated;

-- 7. Hàm chạy định kỳ cho pg_cron (C5, C6, F3, T2, T5) — chỉ service_role / postgres
CREATE OR REPLACE FUNCTION public.xu_ly_het_han_giu_cho()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_so_luong integer := 0;
BEGIN
  PERFORM set_config('app.actor_override', 'he_thong_cron', true);

  WITH het_han_rows AS (
    SELECT ld.id
    FROM public.luot_dat ld
    WHERE ld.trang_thai = 'cho_coc'
      AND ld.het_han_giu_cho IS NOT NULL
      AND ld.het_han_giu_cho <= now()
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.luot_dat ld
  SET trang_thai = 'het_han',
      updated_at = now()
  FROM het_han_rows h
  WHERE ld.id = h.id;

  GET DIAGNOSTICS v_so_luong = ROW_COUNT;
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

    v_so_luong := v_so_luong + 1;
  END LOOP;

  PERFORM set_config('app.actor_override', '', true);

  RETURN jsonb_build_object('ok', true, 'so_luot_vang_mat', v_so_luong);
END;
$$;

REVOKE ALL ON FUNCTION public.xu_ly_vang_mat_tu_dong() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.xu_ly_vang_mat_tu_dong() TO service_role;

-- 8. Đăng ký lịch pg_cron (chỉ chạy nếu extension pg_cron khả dụng)
DO $$
DECLARE
  v_job_id bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    SELECT jobid INTO v_job_id FROM cron.job WHERE jobname = 'se100_het_han_giu_cho' LIMIT 1;
    IF v_job_id IS NOT NULL THEN
      PERFORM cron.unschedule(v_job_id);
    END IF;
    PERFORM cron.schedule('se100_het_han_giu_cho', '* * * * *', 'SELECT public.xu_ly_het_han_giu_cho();');

    SELECT jobid INTO v_job_id FROM cron.job WHERE jobname = 'se100_vang_mat_tu_dong' LIMIT 1;
    IF v_job_id IS NOT NULL THEN
      PERFORM cron.unschedule(v_job_id);
    END IF;
    PERFORM cron.schedule('se100_vang_mat_tu_dong', '* * * * *', 'SELECT public.xu_ly_vang_mat_tu_dong();');
  END IF;
END $$;

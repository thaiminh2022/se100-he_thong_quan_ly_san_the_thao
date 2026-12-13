-- Milestone 1 (#9, #11): RPC đặt sân nguyên vẹn (C2, C3, C5, N4, N9) và webhook thanh toán lũy đẳng (D1, N3, T7).
SET search_path TO public, extensions;

-- 1. RPC đặt sân (cho online lẫn đặt hộ tại quầy)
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
  v_nv_id uuid;

  v_buoc_phut integer := 30;
  v_thoi_gian_giu_cho_phut integer := 10;
  v_ty_le_coc integer := 30;
  v_dat_truoc_toi_da_ngay integer := 30;
  v_gio_huy_mien_phi integer := 24;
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
  -- 1. Kiểm tra người gọi đã đăng nhập
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'CHUA_DANG_NHAP',
      'thong_bao', 'Vui lòng đăng nhập trước khi đặt sân.'
    );
  END IF;

  -- 2. Xác thực vai trò và khách hàng theo kênh đặt
  IF v_kenh = 'online' THEN
    SELECT kh.id, kh.trang_thai
    INTO v_khach_hang_id, v_kh_trang_thai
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
      SELECT kh.id, kh.trang_thai
      INTO v_khach_hang_id, v_kh_trang_thai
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

  -- 3. Kiểm tra xác nhận điều khoản (N9)
  IF COALESCE(p_xac_nhan_dieu_khoan, false) IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'CHUA_XAC_NHAN_DIEU_KHOAN',
      'thong_bao', 'Vui lòng xác nhận đồng ý điều khoản và chính sách hủy trước khi đặt sân.'
    );
  END IF;

  -- 4. Kiểm tra dữ liệu đầu vào thời gian (N6, T4)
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

  -- Đọc tham số hệ thống
  SELECT COALESCE(
    (SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'buoc_thoi_gian_phut'),
    30
  ) INTO v_buoc_phut;

  SELECT COALESCE(
    (SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'thoi_gian_giu_cho_phut'),
    10
  ) INTO v_thoi_gian_giu_cho_phut;

  SELECT COALESCE(
    (SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'ty_le_coc_toi_thieu'),
    30
  ) INTO v_ty_le_coc;

  SELECT COALESCE(
    (SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'dat_truoc_toi_da_ngay'),
    30
  ) INTO v_dat_truoc_toi_da_ngay;

  SELECT COALESCE(
    (SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'gio_huy_mien_phi'),
    24
  ) INTO v_gio_huy_mien_phi;

  SELECT COALESCE(
    (SELECT gia_tri FROM public.tham_so_he_thong WHERE khoa = 'phien_ban_dieu_khoan'),
    'v1.0-2026-12-01'
  ) INTO v_phien_ban_dieu_khoan;

  -- Kiểm tra cùng ngày theo giờ Asia/Ho_Chi_Minh (hỗ trợ kết thúc 24:00 = 00:00 ngày hôm sau)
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

  -- 5. Kiểm tra sân và trạng thái bảo trì (B1, T10)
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

  IF v_san.trang_thai = 'bao_tri' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'SAN_BAO_TRI',
      'thong_bao', 'Sân đang bảo trì, không nhận đặt mới.'
    );
  END IF;

  -- 6. Kiểm tra giờ mở cửa (B3, T4)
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

  -- 7. Giải phóng các giữ chỗ quá hạn trên sân này với tác nhân 'he_thong'
  PERFORM set_config('app.actor_override', 'he_thong', true);
  UPDATE public.luot_dat
  SET trang_thai = 'het_han',
      updated_at = now()
  WHERE san_id = p_san_id
    AND trang_thai = 'cho_coc'
    AND het_han_giu_cho <= now();
  PERFORM set_config('app.actor_override', '', true);

  -- 8. Tính tiền sân theo từng đoạn buoc_phut (B2)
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

  v_tien_coc := round((v_tien_san::numeric * v_ty_le_coc) / 100.0)::integer;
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
    'phien_ban_dieu_khoan', v_phien_ban_dieu_khoan
  );

  v_ma_dat := 'LD-' || to_char(v_bat_dau_local, 'YYYYMMDD') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  -- 9. Chèn lượt đặt (và khách vãng lai nếu có) với bẫy exclusion_violation (23P01)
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
      'phien_ban_dieu_khoan', v_phien_ban_dieu_khoan
    );
  EXCEPTION
    WHEN exclusion_violation THEN
      -- Gợi ý tối đa 3 sân trống cùng môn ở cùng khung giờ (loại trừ giữ chỗ đã quá hạn)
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

      -- Gợi ý tối đa 3 khung giờ trống gần nhất trong ngày trên cùng sân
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

REVOKE ALL ON FUNCTION public.dat_san(
  uuid,
  timestamptz,
  timestamptz,
  uuid,
  jsonb,
  public.kenh_dat,
  boolean,
  text
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.dat_san(
  uuid,
  timestamptz,
  timestamptz,
  uuid,
  jsonb,
  public.kenh_dat,
  boolean,
  text
) TO authenticated;

-- 2. RPC xác nhận webhook thanh toán lũy đẳng (chỉ cho service_role)
CREATE OR REPLACE FUNCTION public.xac_nhan_thanh_toan_webhook(
  p_ma_giao_dich text,
  p_ma_dat text,
  p_so_tien integer,
  p_ket_qua public.trang_thai_giao_dich,
  p_du_lieu_webhook jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_luot_dat public.luot_dat%ROWTYPE;
  v_thanh_toan_id uuid;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_net_thu integer := 0;
  v_new_trang_thai public.trang_thai_luot_dat;
  v_new_tt_thanh_toan public.trang_thai_thanh_toan;
BEGIN
  IF p_ma_giao_dich IS NULL OR trim(p_ma_giao_dich) = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'MA_GIAO_DICH_KHONG_HOP_LE',
      'thong_bao', 'Mã giao dịch không hợp lệ.'
    );
  END IF;

  IF p_so_tien IS NULL OR p_so_tien <= 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'SO_TIEN_KHONG_HOP_LE',
      'thong_bao', 'Số tiền giao dịch phải lớn hơn 0.'
    );
  END IF;

  SELECT *
  INTO v_luot_dat
  FROM public.luot_dat ld
  WHERE ld.ma_dat = p_ma_dat
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_TIM_THAY_LUOT_DAT',
      'thong_bao', 'Không tìm thấy lượt đặt tương ứng.'
    );
  END IF;

  PERFORM set_config('app.actor_override', 'he_thong', true);

  INSERT INTO public.thanh_toan (
    ma_giao_dich,
    luot_dat_id,
    loai,
    so_tien,
    phuong_thuc,
    ma_tham_chieu,
    trang_thai,
    du_lieu_webhook,
    ghi_chu
  )
  VALUES (
    p_ma_giao_dich,
    v_luot_dat.id,
    'thu',
    p_so_tien,
    'cong_online_gia_lap',
    COALESCE(NULLIF(trim(p_du_lieu_webhook ->> 'ma_tham_chieu'), ''), p_ma_giao_dich),
    p_ket_qua,
    COALESCE(p_du_lieu_webhook, '{}'::jsonb),
    NULLIF(trim(COALESCE(p_du_lieu_webhook ->> 'ghi_chu', '')), '')
  )
  ON CONFLICT (ma_giao_dich) DO NOTHING
  RETURNING id INTO v_thanh_toan_id;

  IF v_thanh_toan_id IS NULL THEN
    PERFORM set_config('app.actor_override', '', true);
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent_duplicate', true,
      'ma_dat', v_luot_dat.ma_dat,
      'trang_thai', v_luot_dat.trang_thai,
      'trang_thai_thanh_toan', v_luot_dat.trang_thai_thanh_toan
    );
  END IF;

  v_new_trang_thai := v_luot_dat.trang_thai;
  v_new_tt_thanh_toan := v_luot_dat.trang_thai_thanh_toan;

  IF p_ket_qua = 'thanh_cong' THEN
    -- Tính tổng đã thu / đã hoàn thành công
    SELECT
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
    INTO v_tong_thu, v_tong_hoan
    FROM public.thanh_toan tt
    WHERE tt.luot_dat_id = v_luot_dat.id;

    v_net_thu := v_tong_thu - v_tong_hoan;

    IF v_luot_dat.trang_thai = 'cho_coc'
       AND v_luot_dat.het_han_giu_cho IS NOT NULL
       AND v_luot_dat.het_han_giu_cho <= now() THEN
      -- Giữ chỗ đã quá hạn: không khôi phục thành da_xac_nhan, chuyển het_han & cho_hoan
      v_new_trang_thai := 'het_han';
      v_new_tt_thanh_toan := 'cho_hoan';
    ELSIF v_luot_dat.trang_thai IN ('het_han', 'da_huy', 'vang_mat', 'hoan_thanh') THEN
      -- Trạng thái cuối: tuyệt đối không đổi trang_thai
      v_new_trang_thai := v_luot_dat.trang_thai;

      IF v_luot_dat.trang_thai IN ('het_han', 'da_huy', 'vang_mat') THEN
        IF v_net_thu > 0 THEN
          v_new_tt_thanh_toan := 'cho_hoan';
        END IF;
      ELSIF v_luot_dat.trang_thai = 'hoan_thanh' THEN
        IF v_net_thu > v_luot_dat.tong_du_kien THEN
          v_new_tt_thanh_toan := 'cho_hoan';
        ELSIF v_net_thu = v_luot_dat.tong_du_kien THEN
          v_new_tt_thanh_toan := 'da_thu_du';
        ELSIF v_net_thu > 0 THEN
          v_new_tt_thanh_toan := 'thu_mot_phan';
        END IF;
      END IF;
    ELSE
      -- Đang hoạt động: cho_coc (còn hạn), da_xac_nhan, dang_su_dung
      IF v_net_thu >= v_luot_dat.tong_du_kien THEN
        v_new_tt_thanh_toan := 'da_thu_du';
      ELSIF v_net_thu > 0 THEN
        v_new_tt_thanh_toan := 'thu_mot_phan';
      ELSE
        v_new_tt_thanh_toan := 'chua_thu';
      END IF;

      IF v_luot_dat.trang_thai = 'cho_coc'
         AND v_net_thu >= v_luot_dat.tien_coc_yeu_cau THEN
        v_new_trang_thai := 'da_xac_nhan';
      END IF;
    END IF;

    IF v_new_trang_thai <> v_luot_dat.trang_thai
       OR v_new_tt_thanh_toan <> v_luot_dat.trang_thai_thanh_toan THEN
      UPDATE public.luot_dat
      SET trang_thai = v_new_trang_thai,
          trang_thai_thanh_toan = v_new_tt_thanh_toan,
          updated_at = now()
      WHERE id = v_luot_dat.id;
    END IF;
  END IF;

  PERFORM set_config('app.actor_override', '', true);

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent_duplicate', false,
    'thanh_toan_id', v_thanh_toan_id,
    'ma_dat', v_luot_dat.ma_dat,
    'trang_thai', v_new_trang_thai,
    'trang_thai_thanh_toan', v_new_tt_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.xac_nhan_thanh_toan_webhook(
  text,
  text,
  integer,
  public.trang_thai_giao_dich,
  jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.xac_nhan_thanh_toan_webhook(
  text,
  text,
  integer,
  public.trang_thai_giao_dich,
  jsonb
) TO service_role;

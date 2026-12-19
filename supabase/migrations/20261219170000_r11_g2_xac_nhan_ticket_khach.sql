-- R11 G2: ticket sự cố do khách báo cần Lễ tân/Chủ trung tâm xác nhận trước khi sân chuyển Bảo trì.
-- Đặc tả G2 được sửa cùng thay đổi này (docs/dac-ta.md). Ticket do nhân viên báo giữ nguyên hành vi.
CREATE OR REPLACE FUNCTION public.tao_ticket_su_co(
  p_san_id uuid,
  p_vi_tri_chi_tiet text,
  p_muc_do public.muc_do_su_co,
  p_mo_ta text,
  p_chan_dat_san boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_nv public.nhan_vien%ROWTYPE;
  v_kh public.khach_hang%ROWTYPE;
  v_ten text;
  v_vai_tro text;
  v_san public.san%ROWTYPE;
  v_ma_ticket text;
  v_su_co_id uuid;
  v_luot_anh_huong integer := 0;
  v_chan boolean;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = v_uid AND nv.trang_thai = 'hoat_dong'
  LIMIT 1;

  IF FOUND THEN
    v_ten := v_nv.ho_ten;
    v_vai_tro := v_nv.vai_tro::text;
  ELSE
    SELECT * INTO v_kh
    FROM public.khach_hang kh
    WHERE kh.user_id = v_uid AND kh.trang_thai = 'hoat_dong'
    LIMIT 1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Tài khoản hiện tại không có quyền báo sự cố.');
    END IF;
    v_ten := v_kh.ho_ten;
    v_vai_tro := 'khach_hang';
  END IF;

  IF NULLIF(trim(COALESCE(p_vi_tri_chi_tiet, '')), '') IS NULL
     OR NULLIF(trim(COALESCE(p_mo_ta, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập đầy đủ vị trí và mô tả sự cố.');
  END IF;

  SELECT * INTO v_san FROM public.san WHERE id = p_san_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_SAN', 'thong_bao', 'Không tìm thấy sân.');
  END IF;

  -- R11 G2 (đặc tả sửa đổi): ticket do khách báo chờ Lễ tân/Chủ xác nhận rồi mới chặn sân,
  -- tránh khách báo sai làm khóa sân. Ticket nhân viên giữ tùy chọn chặn ngay.
  v_chan := CASE WHEN v_vai_tro = 'khach_hang' THEN false ELSE COALESCE(p_chan_dat_san, true) END;

  v_ma_ticket := 'SC-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));

  INSERT INTO public.su_co (
    ma_ticket, san_id, vi_tri_chi_tiet, muc_do, chan_dat_san, mo_ta,
    trang_thai, nguoi_bao_uid, nguoi_bao_ten, nguoi_bao_vai_tro
  )
  VALUES (
    v_ma_ticket, p_san_id, trim(p_vi_tri_chi_tiet), COALESCE(p_muc_do, 'trung_binh'),
    v_chan, trim(p_mo_ta), 'moi', v_uid, v_ten, v_vai_tro
  )
  RETURNING id INTO v_su_co_id;

  IF v_chan AND v_san.trang_thai <> 'bao_tri' THEN
    UPDATE public.san
    SET trang_thai = 'bao_tri',
        updated_at = now()
    WHERE id = p_san_id;
  END IF;

  -- Phát thông báo nội bộ cho Lễ tân và Chủ trung tâm (idempotent qua ma_chong_trung)
  INSERT INTO public.thong_bao_noi_bo (
    ma_chong_trung, loai, vai_tro_nhan, tieu_de, noi_dung, su_co_id, san_id
  )
  VALUES
    (
      'su_co:' || v_su_co_id::text || ':le_tan', 'su_co_moi', 'le_tan',
      'Ticket sự cố mới ' || v_ma_ticket || ' (' || v_san.ma_san || ')'
        || CASE WHEN v_vai_tro = 'khach_hang' THEN ' – chờ xác nhận' ELSE '' END,
      v_ten || ' báo sự cố tại ' || trim(p_vi_tri_chi_tiet) || ': ' || trim(p_mo_ta),
      v_su_co_id, p_san_id
    ),
    (
      'su_co:' || v_su_co_id::text || ':chu_trung_tam', 'su_co_moi', 'chu_trung_tam',
      'Ticket sự cố mới ' || v_ma_ticket || ' (' || v_san.ma_san || ')'
        || CASE WHEN v_vai_tro = 'khach_hang' THEN ' – chờ xác nhận' ELSE '' END,
      v_ten || ' báo sự cố tại ' || trim(p_vi_tri_chi_tiet) || ': ' || trim(p_mo_ta),
      v_su_co_id, p_san_id
    )
  ON CONFLICT (ma_chong_trung) DO NOTHING;

  SELECT COUNT(*)
  INTO v_luot_anh_huong
  FROM public.luot_dat ld
  WHERE ld.san_id = p_san_id
    AND ld.trang_thai IN ('cho_coc', 'da_xac_nhan')
    AND ld.ket_thuc > now();

  RETURN jsonb_build_object(
    'ok', true,
    'su_co_id', v_su_co_id,
    'ma_ticket', v_ma_ticket,
    'san_trang_thai', CASE WHEN v_chan THEN 'bao_tri' ELSE v_san.trang_thai::text END,
    'cho_xac_nhan', v_vai_tro = 'khach_hang',
    'so_luot_anh_huong', v_luot_anh_huong
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tao_ticket_su_co(uuid, text, public.muc_do_su_co, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_ticket_su_co(uuid, text, public.muc_do_su_co, text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.xac_nhan_ticket_su_co(p_su_co_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_sc public.su_co%ROWTYPE;
  v_luot_anh_huong integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được xác nhận ticket sự cố.');
  END IF;

  SELECT * INTO v_sc FROM public.su_co WHERE id = p_su_co_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy ticket sự cố.');
  END IF;

  IF v_sc.trang_thai = 'da_khac_phuc' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Ticket đã khắc phục, không cần chặn sân.');
  END IF;

  IF v_sc.chan_dat_san THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_XAC_NHAN', 'thong_bao', 'Ticket này đã chặn đặt sân.');
  END IF;

  UPDATE public.su_co
  SET chan_dat_san = true,
      trang_thai = CASE WHEN trang_thai = 'moi' THEN 'dang_xu_ly'::public.trang_thai_su_co ELSE trang_thai END,
      nguoi_xu_ly_id = COALESCE(nguoi_xu_ly_id, v_nv_id),
      updated_at = now()
  WHERE id = p_su_co_id;

  UPDATE public.san
  SET trang_thai = 'bao_tri',
      updated_at = now()
  WHERE id = v_sc.san_id
    AND trang_thai <> 'bao_tri';

  SELECT COUNT(*)
  INTO v_luot_anh_huong
  FROM public.luot_dat ld
  WHERE ld.san_id = v_sc.san_id
    AND ld.trang_thai IN ('cho_coc', 'da_xac_nhan')
    AND ld.ket_thuc > now();

  RETURN jsonb_build_object(
    'ok', true,
    'su_co_id', p_su_co_id,
    'san_trang_thai', 'bao_tri',
    'so_luot_anh_huong', v_luot_anh_huong
  );
END;
$$;

REVOKE ALL ON FUNCTION public.xac_nhan_ticket_su_co(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xac_nhan_ticket_su_co(uuid) TO authenticated;

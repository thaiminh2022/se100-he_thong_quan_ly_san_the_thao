-- R11 C4: chặn khách dời lịch để né phí hủy muộn và cọc tối thiểu.
-- Đặc tả C4: dời/hủy "theo chính sách đã lưu cùng lượt đặt". Bản cũ cho khách dời lượt sắp diễn ra
-- ra xa rồi hủy miễn phí, hoặc dời lượt đã xác nhận sang khung đắt hơn mà không bù cọc.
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
  v_gio_huy_mien_phi integer := 24;
  v_da_thu_rong integer := 0;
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

  -- R11 C4: khách không tự dời lượt đã vào khung hủy muộn (theo chính sách chụp lúc đặt),
  -- nếu không có thể dời ra xa rồi hủy để né phí hủy. Nhân viên quầy vẫn được dời.
  v_gio_huy_mien_phi := COALESCE((v_ld.ban_chup_chinh_sach ->> 'gio_huy_mien_phi')::integer, 24);
  IF NOT v_la_nv_quay AND (v_ld.bat_dau - now()) < make_interval(hours => v_gio_huy_mien_phi) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'QUA_HAN_DOI_LICH',
      'thong_bao', format('Lượt đặt còn dưới %s giờ nên không thể tự dời lịch. Vui lòng liên hệ lễ tân.', v_gio_huy_mien_phi)
    );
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
  IF v_ngay_choi > v_hom_nay + v_dat_truoc_toi_da_ngay AND v_ld.lich_lap_lai_id IS NULL THEN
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

  -- R11 C4: lượt đã xác nhận không được khách dời sang khung có cọc tối thiểu lớn hơn số đã trả.
  IF NOT v_la_nv_quay AND v_ld.trang_thai = 'da_xac_nhan' THEN
    SELECT COALESCE(SUM(CASE WHEN tt.loai = 'thu' THEN tt.so_tien WHEN tt.loai = 'hoan' THEN -tt.so_tien ELSE 0 END), 0)
    INTO v_da_thu_rong
    FROM public.thanh_toan tt
    WHERE tt.luot_dat_id = p_luot_dat_id AND tt.trang_thai = 'thanh_cong';

    IF v_tien_coc > v_da_thu_rong THEN
      RETURN jsonb_build_object(
        'ok', false,
        'ma_loi', 'THIEU_COC_DOI_LICH',
        'thong_bao', format('Khung giờ mới cần cọc tối thiểu %s đ, bạn mới thanh toán %s đ. Vui lòng liên hệ lễ tân.', v_tien_coc, v_da_thu_rong)
      );
    END IF;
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
        dem_ve_sinh_phut_chup = COALESCE(v_san.dem_ve_sinh_phut, 0),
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
        'thong_bao', 'Khung giờ mới đã có người đặt, đang bảo trì hoặc không đủ đệm vệ sinh. Lịch cũ được giữ nguyên.'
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

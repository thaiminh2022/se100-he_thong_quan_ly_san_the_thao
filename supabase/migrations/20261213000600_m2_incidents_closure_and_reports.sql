-- Milestone 2 (#28, #29, #30, #33): Ticket sự cố (G2, T10), xử lý lượt bị ảnh hưởng khi đóng sân (G3, T10),
-- và báo cáo tổng hợp thực tế cho Chủ trung tâm & Kế toán (I1, I2, I3, T12, T16).
SET search_path TO public, extensions;

-- 1. Tạo ticket sự cố (nhân viên hoặc khách hàng) -> tự chuyển sân sang Bảo trì nếu chặn đặt sân (G2, T10)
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

  v_ma_ticket := 'SC-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));

  INSERT INTO public.su_co (
    ma_ticket,
    san_id,
    vi_tri_chi_tiet,
    muc_do,
    chan_dat_san,
    mo_ta,
    trang_thai,
    nguoi_bao_uid,
    nguoi_bao_ten,
    nguoi_bao_vai_tro
  )
  VALUES (
    v_ma_ticket,
    p_san_id,
    trim(p_vi_tri_chi_tiet),
    COALESCE(p_muc_do, 'trung_binh'),
    COALESCE(p_chan_dat_san, true),
    trim(p_mo_ta),
    'moi',
    v_uid,
    v_ten,
    v_vai_tro
  )
  RETURNING id INTO v_su_co_id;

  IF COALESCE(p_chan_dat_san, true) = true AND v_san.trang_thai <> 'bao_tri' THEN
    UPDATE public.san
    SET trang_thai = 'bao_tri',
        updated_at = now()
    WHERE id = p_san_id;
  END IF;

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
    'san_trang_thai', CASE WHEN COALESCE(p_chan_dat_san, true) THEN 'bao_tri' ELSE v_san.trang_thai::text END,
    'so_luot_anh_huong', v_luot_anh_huong
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tao_ticket_su_co(uuid, text, public.muc_do_su_co, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_ticket_su_co(uuid, text, public.muc_do_su_co, text, boolean) TO authenticated;

-- 2. Cập nhật / khắc phục ticket sự cố (G2, T10)
-- Không mở lại sân nếu còn ticket chặn đặt sân khác chưa khắc phục!
CREATE OR REPLACE FUNCTION public.cap_nhat_ticket_su_co(
  p_su_co_id uuid,
  p_trang_thai public.trang_thai_su_co,
  p_ket_qua_xu_ly text DEFAULT NULL,
  p_chi_phi integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv public.nhan_vien%ROWTYPE;
  v_sc public.su_co%ROWTYPE;
  v_con_ticket_chan boolean := false;
  v_san_trang_thai_moi text := NULL;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ nhân viên mới được cập nhật ticket sự cố.');
  END IF;

  IF p_trang_thai = 'da_khac_phuc' AND v_nv.vai_tro NOT IN ('chu_trung_tam', 'le_tan') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được đóng ticket Đã khắc phục.');
  END IF;

  IF p_chi_phi IS NULL OR p_chi_phi < 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Chi phí xử lý không được âm.');
  END IF;

  SELECT * INTO v_sc FROM public.su_co WHERE id = p_su_co_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy ticket sự cố.');
  END IF;

  UPDATE public.su_co
  SET trang_thai = p_trang_thai,
      nguoi_xu_ly_id = v_nv.id,
      chi_phi = COALESCE(p_chi_phi, chi_phi),
      ket_qua_xu_ly = COALESCE(NULLIF(trim(COALESCE(p_ket_qua_xu_ly, '')), ''), ket_qua_xu_ly),
      thoi_diem_khac_phuc = CASE WHEN p_trang_thai = 'da_khac_phuc' THEN now() ELSE thoi_diem_khac_phuc END,
      updated_at = now()
  WHERE id = p_su_co_id;

  IF p_trang_thai = 'da_khac_phuc' THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.su_co sc2
      WHERE sc2.san_id = v_sc.san_id
        AND sc2.id <> p_su_co_id
        AND sc2.chan_dat_san = true
        AND sc2.trang_thai <> 'da_khac_phuc'
    )
    INTO v_con_ticket_chan;

    IF NOT v_con_ticket_chan THEN
      UPDATE public.san
      SET trang_thai = 'trong',
          updated_at = now()
      WHERE id = v_sc.san_id
        AND trang_thai = 'bao_tri';
      v_san_trang_thai_moi := 'trong';
    ELSE
      v_san_trang_thai_moi := 'bao_tri';
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'su_co_id', p_su_co_id,
    'trang_thai', p_trang_thai,
    'con_ticket_chan', v_con_ticket_chan,
    'san_trang_thai', v_san_trang_thai_moi
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_ticket_su_co(uuid, public.trang_thai_su_co, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_ticket_su_co(uuid, public.trang_thai_su_co, text, integer) TO authenticated;

-- 3. Xử lý lượt đặt bị ảnh hưởng khi đóng sân (G3, T10):
--    - doi_san_gio: gọi cùng cơ chế dời lịch nguyên vẹn
--    - huy_hoan_tien: hủy miễn phí (phi_huy = 0) và tạo yêu cầu hoàn toàn bộ tiền đã thu
--    - cong_vi_diem: hủy lượt + cộng điểm bù vào khach_hang.diem_tich_luy
CREATE OR REPLACE FUNCTION public.xu_ly_luot_bi_anh_huong(
  p_san_id uuid,
  p_su_co_id uuid,
  p_luot_dat_id uuid,
  p_phuong_an public.phuong_an_xu_ly_anh_huong,
  p_san_moi_id uuid DEFAULT NULL,
  p_bat_dau_moi timestamptz DEFAULT NULL,
  p_ket_thuc_moi timestamptz DEFAULT NULL,
  p_diem_bu integer DEFAULT 0,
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
  v_ld public.luot_dat%ROWTYPE;
  v_res jsonb;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_net_thu integer := 0;
  v_yeu_cau_id uuid := NULL;
  v_ma_yeu_cau text := NULL;
  v_diem_bu integer := GREATEST(0, COALESCE(p_diem_bu, 0));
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
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được xử lý lượt bị ảnh hưởng.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.san_id <> p_san_id THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Lượt đặt không thuộc sân đang đóng.');
  END IF;

  IF v_ld.trang_thai NOT IN ('cho_coc', 'da_xac_nhan') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Lượt đặt không ở trạng thái có thể xử lý.');
  END IF;

  IF p_phuong_an = 'doi_san_gio' THEN
    v_res := public.doi_lich_dat_san(p_luot_dat_id, p_san_moi_id, p_bat_dau_moi, p_ket_thuc_moi, p_ghi_chu);
    IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
      RETURN v_res;
    END IF;
  ELSIF p_phuong_an = 'huy_hoan_tien' THEN
    SELECT
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
    INTO v_tong_thu, v_tong_hoan
    FROM public.thanh_toan tt
    WHERE tt.luot_dat_id = p_luot_dat_id;

    v_net_thu := GREATEST(0, v_tong_thu - v_tong_hoan);

    UPDATE public.luot_dat
    SET trang_thai = 'da_huy',
        ly_do_huy = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Đóng sân bảo trì / sự cố'),
        phi_huy = 0,
        updated_at = now()
    WHERE id = p_luot_dat_id;

    IF v_net_thu > 0 THEN
      v_ma_yeu_cau := 'HT-DS-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDD') || '-'
        || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

      INSERT INTO public.yeu_cau_hoan_tien (
        ma_yeu_cau, luot_dat_id, so_tien, ly_do, nguon_goc, trang_thai, nguoi_yeu_cau_id, nguoi_yeu_cau_uid
      )
      VALUES (
        v_ma_yeu_cau, p_luot_dat_id, v_net_thu,
        COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Hoàn tiền 100% do đóng sân ' || v_ld.ma_dat),
        'dong_san', 'cho_duyet', v_nv_id, v_uid
      )
      RETURNING id INTO v_yeu_cau_id;
    END IF;

    PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  ELSIF p_phuong_an = 'cong_vi_diem' THEN
    IF v_diem_bu <= 0 THEN
      -- Mặc định quy đổi 1 điểm / 1.000đ tiền đã thu hoặc tối thiểu 100 điểm
      SELECT COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0)
      INTO v_tong_thu
      FROM public.thanh_toan tt
      WHERE tt.luot_dat_id = p_luot_dat_id;
      v_diem_bu := GREATEST(100, (GREATEST(v_tong_thu, v_ld.tien_coc_yeu_cau) / 1000));
    END IF;

    UPDATE public.luot_dat
    SET trang_thai = 'da_huy',
        ly_do_huy = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Đóng sân — cộng ví điểm bù'),
        phi_huy = 0,
        updated_at = now()
    WHERE id = p_luot_dat_id;

    UPDATE public.khach_hang
    SET diem_tich_luy = diem_tich_luy + v_diem_bu,
        updated_at = now()
    WHERE id = v_ld.khach_hang_id;

    PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  END IF;

  INSERT INTO public.xu_ly_luot_anh_huong (
    su_co_id, san_id, luot_dat_id, phuong_an, yeu_cau_hoan_tien_id, diem_bu, nhan_vien_id, ghi_chu
  )
  VALUES (
    p_su_co_id, p_san_id, p_luot_dat_id, p_phuong_an, v_yeu_cau_id, v_diem_bu, v_nv_id,
    NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  );

  RETURN jsonb_build_object(
    'ok', true,
    'luot_dat_id', p_luot_dat_id,
    'phuong_an', p_phuong_an,
    'yeu_cau_hoan_tien_id', v_yeu_cau_id,
    'ma_yeu_cau', v_ma_yeu_cau,
    'diem_bu', v_diem_bu
  );
END;
$$;

REVOKE ALL ON FUNCTION public.xu_ly_luot_bi_anh_huong(uuid, uuid, uuid, public.phuong_an_xu_ly_anh_huong, uuid, timestamptz, timestamptz, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xu_ly_luot_bi_anh_huong(uuid, uuid, uuid, public.phuong_an_xu_ly_anh_huong, uuid, timestamptz, timestamptz, integer, text) TO authenticated;

-- 4. Báo cáo tổng hợp thực tế cho Chủ trung tâm & Kế toán (I1, I2, I3, T12, T16)
--    Từ chối mọi vai trò khác với SQLSTATE 42501.
CREATE OR REPLACE FUNCTION public.bao_cao_tong_hop(
  p_tu_ngay date,
  p_den_ngay date,
  p_loai_ky text DEFAULT 'ngay'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_so_ngay integer;
  v_tong_san integer := 0;
  v_san_hoat_dong integer := 0;
  v_gio_mo_moi_san numeric := 16.0;
  v_tong_gio_mo_tat_ca numeric := 0;
  v_tong_gio_mo_hoat_dong numeric := 0;

  v_so_luot_hoan_thanh integer := 0;
  v_doanh_thu_san bigint := 0;
  v_tong_gio_ban numeric := 0;
  v_gio_thap_diem numeric := 0;
  v_gio_cao_diem numeric := 0;
  v_doanh_thu_thap_diem bigint := 0;
  v_doanh_thu_cao_diem bigint := 0;

  v_tong_thu bigint := 0;
  v_tong_hoan bigint := 0;
  v_thuc_thu_rong bigint := 0;

  v_theo_ky jsonb := '[]'::jsonb;
  v_theo_mon jsonb := '[]'::jsonb;
  v_theo_san jsonb := '[]'::jsonb;
  v_theo_phuong_thuc jsonb := '[]'::jsonb;
  v_theo_nhan_vien jsonb := '[]'::jsonb;
  v_doi_soat_ca jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]) THEN
    RAISE EXCEPTION 'Không có quyền truy cập báo cáo doanh thu và đối soát.'
      USING ERRCODE = '42501';
  END IF;

  IF p_tu_ngay IS NULL OR p_den_ngay IS NULL OR p_tu_ngay > p_den_ngay THEN
    RAISE EXCEPTION 'Khoảng ngày báo cáo không hợp lệ.'
      USING ERRCODE = '22023';
  END IF;

  v_so_ngay := (p_den_ngay - p_tu_ngay) + 1;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE s.trang_thai <> 'bao_tri')
  INTO v_tong_san, v_san_hoat_dong
  FROM public.san s;

  SELECT COALESCE(AVG((g.gio_dong_phut - g.gio_mo_phut) / 60.0) FILTER (WHERE g.dang_mo_cua), 16.0)
  INTO v_gio_mo_moi_san
  FROM public.gio_mo_cua g
  WHERE g.hieu_luc_tu <= p_den_ngay
    AND (g.het_han_tu IS NULL OR g.het_han_tu > p_tu_ngay);

  v_tong_gio_mo_tat_ca := ROUND(v_tong_san * v_gio_mo_moi_san * v_so_ngay, 2);
  v_tong_gio_mo_hoat_dong := ROUND(v_san_hoat_dong * v_gio_mo_moi_san * v_so_ngay, 2);

  -- Tổng quan lượt hoàn thành trong kỳ theo giờ Việt Nam
  WITH luot_trong_ky AS (
    SELECT
      ld.id,
      ld.san_id,
      s.ma_san,
      s.ten_san,
      s.loai_mon,
      ld.tien_san,
      (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh') AS bd_local,
      (ld.ket_thuc AT TIME ZONE 'Asia/Ho_Chi_Minh') AS kt_local,
      (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay_local,
      EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0 AS tong_gio,
      GREATEST(
        0,
        EXTRACT(EPOCH FROM (
          LEAST(ld.ket_thuc AT TIME ZONE 'Asia/Ho_Chi_Minh', ((ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + time '17:00'))
          - GREATEST(ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh', ((ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + time '06:00'))
        )) / 3600.0
      ) AS gio_td,
      GREATEST(
        0,
        EXTRACT(EPOCH FROM (
          LEAST(ld.ket_thuc AT TIME ZONE 'Asia/Ho_Chi_Minh', ((ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + time '22:00'))
          - GREATEST(ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh', ((ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + time '17:00'))
        )) / 3600.0
      ) AS gio_cd
    FROM public.luot_dat ld
    JOIN public.san s ON s.id = ld.san_id
    WHERE ld.trang_thai = 'hoan_thanh'
      AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
  )
  SELECT
    COUNT(*)::integer,
    COALESCE(SUM(tien_san), 0)::bigint,
    ROUND(COALESCE(SUM(tong_gio), 0), 2),
    ROUND(COALESCE(SUM(gio_td), 0), 2),
    ROUND(COALESCE(SUM(gio_cd), 0), 2),
    COALESCE(SUM(CASE WHEN gio_cd = 0 THEN tien_san WHEN gio_td = 0 THEN 0 ELSE ROUND(tien_san * (gio_td / tong_gio)) END), 0)::bigint,
    COALESCE(SUM(CASE WHEN gio_td = 0 THEN tien_san WHEN gio_cd = 0 THEN 0 ELSE tien_san - ROUND(tien_san * (gio_td / tong_gio)) END), 0)::bigint
  INTO
    v_so_luot_hoan_thanh,
    v_doanh_thu_san,
    v_tong_gio_ban,
    v_gio_thap_diem,
    v_gio_cao_diem,
    v_doanh_thu_thap_diem,
    v_doanh_thu_cao_diem
  FROM luot_trong_ky;

  -- Phân rã theo kỳ (ngày / tuần / tháng)
  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.ky), '[]'::jsonb)
  INTO v_theo_ky
  FROM (
    SELECT
      CASE p_loai_ky
        WHEN 'thang' THEN to_char((ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 'YYYY-MM')
        WHEN 'tuan' THEN to_char(date_trunc('week', (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date), 'YYYY-MM-DD')
        ELSE to_char((ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 'YYYY-MM-DD')
      END AS ky,
      COUNT(*)::integer AS so_luot,
      ROUND(COALESCE(SUM(EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0), 0), 2) AS gio_ban,
      COALESCE(SUM(ld.tien_san), 0)::bigint AS doanh_thu_san
    FROM public.luot_dat ld
    WHERE ld.trang_thai = 'hoan_thanh'
      AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    GROUP BY 1
  ) t;

  -- Phân rã theo môn
  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.loai_mon), '[]'::jsonb)
  INTO v_theo_mon
  FROM (
    SELECT
      s.loai_mon,
      COUNT(*)::integer AS so_luot,
      ROUND(COALESCE(SUM(EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0), 0), 2) AS gio_ban,
      COALESCE(SUM(ld.tien_san), 0)::bigint AS doanh_thu_san
    FROM public.luot_dat ld
    JOIN public.san s ON s.id = ld.san_id
    WHERE ld.trang_thai = 'hoan_thanh'
      AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    GROUP BY s.loai_mon
  ) t;

  -- Phân rã theo sân
  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.doanh_thu_san DESC, t.ma_san), '[]'::jsonb)
  INTO v_theo_san
  FROM (
    SELECT
      s.id AS san_id,
      s.ma_san,
      s.ten_san,
      s.loai_mon,
      COUNT(*)::integer AS so_luot,
      ROUND(COALESCE(SUM(EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0), 0), 2) AS gio_ban,
      COALESCE(SUM(ld.tien_san), 0)::bigint AS doanh_thu_san
    FROM public.luot_dat ld
    JOIN public.san s ON s.id = ld.san_id
    WHERE ld.trang_thai = 'hoan_thanh'
      AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    GROUP BY s.id, s.ma_san, s.ten_san, s.loai_mon
  ) t;

  -- Thu - hoàn - thực thu ròng từ thanh_toan
  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0)::bigint,
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)::bigint
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan tt
  WHERE (tt.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay;

  v_thuc_thu_rong := v_tong_thu - v_tong_hoan;

  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.tong_thu DESC), '[]'::jsonb)
  INTO v_theo_phuong_thuc
  FROM (
    SELECT
      tt.phuong_thuc,
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0)::bigint AS tong_thu,
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)::bigint AS tong_hoan,
      (
        COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0)
        - COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
      )::bigint AS thuc_thu_rong
    FROM public.thanh_toan tt
    WHERE (tt.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    GROUP BY tt.phuong_thuc
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.tong_thu DESC), '[]'::jsonb)
  INTO v_theo_nhan_vien
  FROM (
    SELECT
      COALESCE(nv.ho_ten, 'Hệ thống / Online') AS ten_nhan_vien,
      COALESCE(nv.ma_nhan_vien, 'SYSTEM') AS ma_nhan_vien,
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0)::bigint AS tong_thu,
      COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)::bigint AS tong_hoan
    FROM public.thanh_toan tt
    LEFT JOIN public.nhan_vien nv ON nv.id = tt.thu_ngan_id
    WHERE (tt.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
    GROUP BY nv.id, nv.ho_ten, nv.ma_nhan_vien
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.thoi_diem_mo DESC), '[]'::jsonb)
  INTO v_doi_soat_ca
  FROM (
    SELECT
      cl.id,
      cl.ma_ca,
      nv.ho_ten AS nhan_vien_ten,
      cl.thoi_diem_mo,
      cl.thoi_diem_chot,
      cl.trang_thai,
      cl.tien_mat_dau_ca,
      cl.du_kien_tien_mat,
      cl.du_kien_pos,
      cl.du_kien_qr,
      cl.thuc_te_tien_mat,
      cl.thuc_te_pos,
      cl.thuc_te_qr,
      cl.chenh_lech_tien_mat,
      cl.chenh_lech_pos,
      cl.chenh_lech_qr,
      cl.ly_do_chenh_lech,
      cl.trang_thai_xu_ly
    FROM public.ca_lam cl
    JOIN public.nhan_vien nv ON nv.id = cl.nhan_vien_id
    WHERE (cl.thoi_diem_mo AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN p_tu_ngay AND p_den_ngay
  ) t;

  RETURN jsonb_build_object(
    'ok', true,
    'tu_ngay', p_tu_ngay,
    'den_ngay', p_den_ngay,
    'loai_ky', p_loai_ky,
    'tong_quan', jsonb_build_object(
      'so_luot_hoan_thanh', v_so_luot_hoan_thanh,
      'doanh_thu_san', v_doanh_thu_san,
      'tong_gio_ban', v_tong_gio_ban,
      'tong_gio_mo_tat_ca_san', v_tong_gio_mo_tat_ca,
      'tong_gio_mo_san_hoat_dong', v_tong_gio_mo_hoat_dong,
      'ty_le_lap_day_tat_ca_san', CASE WHEN v_tong_gio_mo_tat_ca > 0 THEN ROUND((v_tong_gio_ban / v_tong_gio_mo_tat_ca) * 100.0, 2) ELSE 0 END,
      'ty_le_lap_day_san_hoat_dong', CASE WHEN v_tong_gio_mo_hoat_dong > 0 THEN ROUND((v_tong_gio_ban / v_tong_gio_mo_hoat_dong) * 100.0, 2) ELSE 0 END,
      'gio_thap_diem', v_gio_thap_diem,
      'gio_cao_diem', v_gio_cao_diem,
      'doanh_thu_thap_diem', v_doanh_thu_thap_diem,
      'doanh_thu_cao_diem', v_doanh_thu_cao_diem,
      'tong_thu', v_tong_thu,
      'tong_hoan', v_tong_hoan,
      'thuc_thu_rong', v_thuc_thu_rong
    ),
    'theo_ky', v_theo_ky,
    'theo_mon', v_theo_mon,
    'theo_san', v_theo_san,
    'theo_phuong_thuc', v_theo_phuong_thuc,
    'theo_nhan_vien', v_theo_nhan_vien,
    'doi_soat_ca', v_doi_soat_ca
  );
END;
$$;

REVOKE ALL ON FUNCTION public.bao_cao_tong_hop(date, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bao_cao_tong_hop(date, date, text) TO authenticated;

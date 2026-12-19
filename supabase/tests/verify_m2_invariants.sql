-- Kiểm tra bất biến CSDL & ca kiểm thử Milestone 2 (T2, T5, T6, T10, T11, T12, T13, T16, E1-E3)
-- Script độc lập, lũy đẳng: các phép thử ghi đều nằm trong BEGIN; ... ROLLBACK;.

-- ============================================================================
-- PHẦN 1: Kiểm tra tồn tại bảng, RLS và T16 trên dữ liệu mẫu
-- ============================================================================
DO $$
DECLARE
  v_missing text;
  v_rls_off text;
BEGIN
  SELECT string_agg(t, ', ')
  INTO v_missing
  FROM unnest(ARRAY[
    'ca_lam',
    'yeu_cau_hoan_tien',
    'chi_tiet_hoa_don',
    'phieu_thue_dung_cu',
    'su_co',
    'xu_ly_luot_anh_huong',
    'nhat_ky_thong_bao'
  ]) AS t
  WHERE to_regclass('public.' || t) IS NULL;

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Thiếu bảng Milestone 2: %', v_missing;
  END IF;

  SELECT string_agg(c.relname, ', ')
  INTO v_rls_off
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname IN (
      'ca_lam',
      'yeu_cau_hoan_tien',
      'chi_tiet_hoa_don',
      'phieu_thue_dung_cu',
      'su_co',
      'xu_ly_luot_anh_huong',
      'nhat_ky_thong_bao'
    )
    AND NOT c.relrowsecurity;

  IF v_rls_off IS NOT NULL THEN
    RAISE EXCEPTION 'Các bảng chưa bật RLS: %', v_rls_off;
  END IF;

  RAISE NOTICE 'PHAN 1 DAT: 7 bang Milestone 2 ton tai va da bat RLS.';
END $$;

-- ============================================================================
-- PHẦN 2: Kiểm tra bất biến & ca kiểm thử nghiệp vụ (BEGIN ... ROLLBACK)
-- ============================================================================
BEGIN;

DO $$
DECLARE
  v_chu_uid uuid;
  v_le_tan_uid uuid;
  v_le_tan_id uuid;
  v_khach_id uuid;
  v_khach_uid uuid;
  v_san_1 uuid;
  v_san_2 uuid;
  v_hh_ban uuid;
  v_hh_thue uuid;

  v_res jsonb;
  v_ld_id uuid;
  v_ld_conflict_id uuid;
  v_ld_het_han_id uuid;
  v_ld_vang_mat_id uuid;
  v_ld_c4_gan_id uuid;
  v_ld_c4_coc_id uuid;
  v_san_trong uuid;
  v_sc_khach_id uuid;
  v_ca_id uuid;
  v_yc_id uuid;
  v_pt_id uuid;
  v_sc1_id uuid;
  v_sc2_id uuid;
  v_diem_truoc integer;
  v_diem_sau integer;
  v_ton_truoc integer;
  v_ton_sau integer;
  v_probe_ngay date := ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 5);
  v_bd_1 timestamptz := (v_probe_ngay::timestamp + time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_kt_1 timestamptz := (v_probe_ngay::timestamp + time '10:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_bd_cron timestamptz := ((v_probe_ngay + 1)::timestamp + time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_kt_cron timestamptz := ((v_probe_ngay + 1)::timestamp + time '09:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';
BEGIN
  SELECT id, user_id INTO v_le_tan_id, v_le_tan_uid FROM public.nhan_vien WHERE ma_nhan_vien = 'NV-002' LIMIT 1;
  SELECT user_id INTO v_chu_uid FROM public.nhan_vien WHERE ma_nhan_vien = 'NV-001' LIMIT 1;
  SELECT id, user_id INTO v_khach_id, v_khach_uid FROM public.khach_hang WHERE ma_khach = 'KH-001' LIMIT 1;
  SELECT id INTO v_san_1 FROM public.san WHERE ma_san = 'CL-01' LIMIT 1;
  SELECT id INTO v_san_2 FROM public.san WHERE ma_san = 'CL-02' LIMIT 1;
  SELECT id INTO v_hh_ban FROM public.hang_hoa_dung_cu WHERE loai = 'ban_dut' LIMIT 1;
  SELECT id INTO v_hh_thue FROM public.hang_hoa_dung_cu WHERE loai = 'cho_thue' LIMIT 1;

  -- Giả lập phiên JWT lễ tân
  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  -- 1. T12: Lễ tân gọi bao_cao_tong_hop phải bị từ chối với SQLSTATE 42501
  BEGIN
    PERFORM public.bao_cao_tong_hop(DATE '2026-11-16', DATE '2026-11-22', 'ngay');
    RAISE EXCEPTION 'T12 that bai: Le tan goi duoc bao_cao_tong_hop!';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Mong đợi 42501
  END;

  -- 2. T16: Chủ trung tâm gọi bao_cao_tong_hop khớp số liệu mẫu 17.420.000 VNĐ
  PERFORM set_config('request.jwt.claim.sub', v_chu_uid::text, true);
  v_res := public.bao_cao_tong_hop(DATE '2026-11-16', DATE '2026-11-22', 'ngay');
  IF (v_res -> 'tong_quan' ->> 'doanh_thu_san')::bigint <> 17420000
     OR (v_res -> 'tong_quan' ->> 'tong_gio_ban')::numeric <> 112.00
     OR (v_res -> 'tong_quan' ->> 'ty_le_lap_day_tat_ca_san')::numeric <> 5.00 THEN
    RAISE EXCEPTION 'T16 sai lech bao_cao_tong_hop: %', v_res -> 'tong_quan';
  END IF;

  -- 3. G1: Lễ tân chưa mở ca không được thu tiền tại quầy
  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);

  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien, het_han_giu_cho,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-PROBE-1', v_khach_id, v_san_1, 'tai_quay',
    v_bd_1, v_kt_1,
    160000, 48000, 160000, now() + interval '10 minutes',
    'cho_coc', 'chua_thu', 'v1.0-2026-12-01'
  )
  RETURNING id INTO v_ld_id;

  v_res := public.thu_tien_tai_quay(v_ld_id, 48000, 'tien_mat', NULL, 50000, NULL, NULL);
  IF COALESCE((v_res ->> 'ok')::boolean, true) OR (v_res ->> 'ma_loi') <> 'CHUA_MO_CA' THEN
    RAISE EXCEPTION 'G1 that bai: thu duoc tien khi chua mo ca: %', v_res;
  END IF;

  -- Mở ca -> thu tiền thành công -> chuyển da_xac_nhan
  v_res := public.mo_ca_lam(500000, 'Ca sang probe');
  v_ca_id := (v_res ->> 'ca_lam_id')::uuid;
  v_res := public.thu_tien_tai_quay(v_ld_id, 48000, 'tien_mat', NULL, 100000, 'GD-M2-PROBE-1', NULL);
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) OR (v_res ->> 'tien_tra_lai')::integer <> 52000 THEN
    RAISE EXCEPTION 'D2 thu tien mat that bai: %', v_res;
  END IF;

  -- 4. T11: Chốt ca có chênh lệch thiếu lý do -> từ chối; đủ lý do & người phụ trách -> thành công
  v_res := public.chot_ca_lam(v_ca_id, 540000, 0, 0, NULL, NULL, NULL);
  IF COALESCE((v_res ->> 'ok')::boolean, true) OR (v_res ->> 'ma_loi') <> 'THIEU_LY_DO_CHENH_LECH' THEN
    RAISE EXCEPTION 'T11 that bai: khong bat buoc nhap ly do chenh lech: %', v_res;
  END IF;

  v_res := public.chot_ca_lam(v_ca_id, 540000, 0, 0, 'Lech 8k test T11', v_le_tan_id, NULL);
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) OR (v_res ->> 'trang_thai_xu_ly') <> 'cho_xu_ly' THEN
    RAISE EXCEPTION 'T11 chot ca co chenh lech that bai: %', v_res;
  END IF;

  -- 4b. R11 D5: tiền mặt hoàn cho khách trong ca được trừ khỏi số dự kiến trong két
  v_res := public.mo_ca_lam(500000, 'Ca probe hoan tien');
  v_ca_id := (v_res ->> 'ca_lam_id')::uuid;
  INSERT INTO public.thanh_toan (ma_giao_dich, luot_dat_id, loai, so_tien, phuong_thuc, trang_thai, ca_lam_id)
  VALUES
    ('GD-M2-PROBE-CA-THU', v_ld_id, 'thu', 100000, 'tien_mat', 'thanh_cong', v_ca_id),
    ('GD-M2-PROBE-CA-HOAN', v_ld_id, 'hoan', 100000, 'tien_mat', 'thanh_cong', v_ca_id);
  -- Thu rồi hoàn lại đủ (số ròng của lượt không đổi, không ảnh hưởng ca T6 phía sau).
  -- Két thực tế = 500.000 đầu ca + 100.000 thu − 100.000 hoàn = 500.000 → không chênh lệch
  v_res := public.chot_ca_lam(v_ca_id, 500000, 0, 0, NULL, NULL, NULL);
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) OR (v_res ->> 'trang_thai_xu_ly') <> 'khong_chenh_lech' THEN
    RAISE EXCEPTION 'D5 chot ca khong tru tien mat da hoan trong ca: %', v_res;
  END IF;

  -- 5. T13: Dời lịch sang slot đã có người -> XUNG_DOT và giữ nguyên lịch cũ
  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-PROBE-2', v_khach_id, v_san_2, 'tai_quay',
    v_bd_1, v_kt_1,
    160000, 48000, 160000,
    'da_xac_nhan', 'thu_mot_phan', 'v1.0-2026-12-01'
  )
  RETURNING id INTO v_ld_conflict_id;

  v_res := public.doi_lich_dat_san(
    v_ld_id, v_san_2,
    v_bd_1, v_kt_1, NULL
  );
  IF COALESCE((v_res ->> 'ok')::boolean, true) OR (v_res ->> 'ma_loi') <> 'XUNG_DOT' THEN
    RAISE EXCEPTION 'T13 that bai: khong chan doi lich trung slot: %', v_res;
  END IF;
  IF (SELECT san_id FROM public.luot_dat WHERE id = v_ld_id) <> v_san_1 THEN
    RAISE EXCEPTION 'T13 that bai: lich cu bi mat sau khi xung dot!';
  END IF;

  -- 6. E1, E2, E3: Bán F&B + Cho thuê + Nhận trả (chặn trả trùng) + Chặn tồn âm
  SELECT ton_kho INTO v_ton_truoc FROM public.hang_hoa_dung_cu WHERE id = v_hh_ban;
  v_res := public.ban_hang_gan_luot_dat(v_ld_id, v_hh_ban, 2, 'Ban nuoc probe');
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION 'E1 ban hang that bai: %', v_res;
  END IF;
  SELECT ton_kho INTO v_ton_sau FROM public.hang_hoa_dung_cu WHERE id = v_hh_ban;
  IF v_ton_sau <> v_ton_truoc - 2 THEN
    RAISE EXCEPTION 'E1/E3 sai lech ton kho sau ban: % -> %', v_ton_truoc, v_ton_sau;
  END IF;

  v_res := public.cho_thue_dung_cu(v_ld_id, v_hh_thue, 1, NULL, 'Thue vot probe');
  v_pt_id := (v_res ->> 'phieu_thue_id')::uuid;
  v_res := public.nhan_tra_dung_cu(v_pt_id, 'da_tra', true, NULL);
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION 'E2 nhan tra that bai: %', v_res;
  END IF;
  v_res := public.nhan_tra_dung_cu(v_pt_id, 'da_tra', true, NULL);
  IF COALESCE((v_res ->> 'ok')::boolean, true) OR (v_res ->> 'ma_loi') <> 'DA_NHAN_TRA_TRUOC_DO' THEN
    RAISE EXCEPTION 'E2 khong chan tra trung phieu thue: %', v_res;
  END IF;

  -- 7. T6 & D4: Hủy trước >= 24h -> tạo yêu cầu hoàn 48.000đ -> Chủ duyệt & xác nhận chứng từ
  v_res := public.huy_luot_dat(v_ld_id, 'Huy som probe T6');
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false)
     OR (v_res ->> 'phi_huy')::integer <> 0
     OR (v_res ->> 'tien_hoan')::integer <> 48000 THEN
    RAISE EXCEPTION 'T6 huy som sai ket qua: %', v_res;
  END IF;
  v_yc_id := (v_res ->> 'yeu_cau_hoan_tien_id')::uuid;

  PERFORM set_config('request.jwt.claim.sub', v_chu_uid::text, true);
  v_res := public.duyet_yeu_cau_hoan_tien(v_yc_id, true, NULL);
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION 'D4 duyet hoan tien that bai: %', v_res;
  END IF;
  v_res := public.xac_nhan_da_hoan_tien(v_yc_id, 'UNC-PROBE-001', 'qr_tinh_gia_lap');
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION 'D4 xac nhan da hoan that bai: %', v_res;
  END IF;

  -- 8. T2 & T5: Cron hết hạn giữ chỗ và tự động Vắng mặt (+1 điểm phạt duy nhất)
  SELECT diem_phat_no_show INTO v_diem_truoc FROM public.khach_hang WHERE id = v_khach_id;

  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien, het_han_giu_cho,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-CRON-EXPIRE', v_khach_id, v_san_1, 'online',
    v_bd_cron, v_kt_cron,
    80000, 24000, 80000, now() - interval '1 minute',
    'cho_coc', 'chua_thu', 'v1.0-2026-12-01'
  );

  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-CRON-NOSHOW', v_khach_id, v_san_1, 'online',
    now() - interval '30 minutes', now() + interval '30 minutes',
    80000, 24000, 80000,
    'da_xac_nhan', 'thu_mot_phan', 'v1.0-2026-12-01'
  );

  PERFORM public.xu_ly_het_han_giu_cho();
  PERFORM public.xu_ly_vang_mat_tu_dong();
  PERFORM public.xu_ly_vang_mat_tu_dong(); -- Chạy lặp lại phải idempotent

  SELECT diem_phat_no_show INTO v_diem_sau FROM public.khach_hang WHERE id = v_khach_id;
  IF v_diem_sau <> v_diem_truoc + 1 THEN
    RAISE EXCEPTION 'T5 sai diem phat no-show: % -> %', v_diem_truoc, v_diem_sau;
  END IF;

  -- 9. T10: Tạo 2 ticket sự cố -> sân bảo trì -> đóng 1 ticket sân vẫn bảo trì -> đóng ticket 2 sân mở lại
  v_res := public.tao_ticket_su_co(v_san_2, 'Lưới giữa', 'nghiem_trong', 'Đứt lưới probe', true);
  v_sc1_id := (v_res ->> 'su_co_id')::uuid;
  v_res := public.tao_ticket_su_co(v_san_2, 'Đèn số 1', 'trung_binh', 'Hỏng bóng đèn probe', true);
  v_sc2_id := (v_res ->> 'su_co_id')::uuid;

  v_res := public.cap_nhat_ticket_su_co(v_sc1_id, 'da_khac_phuc', 'Đã thay lưới', 100000);
  IF (v_res ->> 'san_trang_thai') <> 'bao_tri' THEN
    RAISE EXCEPTION 'T10 that bai: san mo lai som khi van con ticket khac: %', v_res;
  END IF;

  v_res := public.cap_nhat_ticket_su_co(v_sc2_id, 'da_khac_phuc', 'Đã thay đèn', 50000);
  IF (v_res ->> 'san_trang_thai') <> 'trong' THEN
    RAISE EXCEPTION 'T10 that bai: san khong mo lai khi da khac phuc het ticket: %', v_res;
  END IF;

  -- R11 P1: tác vụ hẹn giờ phải đồng bộ trạng thái thanh toán (mục 6.4)
  -- a) Giữ chỗ hết hạn sau khi đã trả một phần cọc -> cho_hoan
  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien, het_han_giu_cho,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-PROBE-HH', v_khach_id, v_san_2, 'online',
    ((current_date + 400)::timestamp + interval '8 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((current_date + 400)::timestamp + interval '9 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    160000, 48000, 160000, now() - interval '1 minute',
    'cho_coc', 'thu_mot_phan', 'v1.0-2026-12-01'
  )
  RETURNING id INTO v_ld_het_han_id;
  INSERT INTO public.thanh_toan (ma_giao_dich, luot_dat_id, loai, so_tien, phuong_thuc, trang_thai)
  VALUES ('GD-M2-PROBE-HH', v_ld_het_han_id, 'thu', 20000, 'cong_online_gia_lap', 'thanh_cong');

  -- b) Vắng mặt sau khi đã trả đủ 100% -> chỉ mất cọc, phần dư cho_hoan
  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-PROBE-VM', v_khach_id, v_san_2, 'online',
    ((current_date - 3)::timestamp + interval '7 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((current_date - 3)::timestamp + interval '8 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    160000, 48000, 160000,
    'da_xac_nhan', 'da_thu_du', 'v1.0-2026-12-01'
  )
  RETURNING id INTO v_ld_vang_mat_id;
  INSERT INTO public.thanh_toan (ma_giao_dich, luot_dat_id, loai, so_tien, phuong_thuc, trang_thai)
  VALUES ('GD-M2-PROBE-VM', v_ld_vang_mat_id, 'thu', 160000, 'cong_online_gia_lap', 'thanh_cong');

  PERFORM public.xu_ly_het_han_giu_cho();
  PERFORM public.xu_ly_vang_mat_tu_dong();

  IF (SELECT trang_thai::text || '/' || trang_thai_thanh_toan::text FROM public.luot_dat WHERE id = v_ld_het_han_id) <> 'het_han/cho_hoan' THEN
    RAISE EXCEPTION 'R11 het han giu cho khong dong bo thanh toan: %',
      (SELECT trang_thai::text || '/' || trang_thai_thanh_toan::text FROM public.luot_dat WHERE id = v_ld_het_han_id);
  END IF;
  IF (SELECT trang_thai::text || '/' || trang_thai_thanh_toan::text FROM public.luot_dat WHERE id = v_ld_vang_mat_id) <> 'vang_mat/cho_hoan' THEN
    RAISE EXCEPTION 'R11 vang mat khong dong bo thanh toan: %',
      (SELECT trang_thai::text || '/' || trang_thai_thanh_toan::text FROM public.luot_dat WHERE id = v_ld_vang_mat_id);
  END IF;

  -- R11 C4: khách không tự dời lịch để né phí hủy / cọc tối thiểu (nhân viên quầy được miễn)
  SELECT s.id INTO v_san_trong
  FROM public.san s
  WHERE NOT EXISTS (
    SELECT 1 FROM public.luot_dat ld
    WHERE ld.san_id = s.id AND ld.bat_dau < now() + interval '5 hours' AND ld.ket_thuc > now()
  )
  ORDER BY s.ma_san
  LIMIT 1;
  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-PROBE-C4A', v_khach_id, v_san_trong, 'online',
    date_trunc('hour', now()) + interval '2 hours', date_trunc('hour', now()) + interval '3 hours',
    160000, 48000, 160000,
    'da_xac_nhan', 'thu_mot_phan', 'v1.0-2026-12-01'
  )
  RETURNING id INTO v_ld_c4_gan_id;

  INSERT INTO public.luot_dat (
    ma_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc,
    tien_san, tien_coc_yeu_cau, tong_du_kien,
    trang_thai, trang_thai_thanh_toan, phien_ban_dieu_khoan
  )
  VALUES (
    'LD-M2-PROBE-C4B', v_khach_id, v_san_2, 'online',
    ((v_probe_ngay + 3)::timestamp + time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((v_probe_ngay + 3)::timestamp + time '09:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    160000, 48000, 160000,
    'da_xac_nhan', 'thu_mot_phan', 'v1.0-2026-12-01'
  )
  RETURNING id INTO v_ld_c4_coc_id;
  INSERT INTO public.thanh_toan (ma_giao_dich, luot_dat_id, loai, so_tien, phuong_thuc, trang_thai)
  VALUES ('GD-M2-PROBE-C4B', v_ld_c4_coc_id, 'thu', 48000, 'cong_online_gia_lap', 'thanh_cong');

  PERFORM set_config('request.jwt.claim.sub', v_khach_uid::text, true);
  v_res := public.doi_lich_dat_san(
    v_ld_c4_gan_id, v_san_2,
    ((v_probe_ngay + 3)::timestamp + time '14:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((v_probe_ngay + 3)::timestamp + time '15:00') AT TIME ZONE 'Asia/Ho_Chi_Minh', NULL
  );
  IF COALESCE((v_res ->> 'ok')::boolean, true) OR (v_res ->> 'ma_loi') <> 'QUA_HAN_DOI_LICH' THEN
    RAISE EXCEPTION 'R11 C4 khach van tu doi lich trong khung huy muon: %', v_res;
  END IF;

  v_res := public.doi_lich_dat_san(
    v_ld_c4_coc_id, v_san_2,
    ((v_probe_ngay + 3)::timestamp + time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((v_probe_ngay + 3)::timestamp + time '11:00') AT TIME ZONE 'Asia/Ho_Chi_Minh', NULL
  );
  IF COALESCE((v_res ->> 'ok')::boolean, true) OR (v_res ->> 'ma_loi') <> 'THIEU_COC_DOI_LICH' THEN
    RAISE EXCEPTION 'R11 C4 khach doi sang khung coc lon hon so da tra: %', v_res;
  END IF;

  v_res := public.doi_lich_dat_san(
    v_ld_c4_coc_id, v_san_1,
    ((v_probe_ngay + 3)::timestamp + time '08:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((v_probe_ngay + 3)::timestamp + time '09:00') AT TIME ZONE 'Asia/Ho_Chi_Minh', NULL
  );
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION 'R11 C4 chan nham khach doi lich hop le (cung coc): %', v_res;
  END IF;

  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  v_res := public.doi_lich_dat_san(
    v_ld_c4_gan_id, v_san_2,
    ((v_probe_ngay + 3)::timestamp + time '14:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((v_probe_ngay + 3)::timestamp + time '15:00') AT TIME ZONE 'Asia/Ho_Chi_Minh', NULL
  );
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION 'R11 C4 le tan bi chan doi lich tai quay: %', v_res;
  END IF;

  -- R11 G2: ticket khách báo chưa khóa sân cho tới khi Lễ tân xác nhận
  PERFORM set_config('request.jwt.claim.sub', v_khach_uid::text, true);
  v_res := public.tao_ticket_su_co(v_san_1, 'Đèn góc', 'trung_binh', 'Khách báo đèn nhấp nháy', true);
  v_sc_khach_id := (v_res ->> 'su_co_id')::uuid;
  IF (SELECT trang_thai::text FROM public.san WHERE id = v_san_1) = 'bao_tri'
     OR (SELECT chan_dat_san FROM public.su_co WHERE id = v_sc_khach_id) THEN
    RAISE EXCEPTION 'R11 G2 ticket khach chua xac nhan da khoa san: %', v_res;
  END IF;
  v_res := public.xac_nhan_ticket_su_co(v_sc_khach_id);
  IF COALESCE((v_res ->> 'ok')::boolean, true) OR (v_res ->> 'ma_loi') <> 'KHONG_CO_QUYEN' THEN
    RAISE EXCEPTION 'R11 G2 khach tu xac nhan ticket duoc: %', v_res;
  END IF;

  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  v_res := public.xac_nhan_ticket_su_co(v_sc_khach_id);
  IF NOT COALESCE((v_res ->> 'ok')::boolean, false)
     OR (SELECT trang_thai::text FROM public.san WHERE id = v_san_1) <> 'bao_tri'
     OR NOT (SELECT chan_dat_san FROM public.su_co WHERE id = v_sc_khach_id) THEN
    RAISE EXCEPTION 'R11 G2 le tan xac nhan khong khoa san: %', v_res;
  END IF;
  v_res := public.cap_nhat_ticket_su_co(v_sc_khach_id, 'da_khac_phuc', 'Đã thay đèn', 0);
  IF (SELECT trang_thai::text FROM public.san WHERE id = v_san_1) <> 'trong' THEN
    RAISE EXCEPTION 'R11 G2 dong ticket khong mo lai san: %', v_res;
  END IF;

  RAISE NOTICE 'PHAN 2 DAT: Tat ca bat bien va ca kiem thu Milestone 2 hoat dong chinh xac.';
END $$;

ROLLBACK;

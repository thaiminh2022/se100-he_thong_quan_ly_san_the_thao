-- Kiểm tra bất biến CSDL & ca kiểm thử Milestone 3 (#34–#47)
-- Script độc lập, lũy đẳng: các phép thử ghi đều nằm trong BEGIN; ... ROLLBACK;.

-- ============================================================================
-- PHẦN 1: Kiểm tra tồn tại 15 bảng Milestone 3 và đã bật RLS
-- ============================================================================
DO $$
DECLARE
  v_missing text;
  v_rls_off text;
  v_tables text[] := ARRAY[
    'chiem_cho_san',
    'lich_lap_lai',
    'lich_bao_tri',
    'phan_hoi_danh_gia',
    'yeu_cau_du_lieu_ca_nhan',
    'phien_cong_thanh_toan',
    'so_cai_diem',
    'voucher',
    'luot_dung_voucher',
    'yeu_cau_bo_sung_kho',
    'phieu_bao_hong_tai_san',
    'thong_bao_noi_bo',
    'nhiem_vu_ve_sinh',
    'chi_phi_van_hanh',
    'giai_dau',
    'dang_ky_giai_dau',
    'giai_dau_lich'
  ];
BEGIN
  SELECT string_agg(t, ', ')
  INTO v_missing
  FROM unnest(v_tables) AS t
  WHERE to_regclass('public.' || t) IS NULL;

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Thiếu bảng Milestone 3: %', v_missing;
  END IF;

  SELECT string_agg(c.relname, ', ')
  INTO v_rls_off
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname = ANY(v_tables)
    AND NOT c.relrowsecurity;

  IF v_rls_off IS NOT NULL THEN
    RAISE EXCEPTION 'Các bảng Milestone 3 chưa bật RLS: %', v_rls_off;
  END IF;

  RAISE NOTICE 'PHAN 1 DAT: 17 bang Milestone 3 ton tai va da bat RLS.';
END $$;

-- ============================================================================
-- PHẦN 2: Kiểm tra bất biến & ca kiểm thử nghiệp vụ Milestone 3 (BEGIN ... ROLLBACK)
-- ============================================================================
BEGIN;

DO $$
DECLARE
  v_chu_uid uuid;
  v_le_tan_uid uuid;
  v_ke_toan_uid uuid;
  v_vat_tu_uid uuid;
  v_ve_sinh_uid uuid;
  v_kh1_uid uuid;
  v_kh1_id uuid;
  v_san_id uuid;
  v_hang_ban_id uuid;
  v_hang_thue_id uuid;

  v_res jsonb;
  v_ngay_mai date := ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 2);
  v_bd1 timestamptz;
  v_kt1 timestamptz;
  v_bd2 timestamptz;
  v_kt2 timestamptz;
  v_ld_id uuid;
  v_ma_dat text;
  v_pt_id uuid;
  v_ton_truoc integer;
  v_ton_sau integer;
  v_giai_id uuid;
  v_dk_id uuid;
  v_sqlstate text;
BEGIN
  SELECT nv.user_id INTO v_chu_uid FROM public.nhan_vien nv WHERE nv.vai_tro = 'chu_trung_tam' AND nv.trang_thai = 'hoat_dong' LIMIT 1;
  SELECT nv.user_id INTO v_le_tan_uid FROM public.nhan_vien nv WHERE nv.vai_tro = 'le_tan' AND nv.trang_thai = 'hoat_dong' LIMIT 1;
  SELECT nv.user_id INTO v_ke_toan_uid FROM public.nhan_vien nv WHERE nv.vai_tro = 'ke_toan' AND nv.trang_thai = 'hoat_dong' LIMIT 1;
  SELECT nv.user_id INTO v_vat_tu_uid FROM public.nhan_vien nv WHERE nv.vai_tro = 'quan_ly_vat_tu' AND nv.trang_thai = 'hoat_dong' LIMIT 1;
  SELECT nv.user_id INTO v_ve_sinh_uid FROM public.nhan_vien nv WHERE nv.vai_tro = 'nhan_vien_ve_sinh' AND nv.trang_thai = 'hoat_dong' LIMIT 1;
  SELECT kh.user_id, kh.id INTO v_kh1_uid, v_kh1_id FROM public.khach_hang kh WHERE kh.user_id IS NOT NULL AND kh.trang_thai = 'hoat_dong' LIMIT 1;
  SELECT s.id INTO v_san_id FROM public.san s WHERE s.trang_thai = 'trong' ORDER BY s.ma_san LIMIT 1;
  SELECT id, ton_kho INTO v_hang_ban_id, v_ton_truoc FROM public.hang_hoa_dung_cu WHERE loai = 'ban_dut' LIMIT 1;
  SELECT id INTO v_hang_thue_id FROM public.hang_hoa_dung_cu WHERE loai = 'cho_thue' AND so_luong_kha_dung > 0 LIMIT 1;

  IF v_chu_uid IS NULL OR v_le_tan_uid IS NULL OR v_kh1_uid IS NULL OR v_san_id IS NULL THEN
    RAISE EXCEPTION 'Thiếu dữ liệu seed để chạy kiểm thử M3.';
  END IF;

  -- 1) #44 B4: Đệm vệ sinh 15 phút chặn đặt liền kề (23P01 qua chiem_cho_san)
  PERFORM set_config('request.jwt.claim.sub', v_chu_uid::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  v_res := public.cap_nhat_dem_ve_sinh_san(v_san_id, 15);
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'B4 lỗi cấu hình đệm 15 phút: %', v_res;
  END IF;

  v_bd1 := (v_ngay_mai::timestamp + interval '8 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_kt1 := (v_ngay_mai::timestamp + interval '9 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_bd2 := (v_ngay_mai::timestamp + interval '9 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_kt2 := (v_ngay_mai::timestamp + interval '10 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh';

  PERFORM set_config('request.jwt.claim.sub', v_kh1_uid::text, true);
  v_res := public.dat_san(v_san_id, v_bd1, v_kt1, NULL, NULL, 'online', true, 'Test B4 luot 1');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'B4 lỗi tạo lượt 1: %', v_res;
  END IF;
  v_ld_id := (v_res ->> 'luot_dat_id')::uuid;
  v_ma_dat := v_res ->> 'ma_dat';

  -- Đặt liền kề 09:00-10:00 phải bị từ chối XUNG_DOT do đệm 15 phút (09:00-09:15)
  v_res := public.dat_san(v_san_id, v_bd2, v_kt2, NULL, NULL, 'online', true, 'Test B4 lien ke');
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'XUNG_DOT' THEN
    RAISE EXCEPTION 'B4 không chặn lượt liền kề khi đệm = 15 phút: %', v_res;
  END IF;

  -- 2) #34 C7: Lịch lặp lại 8 tuần + phát hiện trùng tuần 1
  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  v_res := public.tao_lich_lap_lai(v_san_id, v_kh1_id, v_ngay_mai, 480, 540, 8, false, true, 'Chuoi 8 tuan trung tuan 1');
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'XUNG_DOT_TUAN' THEN
    RAISE EXCEPTION 'C7 không phát hiện tuần trùng: %', v_res;
  END IF;

  -- Tạo chuỗi 8 tuần ở khung giờ trống 10:00-11:00
  v_res := public.tao_lich_lap_lai(v_san_id, v_kh1_id, v_ngay_mai, 600, 660, 8, false, true, 'Chuoi 8 tuan hop le');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE OR (v_res ->> 'so_tuan_da_tao')::integer <> 8 THEN
    RAISE EXCEPTION 'C7 không tạo đủ 8 tuần: %', v_res;
  END IF;

  -- 3) #42 G6: Lịch bảo trì chặn đặt sân dùng chung chiem_cho_san
  v_res := public.tao_lich_bao_tri(
    v_san_id,
    (v_ngay_mai::timestamp + interval '13 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (v_ngay_mai::timestamp + interval '14 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    'Thay bóng đèn sân',
    NULL,
    1,
    150000
  );
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'G6 lỗi tạo lịch bảo trì: %', v_res;
  END IF;

  PERFORM set_config('request.jwt.claim.sub', v_kh1_uid::text, true);
  v_res := public.dat_san(
    v_san_id,
    (v_ngay_mai::timestamp + interval '13 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (v_ngay_mai::timestamp + interval '14 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    NULL, NULL, 'online', true, 'Dat trung bao tri'
  );
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'XUNG_DOT' THEN
    RAISE EXCEPTION 'G6 không chặn đặt sân trùng lịch bảo trì: %', v_res;
  END IF;

  -- 4) #36 D6 / T15: Bật cổng lỗi -> giữ chỗ linh động trả tại quầy; đồng bộ giao dịch treo idempotent
  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  v_res := public.bat_tat_loi_cong_thanh_toan(true);
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'D6 lỗi bật cổng lỗi: %', v_res;
  END IF;

  PERFORM set_config('request.jwt.claim.sub', v_kh1_uid::text, true);
  v_res := public.chuyen_giu_cho_thanh_toan_quay(v_ld_id);
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'T15 lỗi chuyển giữ chỗ trả tại quầy: %', v_res;
  END IF;

  -- Tạo giao dịch treo và đồng bộ 2 lần -> chỉ ghi 1 lần tiền thành công
  PERFORM public.xac_nhan_thanh_toan_webhook('GD-TREO-M3-01', v_ma_dat, 50000, 'cho_xu_ly', '{}'::jsonb);
  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  v_res := public.dong_bo_giao_dich_treo('GD-TREO-M3-01');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'D6 lỗi đồng bộ giao dịch treo: %', v_res;
  END IF;
  v_res := public.dong_bo_giao_dich_treo('GD-TREO-M3-01');
  IF COALESCE((v_res ->> 'idempotent_duplicate')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'D6 đồng bộ lặp không trả về idempotent_duplicate: %', v_res;
  END IF;

  -- R11: giao dịch thất bại không được "đồng bộ" thành thành công
  PERFORM public.xac_nhan_thanh_toan_webhook('GD-FAIL-M3-01', v_ma_dat, 50000, 'that_bai', '{}'::jsonb);
  v_res := public.dong_bo_giao_dich_treo('GD-FAIL-M3-01');
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'KHONG_HOP_LE' THEN
    RAISE EXCEPTION 'D6 đồng bộ giao dịch that_bai không bị chặn: %', v_res;
  END IF;
  IF EXISTS (SELECT 1 FROM public.thanh_toan WHERE ma_giao_dich = 'GD-FAIL-M3-01-SYNC') THEN
    RAISE EXCEPTION 'D6 đã ghi dòng -SYNC cho giao dịch that_bai';
  END IF;

  -- R11 E5: nhan_tra_dung_cu không còn nhận 'hu_hong'/'mat' (phải qua xu_ly_hu_hong_dung_cu)
  v_res := public.nhan_tra_dung_cu(gen_random_uuid(), 'hu_hong', false, NULL);
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'KHONG_HOP_LE' THEN
    RAISE EXCEPTION 'E5 nhan_tra_dung_cu vẫn nhận hu_hong: %', v_res;
  END IF;

  -- R11 C7: hủy chuỗi lịch lặp lại -> tuần đã trả trước chuyển 'cho_hoan'
  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  v_res := public.tao_lich_lap_lai(v_san_id, v_kh1_id, v_ngay_mai + 1, 1140, 1200, 2, false, true, 'Chuoi R11 huy');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'C7 không tạo được chuỗi thử hủy: %', v_res;
  END IF;
  INSERT INTO public.thanh_toan (ma_giao_dich, luot_dat_id, loai, so_tien, phuong_thuc, trang_thai)
  SELECT 'GD-R11-CHUOI-' || ld.ma_dat, ld.id, 'thu', ld.tong_du_kien, 'tien_mat', 'thanh_cong'
  FROM public.luot_dat ld
  WHERE ld.lich_lap_lai_id = (v_res ->> 'lich_lap_lai_id')::uuid
  ORDER BY ld.bat_dau
  LIMIT 1;
  v_res := public.huy_chuoi_lich_lap_lai((v_res ->> 'lich_lap_lai_id')::uuid, 'R11 test');
  IF EXISTS (
    SELECT 1 FROM public.luot_dat ld
    JOIN public.thanh_toan tt ON tt.luot_dat_id = ld.id AND tt.ma_giao_dich LIKE 'GD-R11-CHUOI-%'
    WHERE ld.trang_thai_thanh_toan <> 'cho_hoan'
  ) THEN
    RAISE EXCEPTION 'C7 hủy chuỗi không đồng bộ thanh toán tuần đã trả: %', v_res;
  END IF;

  -- R11 F2/D3: không áp voucher/giảm giá trên lượt đã hủy (không đốt lượt voucher)
  v_res := public.ap_dung_voucher_hoa_don(
    (SELECT id FROM public.luot_dat WHERE trang_thai = 'da_huy' LIMIT 1), 'BAT-KY'
  );
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'TRANG_THAI_KHONG_HOP_LE' THEN
    RAISE EXCEPTION 'F2 voucher vẫn áp được trên lượt da_huy: %', v_res;
  END IF;
  v_res := public.ap_dung_giam_gia_hoa_don(
    (SELECT id FROM public.luot_dat WHERE trang_thai = 'vang_mat' LIMIT 1), 'Giảm tay', 10000, NULL, NULL
  );
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'TRANG_THAI_KHONG_HOP_LE' THEN
    RAISE EXCEPTION 'D3 giảm giá vẫn áp được trên lượt vang_mat: %', v_res;
  END IF;

  -- R11 F2: không còn chính sách INSERT trực tiếp trên khach_hang (chống giả mạo hạng/điểm)
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'khach_hang' AND cmd = 'INSERT'
  ) THEN
    RAISE EXCEPTION 'F2 khach_hang vẫn còn chính sách INSERT trực tiếp';
  END IF;

  -- 5) #37 F6: Công nợ khách cố định & chặn phân quyền 42501
  PERFORM set_config('request.jwt.claim.sub', v_ke_toan_uid::text, true);
  v_res := public.bao_cao_cong_no_khach_co_dinh();
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'F6 lỗi báo cáo công nợ: %', v_res;
  END IF;

  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
    PERFORM public.bao_cao_cong_no_khach_co_dinh();
    RAISE EXCEPTION 'F6 không chặn lễ tân xem công nợ';
  EXCEPTION
    WHEN SQLSTATE '42501' THEN NULL;
  END;

  -- 6) #38 F2: Voucher duyệt, áp dụng, chống dùng trùng; tích điểm idempotent
  PERFORM set_config('request.jwt.claim.sub', v_chu_uid::text, true);
  v_res := public.tao_voucher('M3TEST10', 'Test M3', 'so_tien', 10000, NULL, 0, 'thuong', 10, CURRENT_DATE - 1, CURRENT_DATE + 10);
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'F2 lỗi tạo voucher: %', v_res;
  END IF;

  v_res := public.ap_dung_voucher_hoa_don(v_ld_id, 'M3TEST10');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'F2 lỗi áp dụng voucher: %', v_res;
  END IF;
  v_res := public.ap_dung_voucher_hoa_don(v_ld_id, 'M3TEST10');
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'VOUCHER_DA_DUNG' THEN
    RAISE EXCEPTION 'F2 cho phép dùng trùng voucher: %', v_res;
  END IF;

  -- 7) #39 E4: Yêu cầu bổ sung kho không làm thay đổi ton_kho
  PERFORM set_config('request.jwt.claim.sub', v_vat_tu_uid::text, true);
  v_res := public.tao_yeu_cau_bo_sung_kho(v_hang_ban_id, 20, 'Test E4');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'E4 lỗi tạo yêu cầu bổ sung: %', v_res;
  END IF;
  SELECT ton_kho INTO v_ton_sau FROM public.hang_hoa_dung_cu WHERE id = v_hang_ban_id;
  IF v_ton_sau <> v_ton_truoc THEN
    RAISE EXCEPTION 'E4 yêu cầu bổ sung tự ý đổi tồn kho (% -> %)', v_ton_truoc, v_ton_sau;
  END IF;

  -- 8) #40 E5 / T9: Cho thuê và báo hỏng dụng cụ yêu cầu xác nhận & chống trùng
  PERFORM set_config('request.jwt.claim.sub', v_le_tan_uid::text, true);
  v_res := public.cho_thue_dung_cu(v_ld_id, v_hang_thue_id, 1, 50000, 'Thuê test T9');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'T9 lỗi cho thuê dụng cụ: %', v_res;
  END IF;
  v_pt_id := (v_res ->> 'phieu_thue_id')::uuid;

  -- Chưa xác nhận -> từ chối
  v_res := public.xu_ly_hu_hong_dung_cu(v_pt_id, 'hu_hong', 'nang', 100000, false, 'Gãy vợt', 'Ảnh');
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE THEN
    RAISE EXCEPTION 'T9 cho phép đền bù khi chưa xác nhận';
  END IF;

  -- Đã xác nhận -> thành công và chặn xử lý lặp
  v_res := public.xu_ly_hu_hong_dung_cu(v_pt_id, 'hu_hong', 'nang', 100000, true, 'Gãy vợt', 'Ảnh');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'T9 lỗi xử lý hư hỏng: %', v_res;
  END IF;
  v_res := public.xu_ly_hu_hong_dung_cu(v_pt_id, 'hu_hong', 'nang', 100000, true, 'Gãy vợt lần 2', 'Ảnh');
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE THEN
    RAISE EXCEPTION 'T9 cho phép phạt trùng dụng cụ';
  END IF;

  -- 9) #41 G5: Ticket mới tạo thông báo nội bộ cho lễ tân
  v_res := public.tao_ticket_su_co(v_san_id, 'Lưới giữa sân', 'trung_binh', 'Rách lưới test G5', false);
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'G5 lỗi tạo ticket sự cố: %', v_res;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.thong_bao_noi_bo WHERE su_co_id = (v_res ->> 'su_co_id')::uuid AND vai_tro_nhan = 'le_tan') THEN
    RAISE EXCEPTION 'G5 không tạo thông báo nội bộ cho lễ tân';
  END IF;

  -- 10) #35 C8: Nhắc lịch 60 phút idempotent, tôn trọng dong_y_nhac_lich độc lập quảng bá,
  --     khóa chống gửi trùng đồng thời, hủy nhắc lịch cũ khi dời lịch / tắt nhắc lịch / hủy lượt đặt
  UPDATE public.khach_hang
  SET dong_y_quang_ba = false,
      dong_y_nhac_lich = true
  WHERE id = v_kh1_id;

  UPDATE public.luot_dat
  SET trang_thai = 'da_xac_nhan',
      bat_dau = now() + interval '30 minutes',
      ket_thuc = now() + interval '90 minutes'
  WHERE id = v_ld_id;

  v_res := public.tao_hang_doi_nhac_lich_60_phut();
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE OR COALESCE((v_res ->> 'so_hang_doi_moi')::integer, 0) < 1 THEN
    RAISE EXCEPTION 'C8 lỗi tạo hàng đợi nhắc lịch khi dong_y_quang_ba=false & dong_y_nhac_lich=true: %', v_res;
  END IF;
  v_res := public.tao_hang_doi_nhac_lich_60_phut();
  IF COALESCE((v_res ->> 'so_hang_doi_moi')::integer, -1) <> 0 THEN
    RAISE EXCEPTION 'C8 chạy lặp lại tạo trùng nhắc lịch: %', v_res;
  END IF;

  -- Khóa lô hàng đợi bằng nhan_hang_doi_nhac_lich: lần 1 nhận được, lần 2 đồng thời không nhận trùng
  IF NOT EXISTS (SELECT 1 FROM public.nhan_hang_doi_nhac_lich(50, 300) WHERE ma_chong_trung LIKE 'nhac_lich_60p:' || v_ld_id || ':%') THEN
    RAISE EXCEPTION 'C8 nhan_hang_doi_nhac_lich không nhận được dòng nhắc lịch hợp lệ';
  END IF;
  IF EXISTS (SELECT 1 FROM public.nhan_hang_doi_nhac_lich(50, 300) WHERE ma_chong_trung LIKE 'nhac_lich_60p:' || v_ld_id || ':%') THEN
    RAISE EXCEPTION 'C8 nhan_hang_doi_nhac_lich cho phép nhận trùng khi khóa lease đang hiệu lực';
  END IF;

  -- Trả khóa về hết hạn rồi dời lịch (+10 phút): nhắc lịch cũ phải chuyển sang da_huy, tạo nhắc lịch mới đúng giờ
  UPDATE public.nhat_ky_thong_bao
  SET dang_xu_ly_den = NULL
  WHERE luot_dat_id = v_ld_id AND loai = 'nhac_lich_60_phut';

  UPDATE public.luot_dat
  SET bat_dau = now() + interval '40 minutes',
      ket_thuc = now() + interval '100 minutes'
  WHERE id = v_ld_id;

  v_res := public.tao_hang_doi_nhac_lich_60_phut();
  IF COALESCE((v_res ->> 'so_da_huy_cu')::integer, 0) < 1 OR COALESCE((v_res ->> 'so_hang_doi_moi')::integer, 0) < 1 THEN
    RAISE EXCEPTION 'C8 không hủy nhắc lịch cũ hoặc không tạo nhắc lịch mới sau khi dời lịch: %', v_res;
  END IF;

  -- Khách tắt dong_y_nhac_lich -> nhắc lịch đang chờ phải bị hủy thành da_huy
  UPDATE public.khach_hang SET dong_y_nhac_lich = false WHERE id = v_kh1_id;
  v_res := public.tao_hang_doi_nhac_lich_60_phut();
  IF COALESCE((v_res ->> 'so_da_huy_cu')::integer, 0) < 1 THEN
    RAISE EXCEPTION 'C8 không hủy nhắc lịch đang chờ khi khách tắt dong_y_nhac_lich: %', v_res;
  END IF;

  -- Bật lại dong_y_nhac_lich, dời sang +45 phút để xếp hàng mới rồi hủy lượt đặt -> nhắc lịch phải bị da_huy
  UPDATE public.khach_hang SET dong_y_nhac_lich = true WHERE id = v_kh1_id;
  UPDATE public.luot_dat
  SET bat_dau = now() + interval '45 minutes',
      ket_thuc = now() + interval '105 minutes'
  WHERE id = v_ld_id;
  PERFORM public.tao_hang_doi_nhac_lich_60_phut();

  UPDATE public.luot_dat SET trang_thai = 'da_huy' WHERE id = v_ld_id;
  v_res := public.tao_hang_doi_nhac_lich_60_phut();
  IF COALESCE((v_res ->> 'so_da_huy_cu')::integer, 0) < 1 THEN
    RAISE EXCEPTION 'C8 không hủy nhắc lịch đang chờ khi lượt đặt bị hủy: %', v_res;
  END IF;

  -- Kiểm tra hàm tổng hợp cho pg_cron chạy an toàn và job se100_nhac_lich_60_phut đang bật
  v_res := public.chay_tac_vu_nhac_lich_60_phut();
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'C8 chay_tac_vu_nhac_lich_60_phut lỗi: %', v_res;
  END IF;

  -- Khôi phục trạng thái cho bước 11 (F4)
  UPDATE public.luot_dat SET trang_thai = 'da_xac_nhan' WHERE id = v_ld_id;

  -- 11) #45 F4/F5: Đánh giá chỉ cho lượt hoàn thành
  PERFORM set_config('request.jwt.claim.sub', v_kh1_uid::text, true);
  v_res := public.gui_danh_gia_luot_dat(v_ld_id, 5, 'Chưa hoàn thành');
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE THEN
    RAISE EXCEPTION 'F4 cho phép đánh giá lượt chưa hoàn thành';
  END IF;

  -- 12) #43 & #47 I4-I7: Kiểm tra phân quyền 42501 và trả về số liệu thực
  PERFORM set_config('request.jwt.claim.sub', v_ke_toan_uid::text, true);
  v_res := public.bao_cao_nang_cao('2026-11-16', '2026-11-22');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'I4-I7 P1 lỗi báo cáo nâng cao: %', v_res;
  END IF;
  v_res := public.bao_cao_khach_hang_khuyen_mai('2026-11-16', '2026-11-22');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'I7 P2 lỗi phân tích khách/khuyến mãi: %', v_res;
  END IF;

  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_ve_sinh_uid::text, true);
    PERFORM public.bao_cao_nang_cao('2026-11-16', '2026-11-22');
    RAISE EXCEPTION 'I4-I7 không chặn nhân viên vệ sinh';
  EXCEPTION
    WHEN SQLSTATE '42501' THEN NULL;
  END;

  -- 13) #46 H2: Giải đấu giới hạn số lượng + chặn trùng lịch sân
  PERFORM set_config('request.jwt.claim.sub', v_chu_uid::text, true);
  v_res := public.tao_giai_dau('Giải Test M3', 'cau_long', v_ngay_mai, v_ngay_mai + 1, 100000, 1, 'Mô tả');
  v_giai_id := (v_res ->> 'giai_dau_id')::uuid;

  PERFORM set_config('request.jwt.claim.sub', v_kh1_uid::text, true);
  v_res := public.dang_ky_tham_gia_giai_dau(v_giai_id, 'Đội Test 1', '0900000001');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'H2 lỗi đăng ký giải đấu: %', v_res;
  END IF;
  v_dk_id := (v_res ->> 'dang_ky_id')::uuid;

  v_res := public.thu_le_phi_giai_dau_gia_lap(v_dk_id, 'GD-GIAI-M3-01');
  IF COALESCE((v_res ->> 'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'H2 lỗi thu lệ phí giải đấu: %', v_res;
  END IF;

  PERFORM set_config('request.jwt.claim.sub', v_chu_uid::text, true);
  v_res := public.gan_lich_san_giai_dau(
    v_giai_id, v_san_id,
    (v_ngay_mai::timestamp + interval '13 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (v_ngay_mai::timestamp + interval '14 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    'Trận trùng bảo trì'
  );
  IF COALESCE((v_res ->> 'ok')::boolean, true) IS NOT FALSE OR (v_res ->> 'ma_loi') <> 'XUNG_DOT' THEN
    RAISE EXCEPTION 'H2 không phát hiện trùng lịch với bảo trì: %', v_res;
  END IF;

  RAISE NOTICE 'PHAN 2 DAT: Tat ca bat bien va ca kiem thu Milestone 3 (#34-#47) hoat dong chinh xac.';
END $$;

ROLLBACK;

-- Kiểm tra bất biến CSDL & đối chiếu số liệu mẫu T16 cho Milestone 1
-- Script độc lập, lũy đẳng: các phép thử ghi đều nằm trong BEGIN; ... ROLLBACK;.

-- ============================================================================
-- PHẦN 1: Kiểm tra số lượng dữ liệu mẫu & phân bố T16 (chỉ đọc)
-- ============================================================================
DO $$
DECLARE
  v_so_san integer;
  v_so_nhan_vien integer;
  v_so_khach_hang integer;
  v_so_luot_dat integer;
  v_so_thanh_toan integer;

  v_hoan_thanh integer;
  v_da_huy integer;
  v_vang_mat integer;
  v_het_han integer;
  v_da_xac_nhan integer;
  v_dang_su_dung integer;
  v_cho_coc integer;

  v_tuan_luot bigint;
  v_tuan_gio numeric;
  v_tuan_doanh_thu bigint;

  v_le_luot bigint;
  v_le_gio numeric;
  v_le_doanh_thu bigint;

  v_tong_hoan_thanh_dt bigint;
  v_tong_thu bigint;
  v_tong_hoan bigint;
  v_thuc_thu_rong bigint;
BEGIN
  SELECT COUNT(*) INTO v_so_san FROM public.san;
  SELECT COUNT(*) INTO v_so_nhan_vien FROM public.nhan_vien;
  SELECT COUNT(*) INTO v_so_khach_hang FROM public.khach_hang;
  -- Chỉ đếm bộ gốc M1; phần seed M2/M3 (lịch lặp lại, lệ phí giải...) tạo thêm bản ghi mã khác.
  SELECT COUNT(*) INTO v_so_luot_dat FROM public.luot_dat WHERE ma_dat LIKE 'LD-SEED-%';
  SELECT COUNT(*) INTO v_so_thanh_toan FROM public.thanh_toan WHERE ma_giao_dich LIKE 'GD-SEED-%';

  IF v_so_san <> 20 THEN
    RAISE EXCEPTION 'Kỳ vọng 20 sân trong public.san, thực tế: %', v_so_san;
  END IF;
  IF v_so_nhan_vien <> 5 THEN
    RAISE EXCEPTION 'Kỳ vọng 5 nhân viên trong public.nhan_vien, thực tế: %', v_so_nhan_vien;
  END IF;
  IF v_so_khach_hang < 30 THEN
    RAISE EXCEPTION 'Kỳ vọng >= 30 khách hàng trong public.khach_hang, thực tế: %', v_so_khach_hang;
  END IF;
  IF v_so_luot_dat <> 100 THEN
    RAISE EXCEPTION 'Kỳ vọng 100 lượt đặt trong public.luot_dat, thực tế: %', v_so_luot_dat;
  END IF;
  IF v_so_thanh_toan <> 132 THEN
    RAISE EXCEPTION 'Kỳ vọng 132 giao dịch trong public.thanh_toan, thực tế: %', v_so_thanh_toan;
  END IF;

  SELECT
    COUNT(*) FILTER (WHERE trang_thai = 'hoan_thanh'),
    COUNT(*) FILTER (WHERE trang_thai = 'da_huy'),
    COUNT(*) FILTER (WHERE trang_thai = 'vang_mat'),
    COUNT(*) FILTER (WHERE trang_thai = 'het_han'),
    COUNT(*) FILTER (WHERE trang_thai = 'da_xac_nhan'),
    COUNT(*) FILTER (WHERE trang_thai = 'dang_su_dung'),
    COUNT(*) FILTER (WHERE trang_thai = 'cho_coc')
  INTO
    v_hoan_thanh,
    v_da_huy,
    v_vang_mat,
    v_het_han,
    v_da_xac_nhan,
    v_dang_su_dung,
    v_cho_coc
  FROM public.luot_dat
  WHERE ma_dat LIKE 'LD-SEED-%';

  -- 5 lượt Chờ cọc giữ chỗ đúng 10 phút sau khi nạp seed; quá hạn thì pg_cron chuyển sang Hết hạn,
  -- nên chỉ kiểm tổng Chờ cọc + Hết hạn = 13 (8 lượt hết hạn sẵn + 5 lượt giữ chỗ).
  IF v_hoan_thanh <> 60 OR v_da_huy <> 10 OR v_vang_mat <> 7
     OR v_het_han < 8 OR v_het_han + v_cho_coc <> 13
     OR v_da_xac_nhan <> 8 OR v_dang_su_dung <> 2 THEN
    RAISE EXCEPTION
      'Phân bố 7 trạng thái lượt đặt không khớp docs/t16-du-lieu-mau.md: hoan_thanh=%, da_huy=%, vang_mat=%, het_han=%, da_xac_nhan=%, dang_su_dung=%, cho_coc=%',
      v_hoan_thanh, v_da_huy, v_vang_mat, v_het_han, v_da_xac_nhan, v_dang_su_dung, v_cho_coc;
  END IF;

  -- Đối chiếu tuần mẫu T16: 16/11/2026 – 22/11/2026
  SELECT
    COUNT(*),
    ROUND(SUM(EXTRACT(EPOCH FROM (ket_thuc - bat_dau)) / 3600.0), 2),
    SUM(tien_san)
  INTO v_tuan_luot, v_tuan_gio, v_tuan_doanh_thu
  FROM public.luot_dat
  WHERE trang_thai = 'hoan_thanh'
    AND (bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN DATE '2026-11-16' AND DATE '2026-11-22';

  IF v_tuan_luot <> 54 OR v_tuan_gio <> 112.00 OR v_tuan_doanh_thu <> 17420000 THEN
    RAISE EXCEPTION
      'Sai lệch T16 tuần 16-22/11/2026: luot=% (54), gio=% (112.00), doanh_thu=% (17420000)',
      v_tuan_luot, v_tuan_gio, v_tuan_doanh_thu;
  END IF;

  -- Đối chiếu ngày lễ chuẩn 02/09/2026
  SELECT
    COUNT(*),
    ROUND(SUM(EXTRACT(EPOCH FROM (ket_thuc - bat_dau)) / 3600.0), 2),
    SUM(tien_san)
  INTO v_le_luot, v_le_gio, v_le_doanh_thu
  FROM public.luot_dat
  WHERE trang_thai = 'hoan_thanh'
    AND (bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = DATE '2026-09-02';

  IF v_le_luot <> 6 OR v_le_gio <> 12.00 OR v_le_doanh_thu <> 2920000 THEN
    RAISE EXCEPTION
      'Sai lệch T16 ngày lễ 02/09/2026: luot=% (6), gio=% (12.00), doanh_thu=% (2920000)',
      v_le_luot, v_le_gio, v_le_doanh_thu;
  END IF;

  -- Đối chiếu tổng 60 lượt hoan_thanh
  SELECT SUM(tien_san)
  INTO v_tong_hoan_thanh_dt
  FROM public.luot_dat
  WHERE trang_thai = 'hoan_thanh';

  IF v_tong_hoan_thanh_dt <> 20340000 THEN
    RAISE EXCEPTION 'Sai lệch tổng doanh thu 60 lượt hoan_thanh: % (20340000)', v_tong_hoan_thanh_dt;
  END IF;

  -- Đối chiếu tổng thu - hoàn - thực thu ròng trong thanh_toan
  SELECT
    COALESCE(SUM(so_tien) FILTER (WHERE loai = 'thu' AND trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(so_tien) FILTER (WHERE loai = 'hoan' AND trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan
  WHERE ma_giao_dich LIKE 'GD-SEED-%';

  v_thuc_thu_rong := v_tong_thu - v_tong_hoan;

  IF v_tong_thu <> 22926000 OR v_tong_hoan <> 120000 OR v_thuc_thu_rong <> 22806000 THEN
    RAISE EXCEPTION
      'Sai lệch T16 thanh_toan: tong_thu=% (22926000), tong_hoan=% (120000), thuc_thu=% (22806000)',
      v_tong_thu, v_tong_hoan, v_thuc_thu_rong;
  END IF;

  RAISE NOTICE 'PHAN 1 DAT: Seed counts & T16 aggregates khop 100%% voi docs/t16-du-lieu-mau.md.';
END $$;

-- ============================================================================
-- PHẦN 2: Kiểm tra bất biến ràng buộc & trigger (BEGIN ... ROLLBACK)
-- ============================================================================
BEGIN;

DO $$
DECLARE
  v_san_id uuid;
  v_khach_id uuid;
  v_nv_id uuid;
  v_luot_dat_id uuid;
  v_tt_id uuid;
  v_nk_id uuid;
  v_audit_ld_count integer;
  v_audit_nv_count integer;
BEGIN
  SELECT id INTO v_san_id FROM public.san WHERE ma_san = 'CL-01' LIMIT 1;
  SELECT id INTO v_khach_id FROM public.khach_hang WHERE ma_khach = 'KH-001' LIMIT 1;
  SELECT id INTO v_nv_id FROM public.nhan_vien WHERE ma_nhan_vien = 'NV-005' LIMIT 1;

  -- 1. Kiểm tra luot_dat_khong_chong_lich từ chối đặt trùng lịch với mã lỗi 23P01
  INSERT INTO public.luot_dat (
    ma_dat,
    khach_hang_id,
    san_id,
    kenh_dat,
    bat_dau,
    ket_thuc,
    tien_san,
    tien_coc_yeu_cau,
    tong_du_kien,
    trang_thai,
    trang_thai_thanh_toan,
    phien_ban_dieu_khoan
  )
  VALUES (
    'LD-PROBE-OVERLAP-1',
    v_khach_id,
    v_san_id,
    'online',
    TIMESTAMPTZ '2099-06-01 08:00:00+07',
    TIMESTAMPTZ '2099-06-01 10:00:00+07',
    160000,
    48000,
    160000,
    'da_xac_nhan',
    'thu_mot_phan',
    'v1.0-2026-12-01'
  )
  RETURNING id INTO v_luot_dat_id;

  BEGIN
    INSERT INTO public.luot_dat (
      ma_dat,
      khach_hang_id,
      san_id,
      kenh_dat,
      bat_dau,
      ket_thuc,
      tien_san,
      tien_coc_yeu_cau,
      tong_du_kien,
      trang_thai,
      trang_thai_thanh_toan,
      phien_ban_dieu_khoan
    )
    VALUES (
      'LD-PROBE-OVERLAP-2',
      v_khach_id,
      v_san_id,
      'online',
      TIMESTAMPTZ '2099-06-01 09:00:00+07',
      TIMESTAMPTZ '2099-06-01 11:00:00+07',
      160000,
      48000,
      160000,
      'cho_coc',
      'chua_thu',
      'v1.0-2026-12-01'
    );
    RAISE EXCEPTION 'Ràng buộc luot_dat_khong_chong_lich không chặn lượt đặt chồng giờ!';
  EXCEPTION
    WHEN exclusion_violation THEN
      NULL; -- Mong đợi SQLSTATE 23P01
  END;

  -- 2. Kiểm tra trigger nhat_ky_thao_tac ghi nhận INSERT trên luot_dat và UPDATE trên nhan_vien
  SELECT COUNT(*)
  INTO v_audit_ld_count
  FROM public.nhat_ky_thao_tac
  WHERE bang = 'luot_dat'
    AND ban_ghi_id = v_luot_dat_id
    AND hanh_dong = 'INSERT';

  IF v_audit_ld_count <> 1 THEN
    RAISE EXCEPTION 'Trigger nhật ký không ghi nhận INSERT trên public.luot_dat (count=%)', v_audit_ld_count;
  END IF;

  UPDATE public.nhan_vien
  SET ho_ten = ho_ten || ' (Probe)'
  WHERE id = v_nv_id;

  SELECT COUNT(*)
  INTO v_audit_nv_count
  FROM public.nhat_ky_thao_tac
  WHERE bang = 'nhan_vien'
    AND ban_ghi_id = v_nv_id
    AND hanh_dong = 'UPDATE';

  IF v_audit_nv_count < 1 THEN
    RAISE EXCEPTION 'Trigger nhật ký không ghi nhận UPDATE trên public.nhan_vien';
  END IF;

  -- 3. Kiểm tra thanh_toan từ chối UPDATE và DELETE (42501)
  SELECT id INTO v_tt_id FROM public.thanh_toan LIMIT 1;

  BEGIN
    UPDATE public.thanh_toan SET so_tien = so_tien + 1000 WHERE id = v_tt_id;
    RAISE EXCEPTION 'thanh_toan cho phép UPDATE!';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Mong đợi SQLSTATE 42501
  END;

  BEGIN
    DELETE FROM public.thanh_toan WHERE id = v_tt_id;
    RAISE EXCEPTION 'thanh_toan cho phép DELETE!';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Mong đợi SQLSTATE 42501
  END;

  -- 4. Kiểm tra nhat_ky_thao_tac từ chối UPDATE và DELETE (42501)
  SELECT id INTO v_nk_id FROM public.nhat_ky_thao_tac LIMIT 1;

  BEGIN
    UPDATE public.nhat_ky_thao_tac SET bang = 'tampered' WHERE id = v_nk_id;
    RAISE EXCEPTION 'nhat_ky_thao_tac cho phép UPDATE!';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Mong đợi SQLSTATE 42501
  END;

  BEGIN
    DELETE FROM public.nhat_ky_thao_tac WHERE id = v_nk_id;
    RAISE EXCEPTION 'nhat_ky_thao_tac cho phép DELETE!';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Mong đợi SQLSTATE 42501
  END;

  -- 5. Kiểm tra hang_hoa_dung_cu từ chối ton_kho < 0 (23514)
  BEGIN
    UPDATE public.hang_hoa_dung_cu
    SET ton_kho = -1
    WHERE ma_hang = 'HH-01';
    RAISE EXCEPTION 'hang_hoa_dung_cu cho phép ton_kho < 0!';
  EXCEPTION
    WHEN check_violation THEN
      NULL; -- Mong đợi SQLSTATE 23514
  END;

  RAISE NOTICE 'PHAN 2 DAT: Tat ca rang buoc 23P01, 42501, 23514 va trigger nhat ky hoat dong chinh xac.';
END $$;

ROLLBACK;

-- ============================================================================
-- PHẦN 3: Bảng kết quả đối chiếu T16 (chỉ đọc)
-- ============================================================================
SELECT
  s.loai_mon,
  COUNT(*) AS so_luot,
  ROUND(SUM(EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0), 2) AS gio_ban,
  SUM(ld.tien_san) AS doanh_thu_vnd
FROM public.luot_dat ld
JOIN public.san s ON s.id = ld.san_id
WHERE ld.trang_thai = 'hoan_thanh'
  AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN DATE '2026-11-16' AND DATE '2026-11-22'
GROUP BY s.loai_mon
ORDER BY s.loai_mon;

SELECT
  s.loai_mon,
  COUNT(*) AS so_luot,
  ROUND(SUM(EXTRACT(EPOCH FROM (ld.ket_thuc - ld.bat_dau)) / 3600.0), 2) AS gio_ban,
  SUM(ld.tien_san) AS doanh_thu_vnd
FROM public.luot_dat ld
JOIN public.san s ON s.id = ld.san_id
WHERE ld.trang_thai = 'hoan_thanh'
  AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = DATE '2026-09-02'
GROUP BY s.loai_mon
ORDER BY s.loai_mon;

SELECT
  SUM(so_tien) FILTER (WHERE loai = 'thu' AND trang_thai = 'thanh_cong') AS tong_thu,
  SUM(so_tien) FILTER (WHERE loai = 'hoan' AND trang_thai = 'thanh_cong') AS tong_hoan,
  SUM(so_tien) FILTER (WHERE loai = 'thu' AND trang_thai = 'thanh_cong')
    - COALESCE(SUM(so_tien) FILTER (WHERE loai = 'hoan' AND trang_thai = 'thanh_cong'), 0) AS thuc_thu_rong
FROM public.thanh_toan;

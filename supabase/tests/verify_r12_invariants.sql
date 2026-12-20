-- Bất biến R12 (chạy sau `npm run db:reset`; tự ROLLBACK, không để lại dữ liệu):
--   docker exec -i supabase_db_se100-he_thong_quan_ly_san_the_thao psql -U postgres -v ON_ERROR_STOP=1 \
--     < supabase/tests/verify_r12_invariants.sql
BEGIN;

DO $$
DECLARE
  v_vat_tu_uid uuid := '10000000-0000-4000-8000-000000000004';
  v_khach_uid uuid := '20000000-0000-4000-8000-000000000001';
  v_so_luot integer;
  v_cot text[];
  v_bi_chan boolean := false;
BEGIN
  -- Hàm chỉ trả cột không chứa thông tin khách hay số tiền.
  SELECT array_agg(u.ten::text)
  INTO v_cot
  FROM pg_proc p, unnest(p.proargnames, p.proargmodes) AS u(ten, che_do)
  WHERE p.proname = 'danh_sach_luot_dat_quay_vat_tu' AND u.che_do = 't';
  IF v_cot IS NULL OR v_cot && ARRAY['khach_hang_id', 'ho_ten', 'so_dien_thoai', 'email', 'tien_san', 'tong_du_kien'] THEN
    RAISE EXCEPTION 'danh_sach_luot_dat_quay_vat_tu trả cột không mong đợi: %', v_cot;
  END IF;

  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  -- Quản lý vật tư thấy lượt đang chơi hôm nay (LD-SEED-094, LD-SEED-095).
  PERFORM set_config('request.jwt.claim.sub', v_vat_tu_uid::text, true);
  SELECT COUNT(*) INTO v_so_luot
  FROM public.danh_sach_luot_dat_quay_vat_tu()
  WHERE ma_dat IN ('LD-SEED-094', 'LD-SEED-095');
  IF v_so_luot <> 2 THEN
    RAISE EXCEPTION 'Quản lý vật tư phải thấy 2 lượt đang chơi hôm nay, thực tế: %', v_so_luot;
  END IF;

  -- Khách hàng bị từ chối (42501).
  PERFORM set_config('request.jwt.claim.sub', v_khach_uid::text, true);
  BEGIN
    PERFORM public.danh_sach_luot_dat_quay_vat_tu();
  EXCEPTION WHEN insufficient_privilege THEN
    v_bi_chan := true;
  END;
  IF NOT v_bi_chan THEN
    RAISE EXCEPTION 'Khách hàng gọi được danh_sach_luot_dat_quay_vat_tu';
  END IF;

  RAISE NOTICE 'R12 DAT: Quay vat tu chi tra ma dat/san/gio, chan khach hang.';
END $$;

ROLLBACK;

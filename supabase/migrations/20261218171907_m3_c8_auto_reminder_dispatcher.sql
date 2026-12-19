-- Milestone 3 (#35 / C8): Hoàn thiện bộ phát nhắc lịch tự động đầu-cuối qua pg_cron + pg_net + Supabase Vault,
-- khóa hàng đợi chống gửi trùng đồng thời (FOR UPDATE SKIP LOCKED + lease) và tự động hủy nhắc lịch cũ khi lượt đặt bị hủy/dời/tắt nhắc lịch.
SET search_path TO public, extensions;

-- 1. Bật pg_net để pg_cron gọi HTTPS nội bộ tới /api/cron/nhac-lich khi có hàng đợi cần gửi
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 2. Bổ sung trạng thái 'da_huy' cho nhat_ky_thong_bao để ghi nhận trung thực nhắc lịch bị hủy/dời/tắt nhận tin
ALTER TYPE public.trang_thai_thong_bao ADD VALUE IF NOT EXISTS 'da_huy';

-- 3. Cột khóa thuê bao (lease) chống 2 tiến trình gửi trùng cùng 1 thông báo
ALTER TABLE public.nhat_ky_thong_bao
  ADD COLUMN IF NOT EXISTS dang_xu_ly_den timestamptz;

CREATE INDEX IF NOT EXISTS idx_nhat_ky_thong_bao_nhac_lich_cho_xu_ly
  ON public.nhat_ky_thong_bao (created_at)
  WHERE loai = 'nhac_lich_60_phut' AND trang_thai IN ('cho_gui', 'that_bai');

-- 4. Hàm nội bộ hủy các dòng nhắc lịch trong hàng đợi không còn hợp lệ (hủy lịch, dời lịch, đã qua giờ, khách tắt nhắc lịch)
CREATE OR REPLACE FUNCTION private.huy_nhac_lich_khong_con_hop_le()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_so_da_huy integer := 0;
BEGIN
  WITH khong_hop_le AS (
    SELECT
      n.id,
      CASE
        WHEN ld.id IS NULL THEN 'Bỏ qua: lượt đặt không còn tồn tại.'
        WHEN ld.trang_thai <> 'da_xac_nhan' THEN format('Bỏ qua: lượt đặt đang ở trạng thái %s.', ld.trang_thai)
        WHEN ld.bat_dau <= now() THEN 'Bỏ qua: lượt đặt đã tới hoặc quá giờ bắt đầu.'
        WHEN n.ma_chong_trung IS DISTINCT FROM ('nhac_lich_60p:' || ld.id || ':' || extract(epoch FROM ld.bat_dau)::bigint)
          THEN 'Bỏ qua: lượt đặt đã được dời sang khung giờ khác.'
        WHEN kh.id IS NULL OR kh.trang_thai <> 'hoat_dong' THEN 'Bỏ qua: tài khoản khách hàng không còn hoạt động.'
        WHEN kh.dong_y_nhac_lich IS NOT TRUE THEN 'Bỏ qua: khách hàng đã tắt nhận email nhắc lịch.'
        ELSE 'Bỏ qua: khách hàng không có địa chỉ email hợp lệ.'
      END AS ly_do
    FROM public.nhat_ky_thong_bao n
    LEFT JOIN public.luot_dat ld ON ld.id = n.luot_dat_id
    LEFT JOIN public.khach_hang kh ON kh.id = ld.khach_hang_id
    WHERE n.loai = 'nhac_lich_60_phut'
      AND n.trang_thai IN ('cho_gui', 'that_bai')
      AND (n.dang_xu_ly_den IS NULL OR n.dang_xu_ly_den <= now())
      AND (
        ld.id IS NULL
        OR ld.trang_thai <> 'da_xac_nhan'
        OR ld.bat_dau <= now()
        OR n.ma_chong_trung IS DISTINCT FROM ('nhac_lich_60p:' || ld.id || ':' || extract(epoch FROM ld.bat_dau)::bigint)
        OR kh.id IS NULL
        OR kh.trang_thai <> 'hoat_dong'
        OR kh.dong_y_nhac_lich IS NOT TRUE
        OR NULLIF(trim(COALESCE(kh.email, '')), '') IS NULL
      )
  )
  UPDATE public.nhat_ky_thong_bao n
  SET trang_thai = 'da_huy',
      dang_xu_ly_den = NULL,
      loi = k.ly_do
  FROM khong_hop_le k
  WHERE n.id = k.id;

  GET DIAGNOSTICS v_so_da_huy = ROW_COUNT;
  RETURN v_so_da_huy;
END;
$$;

REVOKE ALL ON FUNCTION private.huy_nhac_lich_khong_con_hop_le() FROM PUBLIC, anon, authenticated;

-- 5. Cập nhật hàm tạo hàng đợi nhắc lịch 60 phút: dọn dòng cũ không hợp lệ trước khi xếp hàng mới
CREATE OR REPLACE FUNCTION public.tao_hang_doi_nhac_lich_60_phut()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nhac_lich_phut integer := 60;
  v_so_da_huy integer := 0;
  v_so_luong integer := 0;
  v_rec record;
  v_ma_chong_trung text;
  v_gio_vn text;
  v_tieu_de text;
  v_tom_tat text;
  v_html text;
BEGIN
  v_so_da_huy := private.huy_nhac_lich_khong_con_hop_le();

  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'nhac_lich_truoc_phut'), 60)
  INTO v_nhac_lich_phut;

  FOR v_rec IN
    SELECT
      ld.id AS luot_dat_id,
      ld.ma_dat,
      ld.bat_dau,
      ld.ket_thuc,
      s.ma_san,
      s.ten_san,
      kh.ho_ten,
      kh.email
    FROM public.luot_dat ld
    JOIN public.san s ON s.id = ld.san_id
    JOIN public.khach_hang kh ON kh.id = ld.khach_hang_id
    WHERE ld.trang_thai = 'da_xac_nhan'
      AND kh.trang_thai = 'hoat_dong'
      AND kh.dong_y_nhac_lich = true
      AND kh.email IS NOT NULL
      AND trim(kh.email) <> ''
      AND ld.bat_dau > now()
      AND ld.bat_dau <= now() + make_interval(mins => v_nhac_lich_phut)
  LOOP
    v_ma_chong_trung := 'nhac_lich_60p:' || v_rec.luot_dat_id || ':' || extract(epoch FROM v_rec.bat_dau)::bigint;
    v_gio_vn := to_char(v_rec.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY');
    v_tieu_de := format('Nhắc lịch chơi sân %s lúc %s (%s)', v_rec.ma_san, v_gio_vn, v_rec.ma_dat);
    v_tom_tat := format('Nhắc lịch %s tại %s - %s lúc %s (GMT+7).', v_rec.ma_dat, v_rec.ma_san, v_rec.ten_san, v_gio_vn);
    v_html := format(
      '<p>Xin chào <strong>%s</strong>,</p><p>Trung tâm Thể thao SE100 nhắc bạn lịch đặt sân <strong>%s</strong> tại <strong>%s - %s</strong> vào lúc <strong>%s</strong> (GMT+7).</p><p>Vui lòng đến trước giờ chơi 10–15 phút để check-in tại quầy lễ tân.</p>',
      v_rec.ho_ten, v_rec.ma_dat, v_rec.ma_san, v_rec.ten_san, v_gio_vn
    );

    INSERT INTO public.nhat_ky_thong_bao (
      ma_chong_trung,
      loai,
      kenh,
      nguoi_nhan_email,
      tieu_de,
      noi_dung_tom_tat,
      noi_dung_html,
      luot_dat_id,
      trang_thai
    )
    VALUES (
      v_ma_chong_trung,
      'nhac_lich_60_phut',
      'email',
      trim(v_rec.email),
      v_tieu_de,
      v_tom_tat,
      v_html,
      v_rec.luot_dat_id,
      'cho_gui'
    )
    ON CONFLICT (ma_chong_trung) DO NOTHING;

    IF FOUND THEN
      v_so_luong := v_so_luong + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'so_hang_doi_moi', v_so_luong,
    'so_da_huy_cu', v_so_da_huy
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tao_hang_doi_nhac_lich_60_phut() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tao_hang_doi_nhac_lich_60_phut() TO service_role;

-- 6. Hàm nhận lô hàng đợi nguyên tử bằng FOR UPDATE SKIP LOCKED + lease chống gửi trùng đồng thời
CREATE OR REPLACE FUNCTION public.nhan_hang_doi_nhac_lich(
  p_gioi_han integer DEFAULT 50,
  p_thoi_gian_khoa_giay integer DEFAULT 300
)
RETURNS TABLE (
  id uuid,
  ma_chong_trung text,
  nguoi_nhan_email text,
  tieu_de text,
  noi_dung_html text,
  noi_dung_tom_tat text,
  so_lan_thu integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_gioi_han integer := LEAST(GREATEST(COALESCE(p_gioi_han, 50), 1), 200);
  v_khoa_giay integer := GREATEST(COALESCE(p_thoi_gian_khoa_giay, 300), 30);
BEGIN
  PERFORM private.huy_nhac_lich_khong_con_hop_le();

  RETURN QUERY
  WITH da_chon AS (
    SELECT n.id
    FROM public.nhat_ky_thong_bao n
    WHERE n.loai = 'nhac_lich_60_phut'
      AND n.trang_thai IN ('cho_gui', 'that_bai')
      AND n.so_lan_thu < 3
      AND (n.dang_xu_ly_den IS NULL OR n.dang_xu_ly_den <= now())
    ORDER BY n.created_at ASC
    LIMIT v_gioi_han
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.nhat_ky_thong_bao n
  SET trang_thai = 'cho_gui',
      so_lan_thu = n.so_lan_thu + 1,
      lan_thu_cuoi = now(),
      dang_xu_ly_den = now() + make_interval(secs => v_khoa_giay)
  FROM da_chon c
  WHERE n.id = c.id
  RETURNING
    n.id,
    n.ma_chong_trung,
    n.nguoi_nhan_email,
    n.tieu_de,
    n.noi_dung_html,
    n.noi_dung_tom_tat,
    n.so_lan_thu;
END;
$$;

REVOKE ALL ON FUNCTION public.nhan_hang_doi_nhac_lich(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nhan_hang_doi_nhac_lich(integer, integer) TO service_role;

-- 7. Hàm tác vụ định kỳ cho pg_cron: xếp hàng đợi và chỉ gọi HTTP dispatcher (pg_net + Vault) khi có email cần gửi
CREATE OR REPLACE FUNCTION public.chay_tac_vu_nhac_lich_60_phut()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_queue jsonb;
  v_so_hang_doi_moi integer := 0;
  v_so_da_huy_cu integer := 0;
  v_so_cho_gui integer := 0;
  v_dispatch_url text;
  v_cron_secret text;
  v_request_id bigint;
BEGIN
  v_queue := public.tao_hang_doi_nhac_lich_60_phut();
  v_so_hang_doi_moi := COALESCE((v_queue ->> 'so_hang_doi_moi')::integer, 0);
  v_so_da_huy_cu := COALESCE((v_queue ->> 'so_da_huy_cu')::integer, 0);

  SELECT count(*)::integer
  INTO v_so_cho_gui
  FROM public.nhat_ky_thong_bao n
  WHERE n.loai = 'nhac_lich_60_phut'
    AND n.trang_thai IN ('cho_gui', 'that_bai')
    AND n.so_lan_thu < 3
    AND (n.dang_xu_ly_den IS NULL OR n.dang_xu_ly_den <= now());

  IF v_so_cho_gui = 0 THEN
    RETURN jsonb_build_object(
      'ok', true,
      'so_hang_doi_moi', v_so_hang_doi_moi,
      'so_da_huy_cu', v_so_da_huy_cu,
      'so_cho_gui', 0,
      'da_kich_hoat_http', false,
      'ly_do', 'Khong co nhac lich can gui.'
    );
  END IF;

  IF to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') IS NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'so_hang_doi_moi', v_so_hang_doi_moi,
      'so_da_huy_cu', v_so_da_huy_cu,
      'so_cho_gui', v_so_cho_gui,
      'da_kich_hoat_http', false,
      'ly_do', 'Chua bat extension pg_net.'
    );
  END IF;

  IF to_regclass('vault.decrypted_secrets') IS NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'so_hang_doi_moi', v_so_hang_doi_moi,
      'so_da_huy_cu', v_so_da_huy_cu,
      'so_cho_gui', v_so_cho_gui,
      'da_kich_hoat_http', false,
      'ly_do', 'Chua bat Supabase Vault.'
    );
  END IF;

  EXECUTE $vault$
    SELECT
      NULLIF(trim(MAX(CASE WHEN name = 'se100_cron_dispatch_url' THEN decrypted_secret END)), ''),
      NULLIF(trim(MAX(CASE WHEN name = 'se100_cron_secret' THEN decrypted_secret END)), '')
    FROM vault.decrypted_secrets
    WHERE name IN ('se100_cron_dispatch_url', 'se100_cron_secret')
  $vault$
  INTO v_dispatch_url, v_cron_secret;

  IF v_dispatch_url IS NULL OR v_cron_secret IS NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'so_hang_doi_moi', v_so_hang_doi_moi,
      'so_da_huy_cu', v_so_da_huy_cu,
      'so_cho_gui', v_so_cho_gui,
      'da_kich_hoat_http', false,
      'ly_do', 'Chua cau hinh se100_cron_dispatch_url hoac se100_cron_secret trong Supabase Vault.'
    );
  END IF;

  EXECUTE $http$
    SELECT net.http_post(
      url => $1,
      body => '{}'::jsonb,
      params => '{}'::jsonb,
      headers => jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || $2
      ),
      timeout_milliseconds => 15000
    )
  $http$
  USING v_dispatch_url, v_cron_secret
  INTO v_request_id;

  -- Dọn log phản hồi pg_net cũ hơn 7 ngày để không phình dung lượng gói Supabase Free
  BEGIN
    IF to_regclass('net._http_response') IS NOT NULL THEN
      EXECUTE 'DELETE FROM net._http_response WHERE created < now() - interval ''7 days''';
    END IF;
  EXCEPTION
    WHEN OTHERS THEN
      NULL;
  END;

  RETURN jsonb_build_object(
    'ok', true,
    'so_hang_doi_moi', v_so_hang_doi_moi,
    'so_da_huy_cu', v_so_da_huy_cu,
    'so_cho_gui', v_so_cho_gui,
    'da_kich_hoat_http', true,
    'request_id', v_request_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.chay_tac_vu_nhac_lich_60_phut() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chay_tac_vu_nhac_lich_60_phut() TO service_role;

-- 8. Cập nhật job pg_cron se100_nhac_lich_60_phut (*/5 * * * *) gọi hàm tổng hợp
DO $$
DECLARE
  v_job_id bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    SELECT jobid INTO v_job_id FROM cron.job WHERE jobname = 'se100_nhac_lich_60_phut' LIMIT 1;
    IF v_job_id IS NOT NULL THEN
      PERFORM cron.unschedule(v_job_id);
    END IF;
    PERFORM cron.schedule('se100_nhac_lich_60_phut', '*/5 * * * *', 'SELECT public.chay_tac_vu_nhac_lich_60_phut();');
  END IF;
END $$;

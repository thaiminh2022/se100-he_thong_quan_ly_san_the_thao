-- Milestone 3 (#35, #45): Nhắc lịch tự động 60 phút (C8), phản hồi đánh giá 1-5 sao (F4),
-- đồng ý quảng bá/nhắc lịch độc lập và yêu cầu xóa dữ liệu cá nhân (F5).
SET search_path TO public, extensions;

-- 1. Cột đồng ý nhắc lịch độc lập với đồng ý quảng bá (C8, F5)
ALTER TABLE public.khach_hang
  ADD COLUMN IF NOT EXISTS dong_y_nhac_lich boolean NOT NULL DEFAULT true;

-- 2. Mở rộng nhat_ky_thong_bao phục vụ outbox & retry an toàn
ALTER TABLE public.nhat_ky_thong_bao
  ADD COLUMN IF NOT EXISTS so_lan_thu integer NOT NULL DEFAULT 0 CHECK (so_lan_thu >= 0),
  ADD COLUMN IF NOT EXISTS lan_thu_cuoi timestamptz,
  ADD COLUMN IF NOT EXISTS noi_dung_html text;

CREATE INDEX IF NOT EXISTS idx_nhat_ky_thong_bao_trang_thai_created
  ON public.nhat_ky_thong_bao (trang_thai, created_at);

-- 3. Hàng đợi nhắc lịch 60 phút trước giờ chơi (C8)
--    ma_chong_trung gắn cả luot_dat_id và epoch(bat_dau) nên dời lịch sẽ tạo nhắc lịch mới đúng giờ,
--    và chạy lặp lại không bao giờ tạo trùng.
CREATE OR REPLACE FUNCTION public.tao_hang_doi_nhac_lich_60_phut()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nhac_lich_phut integer := 60;
  v_so_luong integer := 0;
  v_rec record;
  v_ma_chong_trung text;
  v_gio_vn text;
  v_tieu_de text;
  v_tom_tat text;
  v_html text;
BEGIN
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

  RETURN jsonb_build_object('ok', true, 'so_hang_doi_moi', v_so_luong);
END;
$$;

REVOKE ALL ON FUNCTION public.tao_hang_doi_nhac_lich_60_phut() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tao_hang_doi_nhac_lich_60_phut() TO service_role;

-- Đăng ký pg_cron cho nhắc lịch mỗi 5 phút
DO $$
DECLARE
  v_job_id bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    SELECT jobid INTO v_job_id FROM cron.job WHERE jobname = 'se100_nhac_lich_60_phut' LIMIT 1;
    IF v_job_id IS NOT NULL THEN
      PERFORM cron.unschedule(v_job_id);
    END IF;
    PERFORM cron.schedule('se100_nhac_lich_60_phut', '*/5 * * * *', 'SELECT public.tao_hang_doi_nhac_lich_60_phut();');
  END IF;
END $$;

-- 4. Bảng phản hồi / đánh giá 1–5 sao (F4)
CREATE TABLE public.phan_hoi_danh_gia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  luot_dat_id uuid UNIQUE NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  khach_hang_id uuid NOT NULL REFERENCES public.khach_hang(id) ON DELETE RESTRICT,
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE RESTRICT,
  so_sao integer NOT NULL CHECK (so_sao BETWEEN 1 AND 5),
  noi_dung text NOT NULL,
  trang_thai text NOT NULL DEFAULT 'cho_xu_ly' CHECK (trang_thai IN ('cho_xu_ly', 'da_phan_hoi')),
  phan_hoi_quan_ly text,
  nguoi_phan_hoi_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  thoi_diem_phan_hoi timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phan_hoi_danh_gia_khach_hang_id
  ON public.phan_hoi_danh_gia (khach_hang_id);

CREATE INDEX idx_phan_hoi_danh_gia_trang_thai
  ON public.phan_hoi_danh_gia (trang_thai, created_at DESC);

CREATE TRIGGER trg_phan_hoi_danh_gia_updated_at
  BEFORE UPDATE ON public.phan_hoi_danh_gia
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_phan_hoi_danh_gia
  AFTER INSERT OR UPDATE OR DELETE ON public.phan_hoi_danh_gia
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 5. Bảng yêu cầu dữ liệu cá nhân / xóa dữ liệu (F5)
CREATE TABLE public.yeu_cau_du_lieu_ca_nhan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  khach_hang_id uuid NOT NULL REFERENCES public.khach_hang(id) ON DELETE RESTRICT,
  loai_yeu_cau text NOT NULL DEFAULT 'xoa_du_lieu' CHECK (loai_yeu_cau IN ('xoa_du_lieu', 'xuat_du_lieu')),
  ly_do text,
  trang_thai text NOT NULL DEFAULT 'cho_xu_ly' CHECK (trang_thai IN ('cho_xu_ly', 'dang_xu_ly', 'da_hoan_thanh', 'tu_choi')),
  ghi_chu_xu_ly text,
  nguoi_xu_ly_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  thoi_diem_xu_ly timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_yeu_cau_du_lieu_ca_nhan_khach_hang_id
  ON public.yeu_cau_du_lieu_ca_nhan (khach_hang_id, created_at DESC);

CREATE TRIGGER trg_yeu_cau_du_lieu_ca_nhan_updated_at
  BEFORE UPDATE ON public.yeu_cau_du_lieu_ca_nhan
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_yeu_cau_du_lieu
  AFTER INSERT OR UPDATE OR DELETE ON public.yeu_cau_du_lieu_ca_nhan
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 6. RPCs cho F4 và F5
CREATE OR REPLACE FUNCTION public.gui_danh_gia_luot_dat(
  p_luot_dat_id uuid,
  p_so_sao integer,
  p_noi_dung text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_kh_id uuid;
  v_ld public.luot_dat%ROWTYPE;
  v_dg_id uuid;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập để gửi đánh giá.');
  END IF;

  v_kh_id := private.khach_hang_id_hien_tai();
  IF v_kh_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ khách hàng có tài khoản mới được gửi đánh giá.');
  END IF;

  IF p_so_sao IS NULL OR p_so_sao < 1 OR p_so_sao > 5 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số sao đánh giá phải từ 1 đến 5.');
  END IF;

  IF NULLIF(trim(COALESCE(p_noi_dung, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập nội dung đánh giá.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.khach_hang_id <> v_kh_id THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn chỉ có thể đánh giá lượt đặt của chính mình.');
  END IF;

  IF v_ld.trang_thai <> 'hoan_thanh' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_HOAN_THANH', 'thong_bao', 'Chỉ lượt đặt đã hoàn thành (đã chơi) mới được đánh giá.');
  END IF;

  INSERT INTO public.phan_hoi_danh_gia (
    luot_dat_id, khach_hang_id, san_id, so_sao, noi_dung, trang_thai
  )
  VALUES (
    p_luot_dat_id, v_kh_id, v_ld.san_id, p_so_sao, trim(p_noi_dung), 'cho_xu_ly'
  )
  RETURNING id INTO v_dg_id;

  RETURN jsonb_build_object('ok', true, 'danh_gia_id', v_dg_id, 'trang_thai', 'cho_xu_ly');
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_DANH_GIA', 'thong_bao', 'Lượt đặt này đã được đánh giá trước đó.');
END;
$$;

REVOKE ALL ON FUNCTION public.gui_danh_gia_luot_dat(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gui_danh_gia_luot_dat(uuid, integer, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.phan_hoi_danh_gia_quan_ly(
  p_danh_gia_id uuid,
  p_phan_hoi text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được phản hồi đánh giá.');
  END IF;

  IF NULLIF(trim(COALESCE(p_phan_hoi, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập nội dung phản hồi.');
  END IF;

  UPDATE public.phan_hoi_danh_gia
  SET phan_hoi_quan_ly = trim(p_phan_hoi),
      nguoi_phan_hoi_id = v_nv_id,
      thoi_diem_phan_hoi = now(),
      trang_thai = 'da_phan_hoi',
      updated_at = now()
  WHERE id = p_danh_gia_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy đánh giá.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'danh_gia_id', p_danh_gia_id, 'trang_thai', 'da_phan_hoi');
END;
$$;

REVOKE ALL ON FUNCTION public.phan_hoi_danh_gia_quan_ly(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.phan_hoi_danh_gia_quan_ly(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.cap_nhat_tuy_chon_rieng_tu_khach(
  p_ho_ten text DEFAULT NULL,
  p_so_dien_thoai text DEFAULT NULL,
  p_dong_y_quang_ba boolean DEFAULT NULL,
  p_dong_y_nhac_lich boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_kh_id uuid;
  v_kh public.khach_hang%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  v_kh_id := private.khach_hang_id_hien_tai();
  IF v_kh_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_KHACH_HANG', 'thong_bao', 'Không tìm thấy hồ sơ khách hàng.');
  END IF;

  UPDATE public.khach_hang
  SET ho_ten = COALESCE(NULLIF(trim(COALESCE(p_ho_ten, '')), ''), ho_ten),
      so_dien_thoai = CASE WHEN p_so_dien_thoai IS NULL THEN so_dien_thoai ELSE NULLIF(trim(p_so_dien_thoai), '') END,
      dong_y_quang_ba = COALESCE(p_dong_y_quang_ba, dong_y_quang_ba),
      dong_y_nhac_lich = COALESCE(p_dong_y_nhac_lich, dong_y_nhac_lich),
      updated_at = now()
  WHERE id = v_kh_id
  RETURNING * INTO v_kh;

  RETURN jsonb_build_object(
    'ok', true,
    'khach_hang_id', v_kh.id,
    'ho_ten', v_kh.ho_ten,
    'so_dien_thoai', v_kh.so_dien_thoai,
    'dong_y_quang_ba', v_kh.dong_y_quang_ba,
    'dong_y_nhac_lich', v_kh.dong_y_nhac_lich
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_tuy_chon_rieng_tu_khach(text, text, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_tuy_chon_rieng_tu_khach(text, text, boolean, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.tao_yeu_cau_xoa_du_lieu(
  p_loai_yeu_cau text DEFAULT 'xoa_du_lieu',
  p_ly_do text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_kh_id uuid;
  v_yc_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  v_kh_id := private.khach_hang_id_hien_tai();
  IF v_kh_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_KHACH_HANG', 'thong_bao', 'Không tìm thấy hồ sơ khách hàng.');
  END IF;

  IF p_loai_yeu_cau NOT IN ('xoa_du_lieu', 'xuat_du_lieu') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Loại yêu cầu dữ liệu không hợp lệ.');
  END IF;

  INSERT INTO public.yeu_cau_du_lieu_ca_nhan (khach_hang_id, loai_yeu_cau, ly_do, trang_thai)
  VALUES (v_kh_id, p_loai_yeu_cau, NULLIF(trim(COALESCE(p_ly_do, '')), ''), 'cho_xu_ly')
  RETURNING id INTO v_yc_id;

  RETURN jsonb_build_object('ok', true, 'yeu_cau_id', v_yc_id, 'trang_thai', 'cho_xu_ly');
END;
$$;

REVOKE ALL ON FUNCTION public.tao_yeu_cau_xoa_du_lieu(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_yeu_cau_xoa_du_lieu(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.xu_ly_yeu_cau_du_lieu_ca_nhan(
  p_yeu_cau_id uuid,
  p_trang_thai text,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_yc public.yeu_cau_du_lieu_ca_nhan%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro = 'chu_trung_tam'
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được xử lý yêu cầu dữ liệu cá nhân.');
  END IF;

  IF p_trang_thai NOT IN ('dang_xu_ly', 'da_hoan_thanh', 'tu_choi') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Trạng thái xử lý không hợp lệ.');
  END IF;

  SELECT * INTO v_yc FROM public.yeu_cau_du_lieu_ca_nhan WHERE id = p_yeu_cau_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy yêu cầu dữ liệu cá nhân.');
  END IF;

  UPDATE public.yeu_cau_du_lieu_ca_nhan
  SET trang_thai = p_trang_thai,
      ghi_chu_xu_ly = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu_xu_ly),
      nguoi_xu_ly_id = v_nv_id,
      thoi_diem_xu_ly = now(),
      updated_at = now()
  WHERE id = p_yeu_cau_id;

  -- Nếu hoàn tất xóa dữ liệu: ẩn danh PII khách hàng nhưng giữ toàn bộ thanh_toan & audit log bất biến
  IF v_yc.loai_yeu_cau = 'xoa_du_lieu' AND p_trang_thai = 'da_hoan_thanh' THEN
    UPDATE public.khach_hang
    SET ho_ten = 'Khách hàng đã ẩn danh (' || ma_khach || ')',
        so_dien_thoai = NULL,
        email = NULL,
        dong_y_quang_ba = false,
        dong_y_nhac_lich = false,
        trang_thai = 'bi_khoa',
        updated_at = now()
    WHERE id = v_yc.khach_hang_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'yeu_cau_id', p_yeu_cau_id, 'trang_thai', p_trang_thai);
END;
$$;

REVOKE ALL ON FUNCTION public.xu_ly_yeu_cau_du_lieu_ca_nhan(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xu_ly_yeu_cau_du_lieu_ca_nhan(uuid, text, text) TO authenticated;

-- 7. RLS cho phan_hoi_danh_gia và yeu_cau_du_lieu_ca_nhan
ALTER TABLE public.phan_hoi_danh_gia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.yeu_cau_du_lieu_ca_nhan ENABLE ROW LEVEL SECURITY;

CREATE POLICY phan_hoi_danh_gia_select ON public.phan_hoi_danh_gia
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[])
    OR khach_hang_id = private.khach_hang_id_hien_tai()
  );

CREATE POLICY yeu_cau_du_lieu_ca_nhan_select ON public.yeu_cau_du_lieu_ca_nhan
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam']::public.vai_tro_nhan_vien[])
    OR khach_hang_id = private.khach_hang_id_hien_tai()
  );

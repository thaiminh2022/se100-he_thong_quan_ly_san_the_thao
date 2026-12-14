-- Milestone 3 (#36, #37, #38): Đồng bộ giao dịch & fallback cổng lỗi (D6, T15),
-- công nợ khách cố định (F6), hội viên, sổ cái điểm tích lũy và voucher (F2).
SET search_path TO public, extensions;

-- 1. Tham số cấu hình cho cổng thanh toán & hội viên (D6, F2)
INSERT INTO public.tham_so_he_thong (khoa, gia_tri, kieu_du_lieu, mo_ta)
VALUES
  ('cong_thanh_toan_dang_loi', 'false', 'boolean', 'Bật/tắt chế độ mô phỏng cổng thanh toán online đang gặp sự cố (D6, T15)'),
  ('diem_tich_luy_moi_vnd', '10000', 'integer', 'Số VNĐ chi tiêu hợp lệ để tích 1 điểm thưởng hội viên'),
  ('nguong_hang_dong', '100', 'integer', 'Điểm tích lũy tối thiểu đạt hạng Đồng'),
  ('nguong_hang_bac', '500', 'integer', 'Điểm tích lũy tối thiểu đạt hạng Bạc'),
  ('nguong_hang_vang', '1500', 'integer', 'Điểm tích lũy tối thiểu đạt hạng Vàng')
ON CONFLICT (khoa) DO NOTHING;

-- 2. Bảng lưu trạng thái phiên cổng thanh toán giả lập phục vụ đối soát (D6)
CREATE TABLE public.phien_cong_thanh_toan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_giao_dich text UNIQUE NOT NULL,
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  so_tien integer NOT NULL CHECK (so_tien > 0),
  trang_thai_cong text NOT NULL DEFAULT 'cho_xu_ly' CHECK (trang_thai_cong IN ('cho_xu_ly', 'thanh_cong', 'that_bai')),
  da_dong_bo boolean NOT NULL DEFAULT false,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phien_cong_thanh_toan_luot_dat_id
  ON public.phien_cong_thanh_toan (luot_dat_id);

CREATE TRIGGER trg_phien_cong_thanh_toan_updated_at
  BEFORE UPDATE ON public.phien_cong_thanh_toan
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- 3. RPC bật/tắt mô phỏng lỗi cổng, chuyển trả tại quầy (T15) & đồng bộ giao dịch treo (D6)
CREATE OR REPLACE FUNCTION public.bat_tat_loi_cong_thanh_toan(p_dang_loi boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được bật/tắt mô phỏng lỗi cổng thanh toán.');
  END IF;

  UPDATE public.tham_so_he_thong
  SET gia_tri = CASE WHEN COALESCE(p_dang_loi, false) THEN 'true' ELSE 'false' END,
      updated_at = now(),
      updated_by = auth.uid()
  WHERE khoa = 'cong_thanh_toan_dang_loi';

  RETURN jsonb_build_object('ok', true, 'cong_thanh_toan_dang_loi', COALESCE(p_dang_loi, false));
END;
$$;

REVOKE ALL ON FUNCTION public.bat_tat_loi_cong_thanh_toan(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bat_tat_loi_cong_thanh_toan(boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.chuyen_giu_cho_thanh_toan_quay(p_luot_dat_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_kh_id uuid;
  v_la_nv_quay boolean := false;
  v_cong_loi boolean := false;
  v_ld public.luot_dat%ROWTYPE;
  v_han_moi timestamptz;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  v_la_nv_quay := private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]);
  v_kh_id := private.khach_hang_id_hien_tai();

  SELECT COALESCE((SELECT gia_tri = 'true' FROM public.tham_so_he_thong WHERE khoa = 'cong_thanh_toan_dang_loi'), false)
  INTO v_cong_loi;

  IF NOT v_cong_loi THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CONG_DANG_HOAT_DONG', 'thong_bao', 'Cổng thanh toán đang hoạt động bình thường, vui lòng thanh toán cọc online.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF NOT v_la_nv_quay AND (v_kh_id IS NULL OR v_ld.khach_hang_id <> v_kh_id) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền thao tác lượt đặt này.');
  END IF;

  IF v_ld.trang_thai <> 'cho_coc' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ lượt đặt đang Chờ cọc mới chuyển sang giữ chỗ trả tiền mặt tại quầy.');
  END IF;

  IF v_ld.het_han_giu_cho IS NOT NULL AND v_ld.het_han_giu_cho <= now() THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'HET_HAN_GIU_CHO', 'thong_bao', 'Lượt đặt đã hết hạn giữ chỗ.');
  END IF;

  -- Giữ chỗ linh động có giới hạn (tối đa 30 phút hoặc tới giờ chơi), không giữ vô thời hạn
  v_han_moi := LEAST(v_ld.bat_dau, GREATEST(COALESCE(v_ld.het_han_giu_cho, now()), now() + interval '30 minutes'));

  UPDATE public.luot_dat
  SET het_han_giu_cho = v_han_moi,
      ghi_chu = trim(COALESCE(ghi_chu || ' | ', '') || 'Chuyển giữ chỗ trả tiền mặt tại quầy do cổng thanh toán lỗi'),
      updated_at = now()
  WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'luot_dat_id', p_luot_dat_id,
    'ma_dat', v_ld.ma_dat,
    'het_han_giu_cho', v_han_moi,
    'thong_bao', 'Đã chuyển sang giữ chỗ linh động để trả tiền mặt tại quầy.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.chuyen_giu_cho_thanh_toan_quay(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chuyen_giu_cho_thanh_toan_quay(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.dong_bo_giao_dich_treo(p_ma_giao_dich text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ma_gd text := trim(COALESCE(p_ma_giao_dich, ''));
  v_tt public.thanh_toan%ROWTYPE;
  v_phien public.phien_cong_thanh_toan%ROWTYPE;
  v_ld public.luot_dat%ROWTYPE;
  v_ma_sync text;
  v_ket_qua_cong public.trang_thai_giao_dich := 'thanh_cong';
  v_webhook_res jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được đồng bộ giao dịch treo.');
  END IF;

  IF v_ma_gd = '' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Mã giao dịch không hợp lệ.');
  END IF;

  v_ma_sync := v_ma_gd || '-SYNC';

  -- Nếu đã có bản ghi thành công hoặc bản ghi đồng bộ rồi -> trả về idempotent, không ghi trùng tiền
  IF EXISTS (
    SELECT 1 FROM public.thanh_toan tt
    WHERE (tt.ma_giao_dich = v_ma_gd AND tt.trang_thai = 'thanh_cong')
       OR tt.ma_giao_dich = v_ma_sync
  ) THEN
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent_duplicate', true,
      'ma_giao_dich', v_ma_gd,
      'thong_bao', 'Giao dịch này đã được đồng bộ trước đó, không ghi trùng tiền.'
    );
  END IF;

  SELECT * INTO v_tt
  FROM public.thanh_toan tt
  WHERE tt.ma_giao_dich = v_ma_gd
  LIMIT 1;

  SELECT * INTO v_phien
  FROM public.phien_cong_thanh_toan p
  WHERE p.ma_giao_dich = v_ma_gd
  FOR UPDATE;

  IF v_tt.id IS NULL AND v_phien.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy giao dịch treo cần đồng bộ.');
  END IF;

  SELECT * INTO v_ld
  FROM public.luot_dat ld
  WHERE ld.id = COALESCE(v_tt.luot_dat_id, v_phien.luot_dat_id);

  IF v_phien.id IS NOT NULL AND v_phien.trang_thai_cong = 'that_bai' THEN
    v_ket_qua_cong := 'that_bai';
  ELSE
    v_ket_qua_cong := 'thanh_cong';
  END IF;

  IF v_phien.id IS NOT NULL THEN
    UPDATE public.phien_cong_thanh_toan
    SET trang_thai_cong = v_ket_qua_cong::text,
        da_dong_bo = true,
        updated_at = now()
    WHERE id = v_phien.id;
  ELSE
    INSERT INTO public.phien_cong_thanh_toan (ma_giao_dich, luot_dat_id, so_tien, trang_thai_cong, da_dong_bo, ghi_chu)
    VALUES (v_ma_gd, v_ld.id, v_tt.so_tien, v_ket_qua_cong::text, true, 'Đồng bộ từ giao dịch treo tại quầy')
    ON CONFLICT (ma_giao_dich) DO UPDATE SET
      trang_thai_cong = EXCLUDED.trang_thai_cong,
      da_dong_bo = true,
      updated_at = now();
  END IF;

  v_webhook_res := public.xac_nhan_thanh_toan_webhook(
    v_ma_sync,
    v_ld.ma_dat,
    COALESCE(v_tt.so_tien, v_phien.so_tien),
    v_ket_qua_cong,
    jsonb_build_object('nguon', 'dong_bo_giao_dich_treo', 'ma_giao_dich_goc', v_ma_gd)
  );

  RETURN v_webhook_res;
END;
$$;

REVOKE ALL ON FUNCTION public.dong_bo_giao_dich_treo(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dong_bo_giao_dich_treo(text) TO authenticated;

-- 4. Báo cáo công nợ khách cố định (F6) — chỉ Chủ trung tâm và Kế toán
CREATE OR REPLACE FUNCTION public.bao_cao_cong_no_khach_co_dinh()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_danh_sach jsonb := '[]'::jsonb;
  v_tong_con_no bigint := 0;
  v_tong_cho_hoan bigint := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'ke_toan']::public.vai_tro_nhan_vien[]) THEN
    RAISE EXCEPTION 'Chỉ Chủ trung tâm hoặc Kế toán mới được xem báo cáo công nợ khách cố định.'
      USING ERRCODE = '42501';
  END IF;

  WITH chi_tiet_luot AS (
    SELECT
      ld.id AS luot_dat_id,
      ld.ma_dat,
      ld.khach_hang_id,
      ld.bat_dau,
      ld.ket_thuc,
      ld.trang_thai,
      ld.trang_thai_thanh_toan,
      ld.tien_san,
      ld.phi_huy,
      COALESCE((
        SELECT SUM(ct.thanh_tien) FILTER (WHERE ct.loai IN ('fb', 'thue_dung_cu', 'phi_phat_sinh'))
        FROM public.chi_tiet_hoa_don ct
        WHERE ct.luot_dat_id = ld.id
      ), 0) AS tong_dich_vu,
      COALESCE((
        SELECT SUM(ct.thanh_tien) FILTER (WHERE ct.loai = 'giam_gia')
        FROM public.chi_tiet_hoa_don ct
        WHERE ct.luot_dat_id = ld.id
      ), 0) AS tong_giam_tho,
      COALESCE((
        SELECT SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong')
        FROM public.thanh_toan tt
        WHERE tt.luot_dat_id = ld.id
      ), 0) AS tong_thu,
      COALESCE((
        SELECT SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong')
        FROM public.thanh_toan tt
        WHERE tt.luot_dat_id = ld.id
      ), 0) AS tong_hoan
    FROM public.luot_dat ld
    JOIN public.khach_hang kh ON kh.id = ld.khach_hang_id
    WHERE kh.la_khach_co_dinh = true
      AND ld.trang_thai NOT IN ('het_han')
  ),
  tinh_so_du AS (
    SELECT
      *,
      CASE
        WHEN trang_thai IN ('da_huy', 'vang_mat') THEN phi_huy
        ELSE GREATEST(0, tien_san + tong_dich_vu - LEAST(tong_giam_tho, tien_san + tong_dich_vu))
      END AS tong_phai_tra_chuan,
      (tong_thu - tong_hoan) AS thuc_thu_rong
    FROM chi_tiet_luot
  ),
  luot_no AS (
    SELECT
      *,
      GREATEST(0, tong_phai_tra_chuan - thuc_thu_rong) AS con_no,
      GREATEST(0, thuc_thu_rong - tong_phai_tra_chuan) AS tien_cho_hoan
    FROM tinh_so_du
    WHERE tong_phai_tra_chuan <> thuc_thu_rong
  ),
  theo_khach AS (
    SELECT
      kh.id AS khach_hang_id,
      kh.ma_khach,
      kh.ho_ten,
      kh.so_dien_thoai,
      COALESCE(SUM(ln.con_no), 0)::bigint AS tong_con_no,
      COALESCE(SUM(ln.tien_cho_hoan), 0)::bigint AS tong_cho_hoan,
      COUNT(ln.luot_dat_id)::integer AS so_luot_chua_tat_toan,
      jsonb_agg(
        jsonb_build_object(
          'luot_dat_id', ln.luot_dat_id,
          'ma_dat', ln.ma_dat,
          'bat_dau', ln.bat_dau,
          'trang_thai', ln.trang_thai,
          'trang_thai_thanh_toan', ln.trang_thai_thanh_toan,
          'tong_phai_tra', ln.tong_phai_tra_chuan,
          'thuc_thu_rong', ln.thuc_thu_rong,
          'con_no', ln.con_no,
          'tien_cho_hoan', ln.tien_cho_hoan
        )
        ORDER BY ln.bat_dau DESC
      ) AS cac_luot
    FROM public.khach_hang kh
    JOIN luot_no ln ON ln.khach_hang_id = kh.id
    GROUP BY kh.id, kh.ma_khach, kh.ho_ten, kh.so_dien_thoai
  )
  SELECT
    COALESCE(jsonb_agg(row_to_json(tk) ORDER BY tk.tong_con_no DESC, tk.ho_ten), '[]'::jsonb),
    COALESCE(SUM(tk.tong_con_no), 0),
    COALESCE(SUM(tk.tong_cho_hoan), 0)
  INTO v_danh_sach, v_tong_con_no, v_tong_cho_hoan
  FROM theo_khach tk;

  RETURN jsonb_build_object(
    'ok', true,
    'tong_con_no', v_tong_con_no,
    'tong_cho_hoan', v_tong_cho_hoan,
    'danh_sach', v_danh_sach
  );
END;
$$;

REVOKE ALL ON FUNCTION public.bao_cao_cong_no_khach_co_dinh() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bao_cao_cong_no_khach_co_dinh() TO authenticated;

-- 5. Hội viên, sổ cái điểm tích lũy & voucher (F2)
CREATE TABLE public.so_cai_diem (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_chong_trung text UNIQUE NOT NULL,
  khach_hang_id uuid NOT NULL REFERENCES public.khach_hang(id) ON DELETE RESTRICT,
  luot_dat_id uuid REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  loai text NOT NULL CHECK (loai IN ('tich_luy', 'dao_nguoc_hoan_tien', 'diem_bu_su_co', 'doi_uu_dai', 'dieu_chinh')),
  so_diem integer NOT NULL CHECK (so_diem <> 0),
  mo_ta text NOT NULL,
  nguoi_thuc_hien_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_so_cai_diem_khach_hang_id
  ON public.so_cai_diem (khach_hang_id, created_at DESC);

CREATE TRIGGER trg_so_cai_diem_bat_bien
  BEFORE UPDATE OR DELETE ON public.so_cai_diem
  FOR EACH ROW EXECUTE FUNCTION private.cam_sua_xoa_bat_bien();

REVOKE UPDATE, DELETE ON public.so_cai_diem FROM PUBLIC, anon, authenticated;

CREATE TABLE public.voucher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_voucher text UNIQUE NOT NULL,
  ten_chuong_trinh text NOT NULL,
  loai_giam text NOT NULL CHECK (loai_giam IN ('phan_tram', 'so_tien')),
  gia_tri integer NOT NULL CHECK (gia_tri > 0),
  giam_toi_da integer CHECK (giam_toi_da IS NULL OR giam_toi_da >= 0),
  don_toi_thieu integer NOT NULL DEFAULT 0 CHECK (don_toi_thieu >= 0),
  hang_toi_thieu public.hang_hoi_vien NOT NULL DEFAULT 'thuong',
  so_luot_toi_da integer CHECK (so_luot_toi_da IS NULL OR so_luot_toi_da > 0),
  da_dung integer NOT NULL DEFAULT 0 CHECK (da_dung >= 0),
  hieu_luc_tu date NOT NULL,
  het_han_tu date,
  trang_thai text NOT NULL DEFAULT 'cho_duyet' CHECK (trang_thai IN ('cho_duyet', 'da_duyet', 'tam_dung', 'het_han')),
  nguoi_tao_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  nguoi_duyet_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  thoi_diem_duyet timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (het_han_tu IS NULL OR het_han_tu > hieu_luc_tu),
  CHECK (loai_giam <> 'phan_tram' OR gia_tri <= 100)
);

CREATE TRIGGER trg_voucher_updated_at
  BEFORE UPDATE ON public.voucher
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_voucher
  AFTER INSERT OR UPDATE OR DELETE ON public.voucher
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

CREATE TABLE public.luot_dung_voucher (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid NOT NULL REFERENCES public.voucher(id) ON DELETE RESTRICT,
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  khach_hang_id uuid NOT NULL REFERENCES public.khach_hang(id) ON DELETE RESTRICT,
  so_tien_giam integer NOT NULL CHECK (so_tien_giam >= 0),
  chi_tiet_hoa_don_id uuid REFERENCES public.chi_tiet_hoa_don(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (voucher_id, luot_dat_id)
);

-- Helper tính hạng hội viên theo điểm
CREATE OR REPLACE FUNCTION private.tinh_hang_hoi_vien(p_diem integer)
RETURNS public.hang_hoi_vien
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
  v_dong integer := 100;
  v_bac integer := 500;
  v_vang integer := 1500;
BEGIN
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'nguong_hang_dong'), 100) INTO v_dong;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'nguong_hang_bac'), 500) INTO v_bac;
  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'nguong_hang_vang'), 1500) INTO v_vang;

  IF p_diem >= v_vang THEN
    RETURN 'vang'::public.hang_hoi_vien;
  ELSIF p_diem >= v_bac THEN
    RETURN 'bac'::public.hang_hoi_vien;
  ELSIF p_diem >= v_dong THEN
    RETURN 'dong'::public.hang_hoi_vien;
  ELSE
    RETURN 'thuong'::public.hang_hoi_vien;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.tao_voucher(
  p_ma_voucher text,
  p_ten_chuong_trinh text,
  p_loai_giam text,
  p_gia_tri integer,
  p_giam_toi_da integer DEFAULT NULL,
  p_don_toi_thieu integer DEFAULT 0,
  p_hang_toi_thieu public.hang_hoi_vien DEFAULT 'thuong',
  p_so_luot_toi_da integer DEFAULT NULL,
  p_hieu_luc_tu date DEFAULT CURRENT_DATE,
  p_het_han_tu date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv public.nhan_vien%ROWTYPE;
  v_ma text := upper(trim(COALESCE(p_ma_voucher, '')));
  v_v_id uuid;
  v_trang_thai text := 'cho_duyet';
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền tạo voucher.');
  END IF;

  IF v_ma = '' OR NULLIF(trim(COALESCE(p_ten_chuong_trinh, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập mã và tên chương trình voucher.');
  END IF;

  IF v_nv.vai_tro = 'chu_trung_tam' THEN
    v_trang_thai := 'da_duyet';
  END IF;

  INSERT INTO public.voucher (
    ma_voucher, ten_chuong_trinh, loai_giam, gia_tri, giam_toi_da,
    don_toi_thieu, hang_toi_thieu, so_luot_toi_da, hieu_luc_tu, het_han_tu,
    trang_thai, nguoi_tao_id,
    nguoi_duyet_id, thoi_diem_duyet
  )
  VALUES (
    v_ma, trim(p_ten_chuong_trinh), p_loai_giam, p_gia_tri, p_giam_toi_da,
    COALESCE(p_don_toi_thieu, 0), COALESCE(p_hang_toi_thieu, 'thuong'), p_so_luot_toi_da,
    COALESCE(p_hieu_luc_tu, CURRENT_DATE), p_het_han_tu,
    v_trang_thai, v_nv.id,
    CASE WHEN v_trang_thai = 'da_duyet' THEN v_nv.id ELSE NULL END,
    CASE WHEN v_trang_thai = 'da_duyet' THEN now() ELSE NULL END
  )
  RETURNING id INTO v_v_id;

  RETURN jsonb_build_object('ok', true, 'voucher_id', v_v_id, 'ma_voucher', v_ma, 'trang_thai', v_trang_thai);
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRUNG_MA', 'thong_bao', 'Mã voucher này đã tồn tại.');
  WHEN check_violation THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Thông số giá trị hoặc ngày hiệu lực voucher không hợp lệ.');
END;
$$;

REVOKE ALL ON FUNCTION public.tao_voucher(text, text, text, integer, integer, integer, public.hang_hoi_vien, integer, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_voucher(text, text, text, integer, integer, integer, public.hang_hoi_vien, integer, date, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.duyet_voucher(
  p_voucher_id uuid,
  p_trang_thai text DEFAULT 'da_duyet'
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
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro = 'chu_trung_tam'
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được phê duyệt hoặc tạm dừng voucher.');
  END IF;

  IF p_trang_thai NOT IN ('da_duyet', 'tam_dung', 'het_han') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Trạng thái voucher không hợp lệ.');
  END IF;

  UPDATE public.voucher
  SET trang_thai = p_trang_thai,
      nguoi_duyet_id = CASE WHEN p_trang_thai = 'da_duyet' THEN v_nv_id ELSE nguoi_duyet_id END,
      thoi_diem_duyet = CASE WHEN p_trang_thai = 'da_duyet' THEN now() ELSE thoi_diem_duyet END,
      updated_at = now()
  WHERE id = p_voucher_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy voucher.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'voucher_id', p_voucher_id, 'trang_thai', p_trang_thai);
END;
$$;

REVOKE ALL ON FUNCTION public.duyet_voucher(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.duyet_voucher(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.ap_dung_voucher_hoa_don(
  p_luot_dat_id uuid,
  p_ma_voucher text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_ma text := upper(trim(COALESCE(p_ma_voucher, '')));
  v_ld public.luot_dat%ROWTYPE;
  v_kh public.khach_hang%ROWTYPE;
  v_v public.voucher%ROWTYPE;
  v_hom_nay date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_tong_truoc_giam integer := 0;
  v_so_tien_giam integer := 0;
  v_ct_id uuid;
  v_thu_tu_hang_kh integer := 0;
  v_thu_tu_hang_yc integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được áp dụng voucher vào hóa đơn.');
  END IF;

  IF v_ma = '' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập mã voucher.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  SELECT * INTO v_kh FROM public.khach_hang WHERE id = v_ld.khach_hang_id;

  SELECT * INTO v_v FROM public.voucher WHERE upper(ma_voucher) = v_ma FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY_VOUCHER', 'thong_bao', 'Mã voucher không tồn tại.');
  END IF;

  IF v_v.trang_thai <> 'da_duyet' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_CHUA_DUYET', 'thong_bao', 'Voucher chưa được Chủ trung tâm phê duyệt hoặc đang tạm dừng.');
  END IF;

  IF v_hom_nay < v_v.hieu_luc_tu OR (v_v.het_han_tu IS NOT NULL AND v_hom_nay >= v_v.het_han_tu) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_HET_HAN', 'thong_bao', 'Voucher đã hết hạn hoặc chưa đến ngày hiệu lực.');
  END IF;

  IF v_v.so_luot_toi_da IS NOT NULL AND v_v.da_dung >= v_v.so_luot_toi_da THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_HET_LUOT', 'thong_bao', 'Voucher đã hết lượt sử dụng.');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.luot_dung_voucher ldv
    WHERE ldv.voucher_id = v_v.id AND ldv.luot_dat_id = p_luot_dat_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VOUCHER_DA_DUNG', 'thong_bao', 'Voucher này đã được áp dụng cho lượt đặt hiện tại.');
  END IF;

  v_thu_tu_hang_kh := CASE v_kh.hang_hoi_vien WHEN 'vang' THEN 3 WHEN 'bac' THEN 2 WHEN 'dong' THEN 1 ELSE 0 END;
  v_thu_tu_hang_yc := CASE v_v.hang_toi_thieu WHEN 'vang' THEN 3 WHEN 'bac' THEN 2 WHEN 'dong' THEN 1 ELSE 0 END;
  IF v_thu_tu_hang_kh < v_thu_tu_hang_yc THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_DU_HANG_HOI_VIEN', 'thong_bao', 'Hạng hội viên của khách hàng chưa đủ điều kiện áp dụng voucher này.');
  END IF;

  SELECT v_ld.tien_san + COALESCE(SUM(ct.thanh_tien) FILTER (WHERE ct.loai IN ('fb', 'thue_dung_cu', 'phi_phat_sinh')), 0)
  INTO v_tong_truoc_giam
  FROM public.chi_tiet_hoa_don ct
  WHERE ct.luot_dat_id = p_luot_dat_id;

  IF v_tong_truoc_giam < v_v.don_toi_thieu THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DAT_DON_TOI_THIEU', 'thong_bao', format('Hóa đơn cần tối thiểu %s đ để áp dụng voucher.', v_v.don_toi_thieu));
  END IF;

  IF v_v.loai_giam = 'phan_tram' THEN
    v_so_tien_giam := round((v_tong_truoc_giam::numeric * v_v.gia_tri) / 100.0)::integer;
    IF v_v.giam_toi_da IS NOT NULL THEN
      v_so_tien_giam := LEAST(v_so_tien_giam, v_v.giam_toi_da);
    END IF;
  ELSE
    v_so_tien_giam := v_v.gia_tri;
  END IF;

  v_so_tien_giam := LEAST(v_so_tien_giam, v_tong_truoc_giam);
  IF v_so_tien_giam <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số tiền giảm của voucher bằng 0.');
  END IF;

  INSERT INTO public.chi_tiet_hoa_don (
    luot_dat_id, loai, ten_muc, so_luong, don_gia, ma_giam_gia, nhan_vien_id, ghi_chu
  )
  VALUES (
    p_luot_dat_id, 'giam_gia', 'Voucher ' || v_v.ma_voucher || ' - ' || v_v.ten_chuong_trinh,
    1, v_so_tien_giam, v_v.ma_voucher, v_nv_id, 'Áp dụng voucher đã duyệt'
  )
  RETURNING id INTO v_ct_id;

  INSERT INTO public.luot_dung_voucher (
    voucher_id, luot_dat_id, khach_hang_id, so_tien_giam, chi_tiet_hoa_don_id
  )
  VALUES (
    v_v.id, p_luot_dat_id, v_ld.khach_hang_id, v_so_tien_giam, v_ct_id
  );

  UPDATE public.voucher
  SET da_dung = da_dung + 1,
      updated_at = now()
  WHERE id = v_v.id;

  PERFORM private.dong_bo_trang_thai_thanh_toan(p_luot_dat_id);
  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id;

  RETURN jsonb_build_object(
    'ok', true,
    'ma_voucher', v_v.ma_voucher,
    'so_tien_giam', v_so_tien_giam,
    'tong_du_kien', v_ld.tong_du_kien,
    'trang_thai_thanh_toan', v_ld.trang_thai_thanh_toan
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ap_dung_voucher_hoa_don(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ap_dung_voucher_hoa_don(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.tich_diem_tu_luot_dat(p_luot_dat_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ld public.luot_dat%ROWTYPE;
  v_kh public.khach_hang%ROWTYPE;
  v_vnd_moi_diem integer := 10000;
  v_tong_thu_hop_le integer := 0;
  v_diem_cong integer := 0;
  v_diem_moi integer := 0;
  v_hang_moi public.hang_hoi_vien;
  v_ma_chong_trung text;
BEGIN
  IF auth.uid() IS NULL OR NOT private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan']::public.vai_tro_nhan_vien[]) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được chốt tích điểm.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = p_luot_dat_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy lượt đặt.');
  END IF;

  IF v_ld.trang_thai <> 'hoan_thanh' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_HOAN_THANH', 'thong_bao', 'Chỉ tích điểm cho lượt đặt đã hoàn thành.');
  END IF;

  SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'diem_tich_luy_moi_vnd'), 10000)
  INTO v_vnd_moi_diem;

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0)
    - COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu_hop_le
  FROM public.thanh_toan tt
  WHERE tt.luot_dat_id = p_luot_dat_id;

  v_diem_cong := GREATEST(0, v_tong_thu_hop_le) / GREATEST(1, v_vnd_moi_diem);
  IF v_diem_cong <= 0 THEN
    RETURN jsonb_build_object('ok', true, 'so_diem_cong', 0, 'thong_bao', 'Số tiền hợp lệ chưa đủ 1 điểm tích lũy.');
  END IF;

  v_ma_chong_trung := 'tich_diem:' || p_luot_dat_id::text;

  INSERT INTO public.so_cai_diem (
    ma_chong_trung, khach_hang_id, luot_dat_id, loai, so_diem, mo_ta
  )
  VALUES (
    v_ma_chong_trung, v_ld.khach_hang_id, p_luot_dat_id, 'tich_luy', v_diem_cong,
    'Tích điểm hoàn thành lượt đặt ' || v_ld.ma_dat
  )
  ON CONFLICT (ma_chong_trung) DO NOTHING;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', true, 'idempotent_duplicate', true, 'so_diem_cong', 0, 'thong_bao', 'Lượt đặt này đã được tích điểm trước đó.');
  END IF;

  SELECT * INTO v_kh FROM public.khach_hang WHERE id = v_ld.khach_hang_id FOR UPDATE;
  v_diem_moi := GREATEST(0, v_kh.diem_tich_luy + v_diem_cong);
  v_hang_moi := private.tinh_hang_hoi_vien(v_diem_moi);

  UPDATE public.khach_hang
  SET diem_tich_luy = v_diem_moi,
      hang_hoi_vien = v_hang_moi,
      updated_at = now()
  WHERE id = v_kh.id;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent_duplicate', false,
    'so_diem_cong', v_diem_cong,
    'diem_tich_luy', v_diem_moi,
    'hang_hoi_vien', v_hang_moi
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tich_diem_tu_luot_dat(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tich_diem_tu_luot_dat(uuid) TO authenticated;

-- Cập nhật hoàn tiền để đảo ngược điểm tích lũy tương ứng một cách lũy đẳng nếu lượt đó đã từng tích điểm
CREATE OR REPLACE FUNCTION public.xac_nhan_da_hoan_tien(
  p_yeu_cau_id uuid,
  p_chung_tu_xac_nhan text,
  p_phuong_thuc public.phuong_thuc_thanh_toan DEFAULT 'qr_tinh_gia_lap'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_yc public.yeu_cau_hoan_tien%ROWTYPE;
  v_ld public.luot_dat%ROWTYPE;
  v_kh public.khach_hang%ROWTYPE;
  v_tong_thu integer := 0;
  v_tong_hoan integer := 0;
  v_ca_id uuid := NULL;
  v_tt_id uuid;
  v_ma_gd text;
  v_vnd_moi_diem integer := 10000;
  v_diem_dao integer := 0;
  v_diem_moi integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro = 'chu_trung_tam'
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới được xác nhận đã hoàn tiền.');
  END IF;

  IF NULLIF(trim(COALESCE(p_chung_tu_xac_nhan, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'THIEU_CHUNG_TU', 'thong_bao', 'Bắt buộc có mã/chứng từ xác nhận trước khi đánh dấu Đã hoàn.');
  END IF;

  SELECT * INTO v_yc FROM public.yeu_cau_hoan_tien WHERE id = p_yeu_cau_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy yêu cầu hoàn tiền.');
  END IF;

  IF v_yc.trang_thai <> 'da_duyet' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể xác nhận hoàn tiền cho yêu cầu đã được duyệt.');
  END IF;

  SELECT * INTO v_ld FROM public.luot_dat WHERE id = v_yc.luot_dat_id FOR UPDATE;

  SELECT
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'thu' AND tt.trang_thai = 'thanh_cong'), 0),
    COALESCE(SUM(tt.so_tien) FILTER (WHERE tt.loai = 'hoan' AND tt.trang_thai = 'thanh_cong'), 0)
  INTO v_tong_thu, v_tong_hoan
  FROM public.thanh_toan tt
  WHERE tt.luot_dat_id = v_yc.luot_dat_id;

  IF v_tong_hoan + v_yc.so_tien > v_tong_thu THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'VUOT_SO_DA_THU', 'thong_bao', 'Tổng hoàn sẽ vượt quá tổng số tiền đã thu thành công.');
  END IF;

  SELECT cl.id INTO v_ca_id
  FROM public.ca_lam cl
  WHERE cl.nhan_vien_id = v_nv_id AND cl.trang_thai = 'dang_mo'
  LIMIT 1;

  v_ma_gd := 'GD-HOAN-' || v_yc.ma_yeu_cau;

  INSERT INTO public.thanh_toan (
    ma_giao_dich, luot_dat_id, loai, so_tien, phuong_thuc, ma_tham_chieu, trang_thai, thu_ngan_id, ca_lam_id, ghi_chu
  )
  VALUES (
    v_ma_gd, v_yc.luot_dat_id, 'hoan', v_yc.so_tien, COALESCE(p_phuong_thuc, 'qr_tinh_gia_lap'),
    trim(p_chung_tu_xac_nhan), 'thanh_cong', v_nv_id, v_ca_id, v_yc.ly_do
  )
  RETURNING id INTO v_tt_id;

  UPDATE public.yeu_cau_hoan_tien
  SET trang_thai = 'da_hoan',
      chung_tu_xac_nhan = trim(p_chung_tu_xac_nhan),
      phuong_thuc_hoan = COALESCE(p_phuong_thuc, 'qr_tinh_gia_lap'),
      thanh_toan_id = v_tt_id,
      thoi_diem_hoan = now(),
      updated_at = now()
  WHERE id = p_yeu_cau_id;

  -- Đảo ngược điểm tích lũy nếu lượt đặt này đã được tích điểm trước đó
  IF EXISTS (SELECT 1 FROM public.so_cai_diem sc WHERE sc.luot_dat_id = v_yc.luot_dat_id AND sc.loai = 'tich_luy') THEN
    SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'diem_tich_luy_moi_vnd'), 10000)
    INTO v_vnd_moi_diem;
    v_diem_dao := v_yc.so_tien / GREATEST(1, v_vnd_moi_diem);
    IF v_diem_dao > 0 THEN
      INSERT INTO public.so_cai_diem (
        ma_chong_trung, khach_hang_id, luot_dat_id, loai, so_diem, mo_ta, nguoi_thuc_hien_id
      )
      VALUES (
        'dao_diem_hoan:' || p_yeu_cau_id::text, v_ld.khach_hang_id, v_yc.luot_dat_id,
        'dao_nguoc_hoan_tien', -v_diem_dao, 'Đảo ngược điểm do hoàn tiền ' || v_yc.ma_yeu_cau, v_nv_id
      )
      ON CONFLICT (ma_chong_trung) DO NOTHING;

      IF FOUND THEN
        SELECT * INTO v_kh FROM public.khach_hang WHERE id = v_ld.khach_hang_id FOR UPDATE;
        v_diem_moi := GREATEST(0, v_kh.diem_tich_luy - v_diem_dao);
        UPDATE public.khach_hang
        SET diem_tich_luy = v_diem_moi,
            hang_hoi_vien = private.tinh_hang_hoi_vien(v_diem_moi),
            updated_at = now()
        WHERE id = v_kh.id;
      END IF;
    END IF;
  END IF;

  PERFORM private.dong_bo_trang_thai_thanh_toan(v_yc.luot_dat_id);

  RETURN jsonb_build_object(
    'ok', true,
    'yeu_cau_id', p_yeu_cau_id,
    'thanh_toan_id', v_tt_id,
    'ma_giao_dich', v_ma_gd,
    'trang_thai', 'da_hoan'
  );
END;
$$;

-- 6. RLS cho các bảng mới
ALTER TABLE public.phien_cong_thanh_toan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.so_cai_diem ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voucher ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.luot_dung_voucher ENABLE ROW LEVEL SECURITY;

CREATE POLICY phien_cong_thanh_toan_select ON public.phien_cong_thanh_toan
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[])
    OR EXISTS (
      SELECT 1 FROM public.luot_dat ld
      WHERE ld.id = luot_dat_id AND ld.khach_hang_id = private.khach_hang_id_hien_tai()
    )
  );

CREATE POLICY so_cai_diem_select ON public.so_cai_diem
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[])
    OR khach_hang_id = private.khach_hang_id_hien_tai()
  );

CREATE POLICY voucher_select ON public.voucher
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[])
    OR trang_thai = 'da_duyet'
  );

CREATE POLICY luot_dung_voucher_select ON public.luot_dung_voucher
  FOR SELECT TO authenticated
  USING (
    private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'ke_toan']::public.vai_tro_nhan_vien[])
    OR khach_hang_id = private.khach_hang_id_hien_tai()
  );

-- Milestone 3 (#39, #40, #41): Yêu cầu bổ sung kho (E4), báo hỏng & đền bù dụng cụ theo khấu hao (E5, T9),
-- thông báo nội bộ Realtime cho lễ tân & chỉ thị nhân viên vệ sinh (G5).
SET search_path TO public, extensions;

-- 1. Tham số khấu hao đền bù & giá trị mua mới dụng cụ (E5)
ALTER TABLE public.hang_hoa_dung_cu
  ADD COLUMN IF NOT EXISTS gia_tri_mua_moi integer NOT NULL DEFAULT 0 CHECK (gia_tri_mua_moi >= 0);

INSERT INTO public.tham_so_he_thong (khoa, gia_tri, kieu_du_lieu, mo_ta)
VALUES
  ('khau_hao_hu_hong_nhe_pct', '30', 'integer', 'Tỷ lệ (%) giá trị mua mới đề xuất đền bù khi dụng cụ hư hỏng nhẹ'),
  ('khau_hao_hu_hong_nang_pct', '70', 'integer', 'Tỷ lệ (%) giá trị mua mới đề xuất đền bù khi dụng cụ hư hỏng nặng'),
  ('khau_hao_mat_pct', '100', 'integer', 'Tỷ lệ (%) giá trị mua mới đề xuất đền bù khi làm mất dụng cụ')
ON CONFLICT (khoa) DO NOTHING;

-- 2. Yêu cầu bổ sung kho (E4) — không tự ý cộng tồn kho nếu chưa có phiếu nhập kho
CREATE TABLE public.yeu_cau_bo_sung_kho (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_yeu_cau text UNIQUE NOT NULL,
  hang_hoa_id uuid NOT NULL REFERENCES public.hang_hoa_dung_cu(id) ON DELETE RESTRICT,
  so_luong_de_xuat integer NOT NULL CHECK (so_luong_de_xuat > 0),
  nguoi_yeu_cau_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  trang_thai text NOT NULL DEFAULT 'cho_duyet' CHECK (trang_thai IN ('cho_duyet', 'da_duyet', 'da_nhap_kho', 'tu_choi')),
  phieu_kho_id uuid REFERENCES public.phieu_kho(id) ON DELETE RESTRICT,
  ghi_chu text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_yeu_cau_bo_sung_kho_hang_hoa_id
  ON public.yeu_cau_bo_sung_kho (hang_hoa_id, created_at DESC);

CREATE TRIGGER trg_yeu_cau_bo_sung_kho_updated_at
  BEFORE UPDATE ON public.yeu_cau_bo_sung_kho
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_yeu_cau_bo_sung_kho
  AFTER INSERT OR UPDATE OR DELETE ON public.yeu_cau_bo_sung_kho
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 3. Phiếu báo hỏng tài sản & đền bù dụng cụ (E5, T9)
CREATE TABLE public.phieu_bao_hong_tai_san (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_phieu text UNIQUE NOT NULL,
  phieu_thue_id uuid UNIQUE NOT NULL REFERENCES public.phieu_thue_dung_cu(id) ON DELETE RESTRICT,
  luot_dat_id uuid NOT NULL REFERENCES public.luot_dat(id) ON DELETE RESTRICT,
  hang_hoa_id uuid NOT NULL REFERENCES public.hang_hoa_dung_cu(id) ON DELETE RESTRICT,
  so_luong integer NOT NULL CHECK (so_luong > 0),
  tinh_trang public.trang_thai_thue_dung_cu NOT NULL CHECK (tinh_trang IN ('hu_hong', 'mat')),
  muc_do_hu_hong text NOT NULL CHECK (muc_do_hu_hong IN ('nhe', 'nang', 'mat')),
  muc_den_de_xuat integer NOT NULL CHECK (muc_den_de_xuat >= 0),
  muc_den_xac_nhan integer NOT NULL CHECK (muc_den_xac_nhan >= 0),
  da_xac_nhan_den_bu boolean NOT NULL DEFAULT false,
  ly_do text NOT NULL,
  bang_chung text,
  nhan_vien_lap_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  nhan_vien_xac_nhan_id uuid REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  phieu_kho_id uuid REFERENCES public.phieu_kho(id) ON DELETE RESTRICT,
  chi_tiet_hoa_don_id uuid REFERENCES public.chi_tiet_hoa_don(id) ON DELETE RESTRICT,
  trang_thai text NOT NULL DEFAULT 'da_xac_nhan' CHECK (trang_thai IN ('cho_xac_nhan', 'da_xac_nhan', 'da_dong')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phieu_bao_hong_tai_san_hang_hoa_id
  ON public.phieu_bao_hong_tai_san (hang_hoa_id, created_at DESC);

CREATE TRIGGER trg_phieu_bao_hong_tai_san_updated_at
  BEFORE UPDATE ON public.phieu_bao_hong_tai_san
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

CREATE TRIGGER trg_nhat_ky_phieu_bao_hong_tai_san
  AFTER INSERT OR UPDATE OR DELETE ON public.phieu_bao_hong_tai_san
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

-- 4. Thông báo nội bộ Realtime & Nhiệm vụ vệ sinh (G5)
CREATE TABLE public.thong_bao_noi_bo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_chong_trung text UNIQUE NOT NULL,
  loai text NOT NULL,
  vai_tro_nhan public.vai_tro_nhan_vien NOT NULL,
  nguoi_nhan_nv_id uuid REFERENCES public.nhan_vien(id) ON DELETE CASCADE,
  tieu_de text NOT NULL,
  noi_dung text NOT NULL,
  su_co_id uuid REFERENCES public.su_co(id) ON DELETE CASCADE,
  san_id uuid REFERENCES public.san(id) ON DELETE CASCADE,
  da_doc boolean NOT NULL DEFAULT false,
  thoi_diem_doc timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_thong_bao_noi_bo_vai_tro_created
  ON public.thong_bao_noi_bo (vai_tro_nhan, da_doc, created_at DESC);

CREATE TABLE public.nhiem_vu_ve_sinh (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  san_id uuid NOT NULL REFERENCES public.san(id) ON DELETE CASCADE,
  khung_gio_du_kien text NOT NULL,
  chi_thi text NOT NULL,
  nguoi_giao_id uuid NOT NULL REFERENCES public.nhan_vien(id) ON DELETE RESTRICT,
  nhan_vien_ve_sinh_id uuid REFERENCES public.nhan_vien(id) ON DELETE SET NULL,
  trang_thai text NOT NULL DEFAULT 'moi' CHECK (trang_thai IN ('moi', 'dang_lam', 'hoan_thanh')),
  ghi_chu_hoan_thanh text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_nhiem_vu_ve_sinh_trang_thai
  ON public.nhiem_vu_ve_sinh (trang_thai, created_at DESC);

CREATE TRIGGER trg_nhiem_vu_ve_sinh_updated_at
  BEFORE UPDATE ON public.nhiem_vu_ve_sinh
  FOR EACH ROW EXECUTE FUNCTION private.cap_nhat_updated_at();

-- Thêm vào supabase_realtime (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'thong_bao_noi_bo'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.thong_bao_noi_bo;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'nhiem_vu_ve_sinh'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.nhiem_vu_ve_sinh;
  END IF;
END $$;

-- 5. RPCs cho E4 (#39)
CREATE OR REPLACE FUNCTION public.tao_yeu_cau_bo_sung_kho(
  p_hang_hoa_id uuid,
  p_so_luong_de_xuat integer,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_hh public.hang_hoa_dung_cu%ROWTYPE;
  v_yc_id uuid;
  v_ma_yc text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Quản lý vật tư hoặc Chủ trung tâm mới được lập yêu cầu bổ sung kho.');
  END IF;

  IF p_so_luong_de_xuat IS NULL OR p_so_luong_de_xuat <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Số lượng đề xuất phải lớn hơn 0.');
  END IF;

  SELECT * INTO v_hh FROM public.hang_hoa_dung_cu WHERE id = p_hang_hoa_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy mặt hàng trong kho.');
  END IF;

  v_ma_yc := 'BS-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));

  INSERT INTO public.yeu_cau_bo_sung_kho (
    ma_yeu_cau, hang_hoa_id, so_luong_de_xuat, nguoi_yeu_cau_id, trang_thai, ghi_chu
  )
  VALUES (
    v_ma_yc, p_hang_hoa_id, p_so_luong_de_xuat, v_nv_id, 'cho_duyet', NULLIF(trim(COALESCE(p_ghi_chu, '')), '')
  )
  RETURNING id INTO v_yc_id;

  RETURN jsonb_build_object('ok', true, 'yeu_cau_id', v_yc_id, 'ma_yeu_cau', v_ma_yc, 'trang_thai', 'cho_duyet');
END;
$$;

REVOKE ALL ON FUNCTION public.tao_yeu_cau_bo_sung_kho(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_yeu_cau_bo_sung_kho(uuid, integer, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(
  p_yeu_cau_id uuid,
  p_trang_thai text,
  p_phieu_kho_id uuid DEFAULT NULL,
  p_ghi_chu text DEFAULT NULL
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
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền cập nhật yêu cầu bổ sung kho.');
  END IF;

  IF p_trang_thai NOT IN ('da_duyet', 'da_nhap_kho', 'tu_choi') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Trạng thái yêu cầu bổ sung không hợp lệ.');
  END IF;

  UPDATE public.yeu_cau_bo_sung_kho
  SET trang_thai = p_trang_thai,
      phieu_kho_id = COALESCE(p_phieu_kho_id, phieu_kho_id),
      ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
      updated_at = now()
  WHERE id = p_yeu_cau_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy yêu cầu bổ sung kho.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'yeu_cau_id', p_yeu_cau_id, 'trang_thai', p_trang_thai);
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(uuid, text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(uuid, text, uuid, text) TO authenticated;

-- 6. RPC xử lý dụng cụ hư/mất, đề xuất khấu hao, yêu cầu xác nhận & lập phiếu báo hỏng (E5, T9)
CREATE OR REPLACE FUNCTION public.xu_ly_hu_hong_dung_cu(
  p_phieu_thue_id uuid,
  p_tinh_trang public.trang_thai_thue_dung_cu,
  p_muc_do_hu_hong text,
  p_muc_den_xac_nhan integer,
  p_xac_nhan_den_bu boolean,
  p_ly_do text,
  p_bang_chung text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_pt public.phieu_thue_dung_cu%ROWTYPE;
  v_hh public.hang_hoa_dung_cu%ROWTYPE;
  v_pct integer := 100;
  v_gia_tri_goc integer := 0;
  v_muc_den_de_xuat integer := 0;
  v_phieu_kho_id uuid;
  v_ma_phieu_kho text;
  v_ct_id uuid := NULL;
  v_bh_id uuid;
  v_ma_bh text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền xử lý dụng cụ hư/mất.');
  END IF;

  IF COALESCE(p_xac_nhan_den_bu, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_XAC_NHAN_DEN_BU', 'thong_bao', 'Nhân viên phải xác nhận mức đền bù trước khi cộng vào hóa đơn.');
  END IF;

  IF p_tinh_trang NOT IN ('hu_hong', 'mat') OR p_muc_do_hu_hong NOT IN ('nhe', 'nang', 'mat') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Tình trạng hoặc mức độ hư hỏng không hợp lệ.');
  END IF;

  IF p_muc_den_xac_nhan IS NULL OR p_muc_den_xac_nhan < 0 THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Mức đền bù xác nhận không được âm.');
  END IF;

  IF NULLIF(trim(COALESCE(p_ly_do, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập lý do/mô tả hư hỏng hoặc mất.');
  END IF;

  SELECT * INTO v_pt FROM public.phieu_thue_dung_cu WHERE id = p_phieu_thue_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy phiếu thuê dụng cụ.');
  END IF;

  IF v_pt.trang_thai <> 'dang_thue' OR EXISTS (
    SELECT 1 FROM public.phieu_bao_hong_tai_san b WHERE b.phieu_thue_id = p_phieu_thue_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_XU_LY_TRUOC_DO', 'thong_bao', 'Phiếu thuê này đã được xử lý trả hoặc báo hỏng trước đó.');
  END IF;

  SELECT * INTO v_hh FROM public.hang_hoa_dung_cu WHERE id = v_pt.hang_hoa_id FOR UPDATE;

  IF p_muc_do_hu_hong = 'nhe' THEN
    SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'khau_hao_hu_hong_nhe_pct'), 30) INTO v_pct;
  ELSIF p_muc_do_hu_hong = 'nang' THEN
    SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'khau_hao_hu_hong_nang_pct'), 70) INTO v_pct;
  ELSE
    SELECT COALESCE((SELECT gia_tri::integer FROM public.tham_so_he_thong WHERE khoa = 'khau_hao_mat_pct'), 100) INTO v_pct;
  END IF;

  v_gia_tri_goc := GREATEST(v_hh.gia_tri_mua_moi, v_hh.tien_coc_mac_dinh, v_hh.gia_thue * 10);
  v_muc_den_de_xuat := round((v_gia_tri_goc::numeric * v_pt.so_luong * v_pct) / 100.0)::integer;

  -- Trừ tồn kho nguyên vẹn
  UPDATE public.hang_hoa_dung_cu
  SET ton_kho = GREATEST(0, ton_kho - v_pt.so_luong),
      so_luong_kha_dung = LEAST(GREATEST(0, ton_kho - v_pt.so_luong), so_luong_kha_dung),
      tinh_trang = CASE WHEN GREATEST(0, ton_kho - v_pt.so_luong) = 0 THEN 'hu_hong_mat'::public.tinh_trang_dung_cu ELSE tinh_trang END,
      updated_at = now()
  WHERE id = v_pt.hang_hoa_id;

  v_ma_phieu_kho := 'BH-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.phieu_kho (ma_phieu, loai_phieu, luot_dat_id, nhan_vien_id, ghi_chu)
  VALUES (v_ma_phieu_kho, 'bao_hong', v_pt.luot_dat_id, v_nv_id, 'Báo hỏng từ phiếu thuê ' || v_pt.ma_phieu_thue)
  RETURNING id INTO v_phieu_kho_id;

  INSERT INTO public.chi_tiet_phieu_kho (phieu_kho_id, hang_hoa_id, so_luong, don_gia)
  VALUES (v_phieu_kho_id, v_pt.hang_hoa_id, v_pt.so_luong, v_gia_tri_goc);

  UPDATE public.phieu_thue_dung_cu
  SET trang_thai = p_tinh_trang,
      phieu_kho_tra_id = v_phieu_kho_id,
      nhan_vien_nhan_tra_id = v_nv_id,
      thoi_diem_tra = now(),
      da_hoan_coc_dung_cu = false,
      ghi_chu = trim(p_ly_do),
      updated_at = now()
  WHERE id = p_phieu_thue_id;

  IF p_muc_den_xac_nhan > 0 THEN
    INSERT INTO public.chi_tiet_hoa_don (
      luot_dat_id, loai, hang_hoa_id, phieu_kho_id, ten_muc, so_luong, don_gia, nhan_vien_id, ghi_chu
    )
    VALUES (
      v_pt.luot_dat_id, 'phi_phat_sinh', v_pt.hang_hoa_id, v_phieu_kho_id,
      'Bồi thường dụng cụ: ' || v_hh.ten_hang, 1, p_muc_den_xac_nhan, v_nv_id, trim(p_ly_do)
    )
    RETURNING id INTO v_ct_id;

    PERFORM private.dong_bo_trang_thai_thanh_toan(v_pt.luot_dat_id);
  END IF;

  v_ma_bh := 'PBH-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));

  INSERT INTO public.phieu_bao_hong_tai_san (
    ma_phieu, phieu_thue_id, luot_dat_id, hang_hoa_id, so_luong,
    tinh_trang, muc_do_hu_hong, muc_den_de_xuat, muc_den_xac_nhan,
    da_xac_nhan_den_bu, ly_do, bang_chung,
    nhan_vien_lap_id, nhan_vien_xac_nhan_id, phieu_kho_id, chi_tiet_hoa_don_id, trang_thai
  )
  VALUES (
    v_ma_bh, p_phieu_thue_id, v_pt.luot_dat_id, v_pt.hang_hoa_id, v_pt.so_luong,
    p_tinh_trang, p_muc_do_hu_hong, v_muc_den_de_xuat, p_muc_den_xac_nhan,
    true, trim(p_ly_do), NULLIF(trim(COALESCE(p_bang_chung, '')), ''),
    v_nv_id, v_nv_id, v_phieu_kho_id, v_ct_id, 'da_xac_nhan'
  )
  RETURNING id INTO v_bh_id;

  RETURN jsonb_build_object(
    'ok', true,
    'phieu_bao_hong_id', v_bh_id,
    'ma_phieu_bao_hong', v_ma_bh,
    'phieu_kho_id', v_phieu_kho_id,
    'muc_den_de_xuat', v_muc_den_de_xuat,
    'muc_den_xac_nhan', p_muc_den_xac_nhan,
    'chi_tiet_hoa_don_id', v_ct_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.xu_ly_hu_hong_dung_cu(uuid, public.trang_thai_thue_dung_cu, text, integer, boolean, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.xu_ly_hu_hong_dung_cu(uuid, public.trang_thai_thue_dung_cu, text, integer, boolean, text, text) TO authenticated;

-- 7. Cập nhật tao_ticket_su_co phát thông báo nội bộ cho Lễ tân & Chủ trung tâm (G5)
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
    ma_ticket, san_id, vi_tri_chi_tiet, muc_do, chan_dat_san, mo_ta,
    trang_thai, nguoi_bao_uid, nguoi_bao_ten, nguoi_bao_vai_tro
  )
  VALUES (
    v_ma_ticket, p_san_id, trim(p_vi_tri_chi_tiet), COALESCE(p_muc_do, 'trung_binh'),
    COALESCE(p_chan_dat_san, true), trim(p_mo_ta), 'moi', v_uid, v_ten, v_vai_tro
  )
  RETURNING id INTO v_su_co_id;

  IF COALESCE(p_chan_dat_san, true) = true AND v_san.trang_thai <> 'bao_tri' THEN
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
      'Ticket sự cố mới ' || v_ma_ticket || ' (' || v_san.ma_san || ')',
      v_ten || ' báo sự cố tại ' || trim(p_vi_tri_chi_tiet) || ': ' || trim(p_mo_ta),
      v_su_co_id, p_san_id
    ),
    (
      'su_co:' || v_su_co_id::text || ':chu_trung_tam', 'su_co_moi', 'chu_trung_tam',
      'Ticket sự cố mới ' || v_ma_ticket || ' (' || v_san.ma_san || ')',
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
    'san_trang_thai', CASE WHEN COALESCE(p_chan_dat_san, true) THEN 'bao_tri' ELSE v_san.trang_thai::text END,
    'so_luot_anh_huong', v_luot_anh_huong
  );
END;
$$;

-- 8. RPCs cho thông báo nội bộ & nhiệm vụ vệ sinh (G5)
CREATE OR REPLACE FUNCTION public.danh_dau_da_doc_thong_bao(p_thong_bao_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv public.nhan_vien%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP');
  END IF;

  SELECT * INTO v_nv FROM public.nhan_vien WHERE user_id = auth.uid() AND trang_thai = 'hoat_dong' LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN');
  END IF;

  UPDATE public.thong_bao_noi_bo
  SET da_doc = true,
      thoi_diem_doc = now()
  WHERE id = p_thong_bao_id
    AND vai_tro_nhan = v_nv.vai_tro;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.danh_dau_da_doc_thong_bao(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.danh_dau_da_doc_thong_bao(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.tao_nhiem_vu_ve_sinh(
  p_san_id uuid,
  p_khung_gio_du_kien text,
  p_chi_thi text,
  p_nhan_vien_ve_sinh_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_nv_id_task uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid() AND nv.trang_thai = 'hoat_dong' AND nv.vai_tro IN ('chu_trung_tam', 'le_tan')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm hoặc Lễ tân mới được giao chỉ thị vệ sinh.');
  END IF;

  IF NULLIF(trim(COALESCE(p_chi_thi, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Vui lòng nhập nội dung chỉ thị.');
  END IF;

  INSERT INTO public.nhiem_vu_ve_sinh (
    san_id, khung_gio_du_kien, chi_thi, nguoi_giao_id, nhan_vien_ve_sinh_id, trang_thai
  )
  VALUES (
    p_san_id, COALESCE(NULLIF(trim(COALESCE(p_khung_gio_du_kien, '')), ''), 'Trong ngày'),
    trim(p_chi_thi), v_nv_id, p_nhan_vien_ve_sinh_id, 'moi'
  )
  RETURNING id INTO v_nv_id_task;

  RETURN jsonb_build_object('ok', true, 'nhiem_vu_id', v_nv_id_task);
END;
$$;

REVOKE ALL ON FUNCTION public.tao_nhiem_vu_ve_sinh(uuid, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tao_nhiem_vu_ve_sinh(uuid, text, text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.cap_nhat_nhiem_vu_ve_sinh(
  p_nhiem_vu_id uuid,
  p_trang_thai text,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv public.nhan_vien%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan', 'nhan_vien_ve_sinh')
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền cập nhật nhiệm vụ vệ sinh.');
  END IF;

  IF p_trang_thai NOT IN ('moi', 'dang_lam', 'hoan_thanh') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Trạng thái nhiệm vụ không hợp lệ.');
  END IF;

  UPDATE public.nhiem_vu_ve_sinh
  SET trang_thai = p_trang_thai,
      nhan_vien_ve_sinh_id = CASE WHEN v_nv.vai_tro = 'nhan_vien_ve_sinh' THEN v_nv.id ELSE nhan_vien_ve_sinh_id END,
      ghi_chu_hoan_thanh = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu_hoan_thanh),
      updated_at = now()
  WHERE id = p_nhiem_vu_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy nhiệm vụ vệ sinh.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'nhiem_vu_id', p_nhiem_vu_id, 'trang_thai', p_trang_thai);
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_nhiem_vu_ve_sinh(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_nhiem_vu_ve_sinh(uuid, text, text) TO authenticated;

-- 9. RLS cho các bảng mới Phase 3
ALTER TABLE public.yeu_cau_bo_sung_kho ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phieu_bao_hong_tai_san ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thong_bao_noi_bo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nhiem_vu_ve_sinh ENABLE ROW LEVEL SECURITY;

CREATE POLICY yeu_cau_bo_sung_kho_select ON public.yeu_cau_bo_sung_kho
  FOR SELECT TO authenticated
  USING (private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'quan_ly_vat_tu', 'ke_toan']::public.vai_tro_nhan_vien[]));

CREATE POLICY phieu_bao_hong_tai_san_select ON public.phieu_bao_hong_tai_san
  FOR SELECT TO authenticated
  USING (private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'quan_ly_vat_tu', 'ke_toan']::public.vai_tro_nhan_vien[]));

CREATE POLICY thong_bao_noi_bo_select ON public.thong_bao_noi_bo
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.nhan_vien nv
      WHERE nv.user_id = auth.uid()
        AND nv.trang_thai = 'hoat_dong'
        AND nv.vai_tro = vai_tro_nhan
        AND (nguoi_nhan_nv_id IS NULL OR nguoi_nhan_nv_id = nv.id)
    )
  );

CREATE POLICY nhiem_vu_ve_sinh_select ON public.nhiem_vu_ve_sinh
  FOR SELECT TO authenticated
  USING (private.la_nhan_vien_hoat_dong(ARRAY['chu_trung_tam', 'le_tan', 'nhan_vien_ve_sinh']::public.vai_tro_nhan_vien[]));

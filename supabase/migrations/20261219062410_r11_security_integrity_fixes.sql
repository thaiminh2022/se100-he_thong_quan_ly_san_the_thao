-- R11 Final Sprint: vá các lỗi bảo mật & toàn vẹn đã kiểm chứng trong mã (không sửa migration cũ).

-- 1. khach_hang: bỏ chính sách INSERT trực tiếp qua PostgREST.
--    Hồ sơ khách chỉ được tạo bởi hàm SECURITY DEFINER (trigger xu_ly_nguoi_dung_moi, dat_san,
--    dat_san_ho...). Chính sách cũ cho phép tài khoản nhân viên (không có dòng khach_hang) hoặc lễ tân
--    tự chèn dòng với diem_tich_luy / hang_hoi_vien / la_khach_co_dinh tùy ý (giả mạo hạng hội viên F2).
DROP POLICY IF EXISTS "khach_hang_insert_chinh_minh_hoac_le_tan" ON public.khach_hang;

-- 2. D6: chỉ đồng bộ giao dịch THU đang treo (cho_xu_ly).
--    Bản cũ không kiểm tra trạng thái dòng gốc nên gọi đồng bộ trên giao dịch 'that_bai' sẽ ghi
--    một dòng '<mã>-SYNC' thành công và xác nhận lượt đặt chưa trả tiền.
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

  -- Đã có bản ghi thành công hoặc bản ghi đồng bộ -> idempotent, không ghi trùng tiền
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

  IF v_tt.id IS NOT NULL AND (v_tt.trang_thai <> 'cho_xu_ly' OR v_tt.loai <> 'thu') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Chỉ đồng bộ được giao dịch thu đang treo (chờ xử lý); giao dịch thất bại không được ghi nhận thành công.'
    );
  END IF;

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

  -- Cổng giả lập: không có phiên cổng ghi nhận thất bại thì giao dịch treo được coi là thành công.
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

-- 3. E5/T9: nhan_tra_dung_cu chỉ nhận trả nguyên vẹn.
--    Nhánh 'hu_hong'/'mat' cũ bỏ qua đề xuất khấu hao, xác nhận đền bù, phiếu báo hỏng tài sản và
--    phí trên hóa đơn, đồng thời khóa vĩnh viễn phiếu thuê khỏi xu_ly_hu_hong_dung_cu.
CREATE OR REPLACE FUNCTION public.nhan_tra_dung_cu(
  p_phieu_thue_id uuid,
  p_tinh_trang_tra public.trang_thai_thue_dung_cu DEFAULT 'da_tra',
  p_hoan_coc boolean DEFAULT true,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nv_id uuid;
  v_pt public.phieu_thue_dung_cu%ROWTYPE;
  v_phieu_kho_id uuid;
  v_ma_phieu text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT nv.id INTO v_nv_id
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'le_tan', 'quan_ly_vat_tu')
  LIMIT 1;

  IF v_nv_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền nhận trả dụng cụ.');
  END IF;

  IF p_tinh_trang_tra IS DISTINCT FROM 'da_tra' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Dụng cụ hư hỏng/mất phải xử lý qua quy trình đề xuất & xác nhận đền bù (E5).'
    );
  END IF;

  SELECT * INTO v_pt FROM public.phieu_thue_dung_cu WHERE id = p_phieu_thue_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy phiếu thuê dụng cụ.');
  END IF;

  IF v_pt.trang_thai <> 'dang_thue' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'DA_NHAN_TRA_TRUOC_DO', 'thong_bao', 'Phiếu thuê dụng cụ này đã được xử lý trả trước đó.');
  END IF;

  PERFORM 1 FROM public.hang_hoa_dung_cu WHERE id = v_pt.hang_hoa_id FOR UPDATE;

  UPDATE public.hang_hoa_dung_cu
  SET so_luong_kha_dung = LEAST(ton_kho, so_luong_kha_dung + v_pt.so_luong),
      tinh_trang = 'san_sang',
      updated_at = now()
  WHERE id = v_pt.hang_hoa_id;

  v_ma_phieu := 'TR-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.phieu_kho (ma_phieu, loai_phieu, luot_dat_id, nhan_vien_id, ghi_chu)
  VALUES (v_ma_phieu, 'tra', v_pt.luot_dat_id, v_nv_id, COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), 'Nhận trả dụng cụ ' || v_pt.ma_phieu_thue))
  RETURNING id INTO v_phieu_kho_id;

  INSERT INTO public.chi_tiet_phieu_kho (phieu_kho_id, hang_hoa_id, so_luong, don_gia)
  VALUES (v_phieu_kho_id, v_pt.hang_hoa_id, v_pt.so_luong, v_pt.don_gia_thue);

  UPDATE public.phieu_thue_dung_cu
  SET trang_thai = 'da_tra',
      phieu_kho_tra_id = v_phieu_kho_id,
      nhan_vien_nhan_tra_id = v_nv_id,
      thoi_diem_tra = now(),
      da_hoan_coc_dung_cu = COALESCE(p_hoan_coc, true),
      ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
      updated_at = now()
  WHERE id = p_phieu_thue_id;

  RETURN jsonb_build_object(
    'ok', true,
    'phieu_thue_id', p_phieu_thue_id,
    'trang_thai', 'da_tra',
    'phieu_kho_tra_id', v_phieu_kho_id,
    'da_hoan_coc_dung_cu', COALESCE(p_hoan_coc, true)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.nhan_tra_dung_cu(uuid, public.trang_thai_thue_dung_cu, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nhan_tra_dung_cu(uuid, public.trang_thai_thue_dung_cu, boolean, text) TO authenticated;

-- 4. G5: đánh dấu đã đọc chỉ trên thông báo mà chính nhân viên được phép xem
--    (cùng điều kiện với chính sách thong_bao_noi_bo_select).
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
    AND vai_tro_nhan = v_nv.vai_tro
    AND (nguoi_nhan_nv_id IS NULL OR nguoi_nhan_nv_id = v_nv.id);

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.danh_dau_da_doc_thong_bao(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.danh_dau_da_doc_thong_bao(uuid) TO authenticated;

-- 5. N5: nhật ký thao tác cho đăng ký & thu lệ phí giải đấu (giai_dau đã có trigger tương tự).
CREATE TRIGGER trg_nhat_ky_dang_ky_giai_dau
  AFTER INSERT OR UPDATE OR DELETE ON public.dang_ky_giai_dau
  FOR EACH ROW EXECUTE FUNCTION private.ghi_nhat_ky_thao_tac();

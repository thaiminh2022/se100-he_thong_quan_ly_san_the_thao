-- Fix: Khi xác nhận "Đã nhập kho" trên Yêu cầu bổ sung kho, tự động lập phiếu nhập kho
-- và cộng tồn kho / số lượng khả dụng nguyên vẹn (chống bấm trùng bằng FOR UPDATE + kiểm tra trạng thái).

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
  v_nv public.nhan_vien%ROWTYPE;
  v_yc public.yeu_cau_bo_sung_kho%ROWTYPE;
  v_hh public.hang_hoa_dung_cu%ROWTYPE;
  v_phieu_id uuid;
  v_ma_phieu text;
  v_ghi_chu_phieu text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'CHUA_DANG_NHAP', 'thong_bao', 'Vui lòng đăng nhập.');
  END IF;

  SELECT * INTO v_nv
  FROM public.nhan_vien nv
  WHERE nv.user_id = auth.uid()
    AND nv.trang_thai = 'hoat_dong'
    AND nv.vai_tro IN ('chu_trung_tam', 'quan_ly_vat_tu')
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Bạn không có quyền cập nhật yêu cầu bổ sung kho.');
  END IF;

  IF p_trang_thai NOT IN ('da_duyet', 'da_nhap_kho', 'tu_choi') THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_HOP_LE', 'thong_bao', 'Trạng thái yêu cầu bổ sung không hợp lệ.');
  END IF;

  IF p_trang_thai IN ('da_duyet', 'tu_choi') AND v_nv.vai_tro <> 'chu_trung_tam' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_CO_QUYEN', 'thong_bao', 'Chỉ Chủ trung tâm mới có quyền duyệt hoặc từ chối yêu cầu bổ sung kho.');
  END IF;

  SELECT * INTO v_yc
  FROM public.yeu_cau_bo_sung_kho
  WHERE id = p_yeu_cau_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy yêu cầu bổ sung kho.');
  END IF;

  IF p_trang_thai IN ('da_duyet', 'tu_choi') AND v_yc.trang_thai <> 'cho_duyet' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể duyệt hoặc từ chối yêu cầu đang ở trạng thái Chờ duyệt.');
  END IF;

  IF p_trang_thai = 'da_nhap_kho' AND v_yc.trang_thai <> 'da_duyet' THEN
    RETURN jsonb_build_object('ok', false, 'ma_loi', 'TRANG_THAI_KHONG_HOP_LE', 'thong_bao', 'Chỉ có thể xác nhận nhập kho cho yêu cầu đã được duyệt.');
  END IF;

  v_phieu_id := COALESCE(p_phieu_kho_id, v_yc.phieu_kho_id);

  IF p_trang_thai = 'da_nhap_kho' AND v_phieu_id IS NULL THEN
    SELECT * INTO v_hh
    FROM public.hang_hoa_dung_cu
    WHERE id = v_yc.hang_hoa_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'ma_loi', 'KHONG_TIM_THAY', 'thong_bao', 'Không tìm thấy mặt hàng tương ứng trong kho.');
    END IF;

    v_ma_phieu := 'NK-'
      || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMMDDHH24MISS')
      || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

    v_ghi_chu_phieu := 'Nhập theo yêu cầu bổ sung ' || v_yc.ma_yeu_cau
      || CASE
           WHEN NULLIF(trim(COALESCE(p_ghi_chu, v_yc.ghi_chu, '')), '') IS NOT NULL
             THEN ' — ' || trim(COALESCE(p_ghi_chu, v_yc.ghi_chu))
           ELSE ''
         END;

    INSERT INTO public.phieu_kho (ma_phieu, loai_phieu, nhan_vien_id, ghi_chu)
    VALUES (v_ma_phieu, 'nhap', v_nv.id, v_ghi_chu_phieu)
    RETURNING id INTO v_phieu_id;

    UPDATE public.hang_hoa_dung_cu
    SET ton_kho = ton_kho + v_yc.so_luong_de_xuat,
        so_luong_kha_dung = so_luong_kha_dung + v_yc.so_luong_de_xuat,
        tinh_trang = 'san_sang',
        updated_at = now()
    WHERE id = v_yc.hang_hoa_id;

    INSERT INTO public.chi_tiet_phieu_kho (phieu_kho_id, hang_hoa_id, so_luong, don_gia)
    VALUES (v_phieu_id, v_yc.hang_hoa_id, v_yc.so_luong_de_xuat, 0);
  END IF;

  UPDATE public.yeu_cau_bo_sung_kho
  SET trang_thai = p_trang_thai,
      phieu_kho_id = COALESCE(v_phieu_id, phieu_kho_id),
      ghi_chu = COALESCE(NULLIF(trim(COALESCE(p_ghi_chu, '')), ''), ghi_chu),
      updated_at = now()
  WHERE id = p_yeu_cau_id;

  RETURN jsonb_build_object(
    'ok', true,
    'yeu_cau_id', p_yeu_cau_id,
    'trang_thai', p_trang_thai,
    'phieu_kho_id', v_phieu_id,
    'ma_phieu', v_ma_phieu
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(uuid, text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cap_nhat_yeu_cau_bo_sung_kho(uuid, text, uuid, text) TO authenticated;

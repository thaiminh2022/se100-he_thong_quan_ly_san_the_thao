-- =============================================================================
-- PR 5: Đặt nhiều khung giờ không liên tiếp (hoặc nhiều sân) trong 1 lần đặt
-- - Thêm cột ma_nhom_dat trên public.luot_dat kèm partial index
-- - Thêm RPC nguyên tử public.dat_nhieu_khung_gio(...) gọi lại public.dat_san(...)
--   trong subtransaction (1 khung giờ lỗi -> rollback toàn bộ)
-- =============================================================================

ALTER TABLE public.luot_dat
  ADD COLUMN IF NOT EXISTS ma_nhom_dat text;

CREATE INDEX IF NOT EXISTS idx_luot_dat_ma_nhom_dat
  ON public.luot_dat (ma_nhom_dat)
  WHERE ma_nhom_dat IS NOT NULL;

CREATE OR REPLACE FUNCTION public.dat_nhieu_khung_gio(
  p_cac_khung_gio jsonb,
  p_khach_hang_id uuid DEFAULT NULL,
  p_khach_vang_lai jsonb DEFAULT NULL,
  p_kenh_dat public.kenh_dat DEFAULT 'online',
  p_xac_nhan_dieu_khoan boolean DEFAULT false,
  p_ghi_chu text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_so_luong integer;
  v_ma_nhom_dat text;
  v_item jsonb;
  v_idx integer := 0;
  v_san_id uuid;
  v_bat_dau timestamptz;
  v_ket_thuc timestamptz;
  v_kq jsonb;
  v_loi jsonb := NULL;
  v_cac_luot_dat jsonb := '[]'::jsonb;
  v_tong_tien_san integer := 0;
  v_tong_tien_coc integer := 0;
  v_tong_du_kien integer := 0;
BEGIN
  IF p_cac_khung_gio IS NULL OR jsonb_typeof(p_cac_khung_gio) <> 'array' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Danh sách khung giờ đặt sân không hợp lệ.'
    );
  END IF;

  v_so_luong := jsonb_array_length(p_cac_khung_gio);
  IF v_so_luong < 1 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'KHONG_HOP_LE',
      'thong_bao', 'Vui lòng chọn ít nhất một khung giờ.'
    );
  END IF;

  IF v_so_luong > 10 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'ma_loi', 'VUOT_GIOI_HAN',
      'thong_bao', 'Mỗi lần đặt chỉ hỗ trợ tối đa 10 khung giờ.'
    );
  END IF;

  IF v_so_luong > 1 THEN
    v_ma_nhom_dat := 'NHOM-'
      || to_char(timezone('Asia/Ho_Chi_Minh', now()), 'YYYYMMDD')
      || '-'
      || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));
  ELSE
    v_ma_nhom_dat := NULL;
  END IF;

  BEGIN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_cac_khung_gio)
    LOOP
      v_idx := v_idx + 1;

      IF jsonb_typeof(v_item) <> 'object'
        OR NULLIF(trim(COALESCE(v_item->>'san_id', '')), '') IS NULL
        OR NULLIF(trim(COALESCE(v_item->>'bat_dau', '')), '') IS NULL
        OR NULLIF(trim(COALESCE(v_item->>'ket_thuc', '')), '') IS NULL
      THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', 'KHONG_HOP_LE',
          'thong_bao', format('Khung giờ thứ %s thiếu thông tin sân hoặc thời gian.', v_idx)
        );
        RAISE EXCEPTION 'DAT_NHIEU_THAT_BAI';
      END IF;

      v_san_id := (v_item->>'san_id')::uuid;
      v_bat_dau := (v_item->>'bat_dau')::timestamptz;
      v_ket_thuc := (v_item->>'ket_thuc')::timestamptz;

      v_kq := public.dat_san(
        p_san_id => v_san_id,
        p_bat_dau => v_bat_dau,
        p_ket_thuc => v_ket_thuc,
        p_khach_hang_id => p_khach_hang_id,
        p_khach_vang_lai => p_khach_vang_lai,
        p_kenh_dat => p_kenh_dat,
        p_xac_nhan_dieu_khoan => p_xac_nhan_dieu_khoan,
        p_ghi_chu => p_ghi_chu
      );

      IF COALESCE((v_kq->>'ok')::boolean, false) IS NOT TRUE THEN
        v_loi := jsonb_build_object(
          'ok', false,
          'ma_loi', COALESCE(v_kq->>'ma_loi', 'LOI_DAT_SAN'),
          'thong_bao', format(
            'Khung giờ #%s không thể đặt: %s Toàn bộ nhóm đặt đã được hủy để tránh đặt thiếu.',
            v_idx,
            COALESCE(v_kq->>'thong_bao', 'Lỗi không xác định.')
          ),
          'goi_y', COALESCE(v_kq->'goi_y', '[]'::jsonb)
        );
        RAISE EXCEPTION 'DAT_NHIEU_THAT_BAI';
      END IF;

      IF v_ma_nhom_dat IS NOT NULL THEN
        UPDATE public.luot_dat
        SET ma_nhom_dat = v_ma_nhom_dat
        WHERE id = (v_kq->>'luot_dat_id')::uuid;
      END IF;

      v_tong_tien_san := v_tong_tien_san + COALESCE((v_kq->>'tien_san')::integer, 0);
      v_tong_tien_coc := v_tong_tien_coc + COALESCE((v_kq->>'tien_coc_yeu_cau')::integer, 0);
      v_tong_du_kien := v_tong_du_kien + COALESCE((v_kq->>'tong_du_kien')::integer, 0);
      v_cac_luot_dat := v_cac_luot_dat || jsonb_build_array(v_kq);
    END LOOP;
  EXCEPTION
    WHEN OTHERS THEN
      IF v_loi IS NOT NULL THEN
        RETURN v_loi;
      END IF;
      RAISE;
  END;

  RETURN jsonb_build_object(
    'ok', true,
    'ma_nhom_dat', v_ma_nhom_dat,
    'tong_tien_san', v_tong_tien_san,
    'tong_tien_coc', v_tong_tien_coc,
    'tong_du_kien', v_tong_du_kien,
    'cac_luot_dat', v_cac_luot_dat
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.dat_nhieu_khung_gio(
  jsonb, uuid, jsonb, public.kenh_dat, boolean, text
) TO authenticated;

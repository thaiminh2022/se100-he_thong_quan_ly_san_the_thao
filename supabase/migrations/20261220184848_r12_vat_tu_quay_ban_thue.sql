-- R12: Quầy F&B và cho thuê dụng cụ cho Quản lý vật tư (E1, E2, mục 4 đặc tả).
-- RPC ban_hang_gan_luot_dat / cho_thue_dung_cu đã cho phép quan_ly_vat_tu, nhưng RLS của luot_dat
-- cấm vai trò này đọc lượt đặt (bảo vệ thông tin khách, A2/N1), nên không chọn được lượt để gắn.
-- Hàm dưới chỉ trả mã đặt, sân và giờ của lượt còn phục vụ trong hôm nay: không họ tên,
-- số điện thoại hay số tiền.

CREATE OR REPLACE FUNCTION public.danh_sach_luot_dat_quay_vat_tu()
RETURNS TABLE (
  luot_dat_id uuid,
  ma_dat text,
  ma_san text,
  ten_san text,
  bat_dau timestamptz,
  ket_thuc timestamptz,
  trang_thai public.trang_thai_luot_dat
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.la_nhan_vien_hoat_dong(
    ARRAY['chu_trung_tam', 'le_tan', 'quan_ly_vat_tu']::public.vai_tro_nhan_vien[]
  ) THEN
    RAISE EXCEPTION 'Bạn không có quyền xem danh sách lượt đặt tại quầy.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT ld.id, ld.ma_dat, s.ma_san, s.ten_san, ld.bat_dau, ld.ket_thuc, ld.trang_thai
  FROM public.luot_dat ld
  JOIN public.san s ON s.id = ld.san_id
  WHERE ld.trang_thai IN ('da_xac_nhan', 'dang_su_dung')
    AND (ld.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
      = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
  ORDER BY (ld.trang_thai = 'dang_su_dung') DESC, ld.bat_dau, s.ma_san;
END;
$$;

REVOKE ALL ON FUNCTION public.danh_sach_luot_dat_quay_vat_tu() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.danh_sach_luot_dat_quay_vat_tu() TO authenticated;

-- Milestone 1 (#8): Bật Supabase Realtime cho lưới lịch và trạng thái sân.
ALTER PUBLICATION supabase_realtime
  ADD TABLE public.luot_dat, public.lich_giu_cho, public.san;

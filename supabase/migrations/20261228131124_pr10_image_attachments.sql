-- PR10: Hỗ trợ đính kèm tối đa 5 ảnh minh chứng (Supabase Storage bucket `minh-chung`)
-- cho 3 luồng: đánh giá lượt chơi, ticket sự cố sân và phiếu báo hỏng dụng cụ.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'minh-chung',
  'minh-chung',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'minh_chung_select_public'
  ) THEN
    CREATE POLICY "minh_chung_select_public"
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'minh-chung');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'minh_chung_insert_authenticated'
  ) THEN
    CREATE POLICY "minh_chung_insert_authenticated"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'minh-chung'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'minh_chung_delete_owner'
  ) THEN
    CREATE POLICY "minh_chung_delete_owner"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'minh-chung'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
END
$$;

ALTER TABLE public.phan_hoi_danh_gia
  ADD COLUMN IF NOT EXISTS anh_dinh_kem text[] NOT NULL DEFAULT '{}'
  CONSTRAINT phan_hoi_danh_gia_anh_dinh_kem_max CHECK (cardinality(anh_dinh_kem) <= 5);

ALTER TABLE public.su_co
  ADD COLUMN IF NOT EXISTS anh_dinh_kem text[] NOT NULL DEFAULT '{}'
  CONSTRAINT su_co_anh_dinh_kem_max CHECK (cardinality(anh_dinh_kem) <= 5);

ALTER TABLE public.phieu_bao_hong_tai_san
  ADD COLUMN IF NOT EXISTS anh_dinh_kem text[] NOT NULL DEFAULT '{}'
  CONSTRAINT phieu_bao_hong_tai_san_anh_dinh_kem_max CHECK (cardinality(anh_dinh_kem) <= 5);

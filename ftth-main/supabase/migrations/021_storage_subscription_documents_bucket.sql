-- Storage bucket for subscription documents (identity, bills, payment proofs)
-- Fix for: 404 Bucket not found

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'subscription-documents'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('subscription-documents', 'subscription-documents', TRUE);
  END IF;
END $$;

-- RLS policies for storage.objects
-- Note: policies are created only if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND policyname='Public read subscription documents'
  ) THEN
    CREATE POLICY "Public read subscription documents"
      ON storage.objects
      FOR SELECT
      TO public
      USING (bucket_id = 'subscription-documents');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND policyname='Users upload own subscription documents'
  ) THEN
    CREATE POLICY "Users upload own subscription documents"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'subscription-documents'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND policyname='Users update own subscription documents'
  ) THEN
    CREATE POLICY "Users update own subscription documents"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'subscription-documents'
        AND (storage.foldername(name))[1] = auth.uid()::text
      )
      WITH CHECK (
        bucket_id = 'subscription-documents'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND policyname='Users delete own subscription documents'
  ) THEN
    CREATE POLICY "Users delete own subscription documents"
      ON storage.objects
      FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'subscription-documents'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;

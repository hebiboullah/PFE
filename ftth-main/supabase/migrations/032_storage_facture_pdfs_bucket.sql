DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'facture-pdfs'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('facture-pdfs', 'facture-pdfs', FALSE);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND policyname='Users can read own facture pdfs'
  ) THEN
    CREATE POLICY "Users can read own facture pdfs"
      ON storage.objects
      FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'facture-pdfs'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;

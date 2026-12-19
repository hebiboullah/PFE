-- 035 - Documents clients privés
--
-- Le bucket « subscription-documents » contient les pièces d'identité, les
-- justificatifs de domicile, les preuves de paiement et les photos
-- d'incident. Il était public (migration 021) : toute personne ayant le lien
-- pouvait ouvrir ces documents.
--
-- Désormais :
--   - le bucket est privé ;
--   - un client lit seulement ses propres fichiers (dossier = son user_id) ;
--   - le personnel (staff/admin) lit tous les fichiers ;
--   - les applications ouvrent les documents par URL signée temporaire.
-- Les adresses déjà enregistrées en base restent valables : le backoffice en
-- extrait le chemin du fichier pour créer l'URL signée.

UPDATE storage.buckets
SET public = FALSE
WHERE id = 'subscription-documents';

DROP POLICY IF EXISTS "Public read subscription documents" ON storage.objects;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Users read own subscription documents'
  ) THEN
    CREATE POLICY "Users read own subscription documents"
      ON storage.objects
      FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'subscription-documents'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Staff read subscription documents'
  ) THEN
    CREATE POLICY "Staff read subscription documents"
      ON storage.objects
      FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'subscription-documents'
        AND public.is_staff_or_admin()
      );
  END IF;
END $$;

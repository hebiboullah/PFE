-- 038 - Temps réel pour le backoffice
--
-- Le backoffice s'abonne aux changements de ces tables (Supabase Realtime)
-- pour mettre à jour les notifications et les listes sans recharger la page.
-- Les règles RLS s'appliquent aussi au temps réel : chaque utilisateur ne
-- reçoit que les lignes qu'il a le droit de lire.

DO $$
DECLARE
  t TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    RAISE NOTICE 'Publication supabase_realtime absente : rien à faire';
    RETURN;
  END IF;

  FOREACH t IN ARRAY ARRAY['subscriptions', 'payments', 'factures', 'incidents', 'service_requests', 'speed_change_requests']
  LOOP
    IF to_regclass('public.' || t) IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

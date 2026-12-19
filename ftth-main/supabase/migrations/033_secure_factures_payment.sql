-- 033 - Sécurisation du paiement des factures
--
-- Problèmes corrigés :
--  1) La policy "Users can update own factures" (008) permettait à un client
--     de modifier directement ses propres factures (statut 'payee', montant…).
--  2) La fonction mark_facture_paid (SECURITY DEFINER) faisait confiance au
--     paramètre p_user_id : un client pouvait marquer comme payée la facture
--     d'un autre client, sans aucun paiement réel.
--
-- Désormais : seul le personnel (staff/admin) peut modifier une facture ou la
-- marquer comme payée. Les clients passent par le circuit des paiements
-- (table payments + validation backoffice, migration 019).

-- 1) Supprimer la policy UPDATE trop permissive côté client
DROP POLICY IF EXISTS "Users can update own factures" ON public.factures;

-- 2) Le personnel peut consulter et mettre à jour toutes les factures
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'factures'
      AND policyname = 'Staff can view all factures'
  ) THEN
    CREATE POLICY "Staff can view all factures"
      ON public.factures FOR SELECT
      TO authenticated
      USING (public.is_staff_or_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'factures'
      AND policyname = 'Staff can update factures'
  ) THEN
    CREATE POLICY "Staff can update factures"
      ON public.factures FOR UPDATE
      TO authenticated
      USING (public.is_staff_or_admin())
      WITH CHECK (public.is_staff_or_admin());
  END IF;
END $$;

-- 3) mark_facture_paid : réservé au personnel, p_user_id n'est plus une
--    source de confiance (signature conservée pour compatibilité).
CREATE OR REPLACE FUNCTION public.mark_facture_paid(p_facture_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'forbidden: staff only' USING ERRCODE = '42501';
  END IF;

  UPDATE public.factures
  SET status = 'payee',
      date_paiement = NOW()
  WHERE id = p_facture_id
    AND (p_user_id IS NULL OR user_id = p_user_id)
    AND status = 'en_attente';

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_facture_paid(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.mark_facture_paid(UUID, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.mark_facture_paid(UUID, UUID) TO authenticated;

-- 037 - Paiement des factures par le client + lecture des factures sécurisée
--
-- 1) Le client peut envoyer un justificatif pour une facture en attente
--    (payments.reference_type = 'facture', reference_id = id de la facture).
-- 2) Quand le personnel valide ce paiement, la facture passe à « payée ».
-- 3) get_user_factures_v2 faisait confiance au paramètre p_user_id : un
--    client connecté pouvait lire les factures d'un autre client. Elle lit
--    désormais les factures de l'utilisateur connecté (le personnel peut
--    toujours consulter celles d'un client). Elle renvoie aussi
--    subscription_id, nécessaire au paiement depuis l'application.
-- 4) Les anciennes fonctions get_user_factures, get_pending_factures et
--    get_current_monthly_factures (même défaut, plus utilisées) ne sont plus
--    appelables par les clients.

-- 1) Règle d'insertion des justificatifs : ajout du cas « facture »
DROP POLICY IF EXISTS "Client can create payment proof" ON public.payments;

CREATE POLICY "Client can create payment proof"
  ON public.payments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      (
        reference_type = 'subscription'
        AND reference_id = subscription_id
        AND EXISTS (
          SELECT 1 FROM public.subscriptions s
          WHERE s.id = payments.subscription_id
            AND s.user_id = auth.uid()
        )
      )
      OR
      (
        reference_type = 'service_request'
        AND EXISTS (
          SELECT 1 FROM public.service_requests sr
          WHERE sr.id = payments.reference_id
            AND sr.subscription_id = payments.subscription_id
            AND sr.user_id = auth.uid()
        )
      )
      OR
      (
        reference_type = 'speed_change'
        AND EXISTS (
          SELECT 1 FROM public.speed_change_requests scr
          WHERE scr.id = payments.reference_id
            AND scr.subscription_id = payments.subscription_id
            AND scr.user_id = auth.uid()
        )
      )
      OR
      (
        reference_type = 'facture'
        AND EXISTS (
          SELECT 1 FROM public.factures f
          WHERE f.id = payments.reference_id
            AND f.subscription_id = payments.subscription_id
            AND f.user_id = auth.uid()
            AND f.status = 'en_attente'
        )
      )
    )
  );

-- 2) Validation backoffice : la facture réglée passe à « payée »
CREATE OR REPLACE FUNCTION public.backoffice_validate_payment(
  p_payment_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  pay_rec RECORD;
  sr RECORD;
  v_sub_rows_updated INTEGER := 0;
  v_req_rows_updated INTEGER := 0;
  v_transfer_prepared BOOLEAN := FALSE;
  v_transfer_result JSON;
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  SELECT * INTO pay_rec
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF pay_rec.id IS NULL THEN
    RAISE EXCEPTION 'payment_not_found';
  END IF;

  UPDATE public.payments
  SET status = 'payee',
      rejection_reason = NULL,
      validated_at = NOW(),
      validated_by = auth.uid()
  WHERE id = p_payment_id;

  IF pay_rec.reference_type = 'subscription' THEN
    UPDATE public.subscriptions
    SET status = 'equipe_en_route'
    WHERE id = pay_rec.subscription_id
      AND status = 'en_cours_de_traitement';

    GET DIAGNOSTICS v_sub_rows_updated = ROW_COUNT;
  ELSIF pay_rec.reference_type = 'service_request' THEN
    UPDATE public.service_requests
    SET status = 'en_cours'
    WHERE id = pay_rec.reference_id
      AND status = 'en_attente';

    GET DIAGNOSTICS v_req_rows_updated = ROW_COUNT;

    SELECT * INTO sr
    FROM public.service_requests
    WHERE id = pay_rec.reference_id;

    IF sr.id IS NOT NULL AND sr.request_type = 'transfert_ligne' THEN
      v_transfer_result := public.backoffice_prepare_line_transfer(sr.id, 350);
      v_transfer_prepared := TRUE;
    END IF;
  ELSIF pay_rec.reference_type = 'facture' THEN
    -- Règlement d'une facture (mensuelle ou autre) : la facture passe à payée.
    UPDATE public.factures
    SET status = 'payee',
        date_paiement = NOW()
    WHERE id = pay_rec.reference_id
      AND status = 'en_attente';

    GET DIAGNOSTICS v_req_rows_updated = ROW_COUNT;
  ELSIF pay_rec.reference_type = 'speed_change' THEN
    UPDATE public.speed_change_requests
    SET status = 'en_cours'
    WHERE id = pay_rec.reference_id
      AND status = 'en_attente';

    GET DIAGNOSTICS v_req_rows_updated = ROW_COUNT;
  ELSE
    RAISE EXCEPTION 'invalid_reference_type';
  END IF;

  RETURN json_build_object(
    'payment_id', p_payment_id,
    'status', 'payee',
    'subscription_id', pay_rec.subscription_id,
    'reference_type', pay_rec.reference_type,
    'reference_id', pay_rec.reference_id,
    'subscription_status_updated', (v_sub_rows_updated > 0),
    'request_status_updated', (v_req_rows_updated > 0),
    'transfer_prepared', v_transfer_prepared,
    'transfer_result', v_transfer_result
  );
END;
$$;


-- 3) Factures de l'utilisateur connecté (ou d'un client, pour le personnel)
CREATE OR REPLACE FUNCTION public.get_user_factures_v2(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
  v_user UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  v_user := CASE
    WHEN p_user_id IS NOT NULL AND public.is_staff_or_admin() THEN p_user_id
    ELSE auth.uid()
  END;

  SELECT json_agg(facture_data ORDER BY created_at DESC)
  INTO result
  FROM (
    SELECT
      f.id,
      f.subscription_id,
      f.code_facture,
      f.facture_type,
      f.montant_base,
      f.montant_ip_publique,
      f.montant_voip,
      f.montant_autres,
      f.montant_total,
      f.status,
      f.date_emission,
      f.date_echeance,
      f.date_paiement,
      f.periode_debut,
      f.periode_fin,
      f.details,
      f.pdf_url,
      f.created_at,
      s.code_client,
      s.full_name,
      s.phone1,
      s.package,
      s.status AS subscription_status
    FROM public.factures f
    JOIN public.subscriptions s ON f.subscription_id = s.id
    WHERE f.user_id = v_user
  ) AS facture_data;

  RETURN COALESCE(result, '[]'::json);
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_factures_v2(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_user_factures_v2(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_user_factures_v2(UUID) TO authenticated;

-- 4) Anciennes fonctions : plus appelables par les clients
DO $$
BEGIN
  IF to_regprocedure('public.get_user_factures(uuid)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.get_user_factures(UUID) FROM PUBLIC, anon, authenticated;
  END IF;
  IF to_regprocedure('public.get_pending_factures(uuid)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.get_pending_factures(UUID) FROM PUBLIC, anon, authenticated;
  END IF;
  IF to_regprocedure('public.get_current_monthly_factures(uuid)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.get_current_monthly_factures(UUID) FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

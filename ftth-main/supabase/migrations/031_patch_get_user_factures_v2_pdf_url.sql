CREATE OR REPLACE FUNCTION public.get_user_factures_v2(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_agg(facture_data ORDER BY created_at DESC)
  INTO result
  FROM (
    SELECT
      f.id,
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
      s.status as subscription_status
    FROM public.factures f
    JOIN public.subscriptions s ON f.subscription_id = s.id
    WHERE f.user_id = p_user_id
  ) AS facture_data;

  RETURN COALESCE(result, '[]'::json);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_user_factures_v2(UUID) TO authenticated;

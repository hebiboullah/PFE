-- Client confirms team arrival -> auto activate (safe server-side checks)

CREATE OR REPLACE FUNCTION public.client_confirm_team_arrival(
  p_subscription_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sub_rec RECORD;
  has_paid BOOLEAN := FALSE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT *
  INTO sub_rec
  FROM public.subscriptions
  WHERE id = p_subscription_id
  FOR UPDATE;

  IF sub_rec.id IS NULL THEN
    RAISE EXCEPTION 'subscription_not_found';
  END IF;

  IF sub_rec.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF sub_rec.status <> 'equipe_en_route' THEN
    RAISE EXCEPTION 'invalid_status';
  END IF;

  SELECT EXISTS(
    SELECT 1
    FROM public.payments p
    WHERE p.subscription_id = p_subscription_id
      AND p.status = 'payee'
  ) INTO has_paid;

  IF NOT has_paid THEN
    RAISE EXCEPTION 'payment_not_validated';
  END IF;

  UPDATE public.subscriptions
  SET team_arrived_at = COALESCE(team_arrived_at, NOW()),
      installation_completed_at = COALESCE(installation_completed_at, NOW()),
      status = 'active'
  WHERE id = p_subscription_id;

  -- Optional audit/report (if table exists)
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'team_visit_reports'
  ) THEN
    INSERT INTO public.team_visit_reports(subscription_id, user_id, report_type, message)
    VALUES (p_subscription_id, auth.uid(), 'team_arrived', 'Client confirmed team arrival');
  END IF;

  RETURN json_build_object(
    'subscription_id', p_subscription_id,
    'status', 'active'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.client_confirm_team_arrival(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.client_confirm_team_arrival(UUID) TO authenticated;

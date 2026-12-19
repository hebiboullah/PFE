-- Service requests: client confirmation of team visit (same scenario as subscriptions)

ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS team_notified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS team_arrived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS team_not_arrived_reported_at TIMESTAMPTZ;

-- Audit table (optional) for service request visit reports
CREATE TABLE IF NOT EXISTS public.service_request_visit_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  report_type VARCHAR(50) NOT NULL, -- 'team_not_arrived', 'team_arrived'
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_srv_visit_reports_service_request_id ON public.service_request_visit_reports(service_request_id);
CREATE INDEX IF NOT EXISTS idx_srv_visit_reports_subscription_id ON public.service_request_visit_reports(subscription_id);

ALTER TABLE public.service_request_visit_reports ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='service_request_visit_reports' AND policyname='Users can view own service request visit reports'
  ) THEN
    CREATE POLICY "Users can view own service request visit reports"
      ON public.service_request_visit_reports
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='service_request_visit_reports' AND policyname='Users can insert own service request visit reports'
  ) THEN
    CREATE POLICY "Users can insert own service request visit reports"
      ON public.service_request_visit_reports
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- Client confirms team arrived for a paid service request.
-- For transfert_ligne, also activates the reserved port.
CREATE OR REPLACE FUNCTION public.client_confirm_service_request_team_arrival(
  p_service_request_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sr RECORD;
  has_paid BOOLEAN := FALSE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT * INTO sr
  FROM public.service_requests
  WHERE id = p_service_request_id
  FOR UPDATE;

  IF sr.id IS NULL THEN
    RAISE EXCEPTION 'service_request_not_found';
  END IF;

  IF sr.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF sr.status <> 'en_cours' THEN
    RAISE EXCEPTION 'invalid_status';
  END IF;

  SELECT EXISTS(
    SELECT 1
    FROM public.payments p
    WHERE p.subscription_id = sr.subscription_id
      AND p.reference_type = 'service_request'
      AND p.reference_id = sr.id
      AND p.status = 'payee'
  ) INTO has_paid;

  IF NOT has_paid THEN
    RAISE EXCEPTION 'payment_not_validated';
  END IF;

  -- For transfert_ligne: activate reserved port
  IF sr.request_type = 'transfert_ligne' THEN
    UPDATE public.box_ports
    SET status = 'active',
        activated_at = COALESCE(activated_at, NOW())
    WHERE subscription_id = sr.subscription_id
      AND status = 'reserved';
  END IF;

  UPDATE public.service_requests
  SET team_arrived_at = COALESCE(team_arrived_at, NOW()),
      completed_at = COALESCE(completed_at, NOW()),
      status = 'termine'
  WHERE id = p_service_request_id;

  INSERT INTO public.service_request_visit_reports(service_request_id, subscription_id, user_id, report_type, message)
  VALUES (sr.id, sr.subscription_id, auth.uid(), 'team_arrived', 'Client confirmed team arrival');

  RETURN json_build_object(
    'service_request_id', sr.id,
    'status', 'termine'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.client_confirm_service_request_team_arrival(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.client_confirm_service_request_team_arrival(UUID) TO authenticated;

-- Client reports team not arrived for a service request (en_cours)
CREATE OR REPLACE FUNCTION public.client_report_service_request_team_not_arrived(
  p_service_request_id UUID,
  p_message TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sr RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT * INTO sr
  FROM public.service_requests
  WHERE id = p_service_request_id
  FOR UPDATE;

  IF sr.id IS NULL THEN
    RAISE EXCEPTION 'service_request_not_found';
  END IF;

  IF sr.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF sr.status <> 'en_cours' THEN
    RAISE EXCEPTION 'invalid_status';
  END IF;

  UPDATE public.service_requests
  SET team_not_arrived_reported_at = COALESCE(team_not_arrived_reported_at, NOW())
  WHERE id = p_service_request_id;

  INSERT INTO public.service_request_visit_reports(service_request_id, subscription_id, user_id, report_type, message)
  VALUES (sr.id, sr.subscription_id, auth.uid(), 'team_not_arrived', NULLIF(TRIM(p_message), ''));

  RETURN json_build_object(
    'service_request_id', sr.id,
    'reported', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.client_report_service_request_team_not_arrived(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.client_report_service_request_team_not_arrived(UUID, TEXT) TO authenticated;

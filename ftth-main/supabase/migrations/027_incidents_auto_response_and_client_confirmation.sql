-- Incidents: auto-response on creation + client confirmation team visit

ALTER TABLE public.incidents
  ADD COLUMN IF NOT EXISTS team_visit_status TEXT,
  ADD COLUMN IF NOT EXISTS client_confirmed_team_visit BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS client_team_arrived BOOLEAN,
  ADD COLUMN IF NOT EXISTS client_team_confirmed_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_incidents_team_visit_status ON public.incidents(team_visit_status);

-- Auto set status/en_cours + response message on insert
CREATE OR REPLACE FUNCTION public.incidents_auto_response_on_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status IS NULL OR NEW.status = 'ouvert' THEN
    NEW.status := 'en_cours';
  END IF;

  IF NEW.response_message IS NULL OR TRIM(NEW.response_message) = '' THEN
    NEW.response_message := 'Votre dérangement est pris en considération et l''équipe va vous visiter dans 24H.';
  END IF;

  IF NEW.team_visit_status IS NULL OR TRIM(NEW.team_visit_status) = '' THEN
    NEW.team_visit_status := 'planifie_24h';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_incidents_auto_response ON public.incidents;
CREATE TRIGGER trigger_incidents_auto_response
  BEFORE INSERT ON public.incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.incidents_auto_response_on_insert();

-- RPC for client to confirm whether team arrived
CREATE OR REPLACE FUNCTION public.client_confirm_incident_team_visit(
  p_incident_id UUID,
  p_team_arrived BOOLEAN
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inc_rec RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT * INTO inc_rec
  FROM public.incidents
  WHERE id = p_incident_id
  FOR UPDATE;

  IF inc_rec.id IS NULL THEN
    RAISE EXCEPTION 'incident_not_found';
  END IF;

  IF inc_rec.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF inc_rec.client_confirmed_team_visit = TRUE THEN
    RETURN json_build_object(
      'incident_id', p_incident_id,
      'already_confirmed', TRUE
    );
  END IF;

  UPDATE public.incidents
  SET client_confirmed_team_visit = TRUE,
      client_team_arrived = p_team_arrived,
      client_team_confirmed_at = NOW(),
      team_visit_status = CASE WHEN p_team_arrived THEN 'confirme_arrivee' ELSE 'confirme_non_arrivee' END,
      status = CASE WHEN p_team_arrived THEN 'resolu' ELSE status END,
      resolved_at = CASE WHEN p_team_arrived THEN COALESCE(resolved_at, NOW()) ELSE resolved_at END
  WHERE id = p_incident_id;

  RETURN json_build_object(
    'incident_id', p_incident_id,
    'client_team_arrived', p_team_arrived
  );
END;
$$;

REVOKE ALL ON FUNCTION public.client_confirm_incident_team_visit(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.client_confirm_incident_team_visit(UUID, BOOLEAN) TO authenticated;

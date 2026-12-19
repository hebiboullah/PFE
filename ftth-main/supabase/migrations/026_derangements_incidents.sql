-- Service dérangement (incidents): schema + RLS + RPC

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'incident_category') THEN
    CREATE TYPE incident_category AS ENUM (
      'coupure',
      'debit_faible',
      'latence',
      'panne_modem',
      'facturation',
      'autre'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'incident_priority') THEN
    CREATE TYPE incident_priority AS ENUM ('basse', 'moyenne', 'haute');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'incident_status') THEN
    CREATE TYPE incident_status AS ENUM ('ouvert', 'en_cours', 'resolu', 'ferme');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,

  code_incident VARCHAR(30) UNIQUE,

  category incident_category NOT NULL DEFAULT 'autre',
  priority incident_priority NOT NULL DEFAULT 'moyenne',
  status incident_status NOT NULL DEFAULT 'ouvert',

  title TEXT,
  description TEXT NOT NULL,
  attachment_url TEXT,

  response_message TEXT,
  handled_by UUID REFERENCES auth.users(id),
  resolved_at TIMESTAMP WITH TIME ZONE,

  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Auto-generate code_incident (INC + YYMM + 6 digits)
CREATE OR REPLACE FUNCTION public.generate_incident_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  year_month VARCHAR(4);
  sequence_num INTEGER;
BEGIN
  IF NEW.code_incident IS NOT NULL AND NEW.code_incident <> '' THEN
    RETURN NEW;
  END IF;

  year_month := TO_CHAR(NOW(), 'YYMM');

  SELECT COALESCE(MAX(
    CAST(SUBSTRING(code_incident FROM 8 FOR 6) AS INTEGER)
  ), 0) + 1
  INTO sequence_num
  FROM public.incidents
  WHERE code_incident LIKE 'INC' || year_month || '%';

  NEW.code_incident := 'INC' || year_month || LPAD(sequence_num::TEXT, 6, '0');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_set_incident_code ON public.incidents;
CREATE TRIGGER trigger_set_incident_code
  BEFORE INSERT ON public.incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_incident_code();

-- updated_at trigger (uses existing update_updated_at_column() from previous migrations)
DROP TRIGGER IF EXISTS update_incidents_updated_at ON public.incidents;
CREATE TRIGGER update_incidents_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_incidents_user_id ON public.incidents(user_id);
CREATE INDEX IF NOT EXISTS idx_incidents_subscription_id ON public.incidents(subscription_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON public.incidents(created_at);

ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;

-- Client policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='incidents' AND policyname='Clients can view own incidents'
  ) THEN
    CREATE POLICY "Clients can view own incidents"
      ON public.incidents
      FOR SELECT
      TO authenticated
      USING (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='incidents' AND policyname='Clients can create incidents'
  ) THEN
    CREATE POLICY "Clients can create incidents"
      ON public.incidents
      FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
          SELECT 1 FROM public.subscriptions s
          WHERE s.id = incidents.subscription_id
            AND s.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Backoffice policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='incidents' AND policyname='Backoffice can view incidents'
  ) THEN
    CREATE POLICY "Backoffice can view incidents"
      ON public.incidents
      FOR SELECT
      TO authenticated
      USING (public.is_staff_or_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='incidents' AND policyname='Backoffice can update incidents'
  ) THEN
    CREATE POLICY "Backoffice can update incidents"
      ON public.incidents
      FOR UPDATE
      TO authenticated
      USING (public.is_staff_or_admin())
      WITH CHECK (public.is_staff_or_admin());
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE ON TABLE public.incidents TO authenticated;

-- RPC for backoffice to update status atomically
CREATE OR REPLACE FUNCTION public.backoffice_update_incident(
  p_incident_id UUID,
  p_status incident_status,
  p_response_message TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inc_rec RECORD;
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  SELECT * INTO inc_rec
  FROM public.incidents
  WHERE id = p_incident_id
  FOR UPDATE;

  IF inc_rec.id IS NULL THEN
    RAISE EXCEPTION 'incident_not_found';
  END IF;

  UPDATE public.incidents
  SET status = p_status,
      response_message = NULLIF(TRIM(p_response_message), ''),
      handled_by = auth.uid(),
      resolved_at = CASE WHEN p_status IN ('resolu', 'ferme') THEN COALESCE(resolved_at, NOW()) ELSE NULL END
  WHERE id = p_incident_id;

  RETURN json_build_object(
    'incident_id', p_incident_id,
    'status', p_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.backoffice_update_incident(UUID, incident_status, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.backoffice_update_incident(UUID, incident_status, TEXT) TO authenticated;

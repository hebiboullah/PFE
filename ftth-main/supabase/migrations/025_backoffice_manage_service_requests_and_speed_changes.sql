-- Backoffice (staff/admin) can view and update service requests and speed changes

ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speed_change_requests ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='service_requests' AND policyname='Backoffice can view service requests'
  ) THEN
    CREATE POLICY "Backoffice can view service requests"
      ON public.service_requests
      FOR SELECT
      TO authenticated
      USING (public.is_staff_or_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='service_requests' AND policyname='Backoffice can update service requests'
  ) THEN
    CREATE POLICY "Backoffice can update service requests"
      ON public.service_requests
      FOR UPDATE
      TO authenticated
      USING (public.is_staff_or_admin())
      WITH CHECK (public.is_staff_or_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='speed_change_requests' AND policyname='Backoffice can view speed change requests'
  ) THEN
    CREATE POLICY "Backoffice can view speed change requests"
      ON public.speed_change_requests
      FOR SELECT
      TO authenticated
      USING (public.is_staff_or_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='speed_change_requests' AND policyname='Backoffice can update speed change requests'
  ) THEN
    CREATE POLICY "Backoffice can update speed change requests"
      ON public.speed_change_requests
      FOR UPDATE
      TO authenticated
      USING (public.is_staff_or_admin())
      WITH CHECK (public.is_staff_or_admin());
  END IF;
END $$;

GRANT SELECT, UPDATE ON TABLE public.service_requests TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.speed_change_requests TO authenticated;

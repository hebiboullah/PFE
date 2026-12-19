-- Add constitution fields + ONT inventory/assignment

-- ============================================
-- SUBSCRIPTIONS: constitution + ont device
-- ============================================
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS constitution_zone TEXT;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS constitution_sub TEXT;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS constitution_port INTEGER;

-- ============================================
-- TABLE: ont_devices
-- ============================================
CREATE TABLE IF NOT EXISTS public.ont_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  serial TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'available',
  assigned_subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'update_ont_devices_updated_at'
  ) THEN
    CREATE TRIGGER update_ont_devices_updated_at
      BEFORE UPDATE ON public.ont_devices
      FOR EACH ROW
      EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS ont_device_id UUID REFERENCES public.ont_devices(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_subscriptions_ont_device_id ON public.subscriptions(ont_device_id);
CREATE INDEX IF NOT EXISTS idx_ont_devices_status ON public.ont_devices(status);
CREATE INDEX IF NOT EXISTS idx_ont_devices_assigned_subscription_id ON public.ont_devices(assigned_subscription_id);

-- ============================================
-- RLS
-- ============================================
ALTER TABLE public.ont_devices ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ont_devices' AND policyname = 'Staff can view ont devices'
  ) THEN
    CREATE POLICY "Staff can view ont devices"
      ON public.ont_devices
      FOR SELECT
      USING (public.is_staff_or_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ont_devices' AND policyname = 'Staff can manage ont devices'
  ) THEN
    CREATE POLICY "Staff can manage ont devices"
      ON public.ont_devices
      FOR ALL
      USING (public.is_staff_or_admin())
      WITH CHECK (public.is_staff_or_admin());
  END IF;
END $$;

-- ============================================
-- RPC: mark_subscription_equipe_en_route
-- Sets constitution fields, assigns ONT, and moves status to equipe_en_route.
-- ============================================
CREATE OR REPLACE FUNCTION public.mark_subscription_equipe_en_route(
  p_subscription_id UUID,
  p_constitution_zone TEXT,
  p_constitution_sub TEXT,
  p_constitution_port INTEGER,
  p_ont_device_id UUID
)
RETURNS JSON AS $$
DECLARE
  sub_rec RECORD;
  ont_rec RECORD;
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  SELECT *
  INTO sub_rec
  FROM public.subscriptions
  WHERE id = p_subscription_id;

  IF sub_rec.id IS NULL THEN
    RAISE EXCEPTION 'subscription_not_found';
  END IF;

  SELECT *
  INTO ont_rec
  FROM public.ont_devices
  WHERE id = p_ont_device_id
  FOR UPDATE;

  IF ont_rec.id IS NULL THEN
    RAISE EXCEPTION 'ont_not_found';
  END IF;

  IF ont_rec.status <> 'available' THEN
    RAISE EXCEPTION 'ont_not_available';
  END IF;

  UPDATE public.subscriptions
  SET constitution_zone = p_constitution_zone,
      constitution_sub = p_constitution_sub,
      constitution_port = p_constitution_port,
      ont_device_id = p_ont_device_id,
      status = 'equipe_en_route'
  WHERE id = p_subscription_id;

  UPDATE public.ont_devices
  SET status = 'assigned',
      assigned_subscription_id = p_subscription_id,
      assigned_at = NOW()
  WHERE id = p_ont_device_id;

  RETURN json_build_object(
    'subscription_id', p_subscription_id,
    'ont_device_id', p_ont_device_id,
    'status', 'equipe_en_route'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.mark_subscription_equipe_en_route(UUID, TEXT, TEXT, INTEGER, UUID) TO authenticated;

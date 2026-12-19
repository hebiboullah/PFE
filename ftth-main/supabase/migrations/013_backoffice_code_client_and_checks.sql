-- Backoffice: generate code_client only after verifying available port + available ONT

-- ============================================
-- Disable auto generation on insert (was too early)
-- ============================================
DROP TRIGGER IF EXISTS generate_code_client_trigger ON public.subscriptions;
DROP FUNCTION IF EXISTS public.generate_code_client();

-- ============================================
-- Helper: generate unique code_client value
-- ============================================
CREATE OR REPLACE FUNCTION public.generate_code_client_value()
RETURNS VARCHAR(20)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_code VARCHAR(20);
  code_exists BOOLEAN;
BEGIN
  LOOP
    new_code := 'FTTH' || TO_CHAR(NOW(), 'YY') || LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
    SELECT EXISTS(SELECT 1 FROM public.subscriptions WHERE code_client = new_code) INTO code_exists;
    EXIT WHEN NOT code_exists;
  END LOOP;

  RETURN new_code;
END;
$$;

-- ============================================
-- RPC: backoffice_prepare_subscription
-- - Verifies/reserves nearest available port (staff/admin)
-- - Verifies at least one ONT is available
-- - Generates and stores code_client (if missing)
-- ============================================
CREATE OR REPLACE FUNCTION public.backoffice_prepare_subscription(
  p_subscription_id UUID,
  p_radius_m INTEGER DEFAULT 350
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sub_rec RECORD;
  candidate RECORD;
  locked_port RECORD;
  attempts INTEGER := 0;
  ont_available_count INTEGER := 0;
  new_code VARCHAR(20);
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  SELECT
    s.id,
    s.gps_latitude,
    s.gps_longitude,
    s.assigned_box_id,
    s.assigned_port_id,
    s.assigned_port_number,
    s.assigned_distance_m,
    s.code_client
  INTO sub_rec
  FROM public.subscriptions s
  WHERE s.id = p_subscription_id
  FOR UPDATE;

  IF sub_rec.id IS NULL THEN
    RAISE EXCEPTION 'subscription_not_found';
  END IF;

  IF sub_rec.gps_latitude IS NULL OR sub_rec.gps_longitude IS NULL THEN
    RAISE EXCEPTION 'subscription_missing_gps';
  END IF;

  -- Verify there is at least one available ONT
  SELECT COUNT(*)
  INTO ont_available_count
  FROM public.ont_devices
  WHERE status = 'available';

  IF ont_available_count <= 0 THEN
    RAISE EXCEPTION 'no_available_ont';
  END IF;

  -- Idempotency: if already assigned, keep current assignment
  IF sub_rec.assigned_port_id IS NULL THEN
    LOOP
      attempts := attempts + 1;
      IF attempts > 10 THEN
        RAISE EXCEPTION 'no_available_port_locked';
      END IF;

      SELECT
        p.id AS port_id,
        p.box_id,
        p.port_number,
        ST_Distance(
          b.geom,
          ST_SetSRID(ST_MakePoint(sub_rec.gps_longitude::double precision, sub_rec.gps_latitude::double precision), 4326)::geography
        ) AS distance_m
      INTO candidate
      FROM public.boxes b
      JOIN public.box_ports p ON p.box_id = b.id
      WHERE b.box_type = 'subbox'
        AND b.status = 'active'
        AND p.status = 'free'
        AND ST_DWithin(
          b.geom,
          ST_SetSRID(ST_MakePoint(sub_rec.gps_longitude::double precision, sub_rec.gps_latitude::double precision), 4326)::geography,
          p_radius_m
        )
      ORDER BY distance_m ASC
      LIMIT 1;

      IF candidate.port_id IS NULL THEN
        RAISE EXCEPTION 'no_available_port_in_radius';
      END IF;

      SELECT id, box_id, port_number
      INTO locked_port
      FROM public.box_ports
      WHERE id = candidate.port_id
        AND status = 'free'
      FOR UPDATE SKIP LOCKED;

      IF locked_port.id IS NULL THEN
        CONTINUE;
      END IF;

      UPDATE public.box_ports
      SET status = 'reserved',
          subscription_id = p_subscription_id,
          reserved_at = NOW()
      WHERE id = locked_port.id;

      UPDATE public.subscriptions
      SET assigned_box_id = locked_port.box_id,
          assigned_port_id = locked_port.id,
          assigned_port_number = locked_port.port_number,
          assigned_distance_m = candidate.distance_m,
          assigned_at = NOW()
      WHERE id = p_subscription_id;

      sub_rec.assigned_box_id := locked_port.box_id;
      sub_rec.assigned_port_id := locked_port.id;
      sub_rec.assigned_port_number := locked_port.port_number;
      sub_rec.assigned_distance_m := candidate.distance_m;

      EXIT;
    END LOOP;
  END IF;

  -- Generate code_client only after checks pass
  IF sub_rec.code_client IS NULL OR LENGTH(TRIM(sub_rec.code_client)) = 0 THEN
    new_code := public.generate_code_client_value();
    UPDATE public.subscriptions
    SET code_client = new_code
    WHERE id = p_subscription_id;
    sub_rec.code_client := new_code;
  END IF;

  RETURN json_build_object(
    'subscription_id', p_subscription_id,
    'code_client', sub_rec.code_client,
    'box_id', sub_rec.assigned_box_id,
    'port_id', sub_rec.assigned_port_id,
    'port_number', sub_rec.assigned_port_number,
    'distance_m', sub_rec.assigned_distance_m,
    'radius_m', p_radius_m,
    'ont_available_count', ont_available_count
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.backoffice_prepare_subscription(UUID, INTEGER) TO authenticated;

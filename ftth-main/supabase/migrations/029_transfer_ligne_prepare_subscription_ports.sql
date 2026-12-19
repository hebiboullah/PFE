-- Transfert de ligne: appliquer la nouvelle localisation sur la subscription et ré-assigner un nouveau port/subbox

CREATE OR REPLACE FUNCTION public.backoffice_prepare_line_transfer(
  p_service_request_id UUID,
  p_radius_m INTEGER DEFAULT 350
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sr RECORD;
  sub_rec RECORD;
  candidate RECORD;
  locked_port RECORD;
  box_rec RECORD;
  coverage JSON;
  covered BOOLEAN := FALSE;
  attempts INTEGER := 0;
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  SELECT * INTO sr
  FROM public.service_requests
  WHERE id = p_service_request_id
  FOR UPDATE;

  IF sr.id IS NULL THEN
    RAISE EXCEPTION 'service_request_not_found';
  END IF;

  IF sr.request_type <> 'transfert_ligne' THEN
    RAISE EXCEPTION 'invalid_request_type';
  END IF;

  IF sr.new_gps_latitude IS NULL OR sr.new_gps_longitude IS NULL THEN
    RAISE EXCEPTION 'transfer_missing_gps';
  END IF;

  -- Coverage pre-check (same as abonnement): if not covered, stop immediately
  coverage := public.check_coverage(
    sr.new_gps_latitude::double precision,
    sr.new_gps_longitude::double precision,
    p_radius_m
  );
  covered := (coverage->>'covered')::boolean;
  IF NOT covered THEN
    RAISE EXCEPTION 'not_covered';
  END IF;

  SELECT * INTO sub_rec
  FROM public.subscriptions
  WHERE id = sr.subscription_id
  FOR UPDATE;

  IF sub_rec.id IS NULL THEN
    RAISE EXCEPTION 'subscription_not_found';
  END IF;

  -- Réserver un nouveau port basé sur la nouvelle position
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
        ST_SetSRID(ST_MakePoint(sr.new_gps_longitude::double precision, sr.new_gps_latitude::double precision), 4326)::geography
      ) AS distance_m
    INTO candidate
    FROM public.boxes b
    JOIN public.box_ports p ON p.box_id = b.id
    WHERE b.box_type = 'subbox'
      AND b.status = 'active'
      AND p.status = 'free'
      AND ST_DWithin(
        b.geom,
        ST_SetSRID(ST_MakePoint(sr.new_gps_longitude::double precision, sr.new_gps_latitude::double precision), 4326)::geography,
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

    -- Libérer l'ancien port seulement après avoir verrouillé un nouveau port
    IF sub_rec.assigned_port_id IS NOT NULL THEN
      UPDATE public.box_ports
      SET status = 'free',
          subscription_id = NULL,
          reserved_at = NULL,
          activated_at = NULL
      WHERE id = sub_rec.assigned_port_id;
    END IF;

    UPDATE public.box_ports
    SET status = 'reserved',
        subscription_id = sr.subscription_id,
        reserved_at = NOW()
    WHERE id = locked_port.id;

    SELECT b.zone, b.code
    INTO box_rec
    FROM public.boxes b
    WHERE b.id = locked_port.box_id;

    UPDATE public.subscriptions
    SET address = COALESCE(sr.new_address, address),
        gps_latitude = sr.new_gps_latitude,
        gps_longitude = sr.new_gps_longitude,
        assigned_box_id = locked_port.box_id,
        assigned_port_id = locked_port.id,
        assigned_port_number = locked_port.port_number,
        assigned_distance_m = candidate.distance_m,
        assigned_at = NOW(),
        constitution_zone = COALESCE(constitution_zone, box_rec.zone),
        constitution_sub = COALESCE(constitution_sub, box_rec.code),
        constitution_port = COALESCE(constitution_port, locked_port.port_number)
    WHERE id = sr.subscription_id;

    EXIT;
  END LOOP;

  RETURN json_build_object(
    'service_request_id', sr.id,
    'subscription_id', sr.subscription_id,
    'new_address', sr.new_address,
    'new_gps_latitude', sr.new_gps_latitude,
    'new_gps_longitude', sr.new_gps_longitude,
    'box_id', locked_port.box_id,
    'port_id', locked_port.id,
    'port_number', locked_port.port_number,
    'distance_m', candidate.distance_m,
    'radius_m', p_radius_m
  );
END;
$$;

REVOKE ALL ON FUNCTION public.backoffice_prepare_line_transfer(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.backoffice_prepare_line_transfer(UUID, INTEGER) TO authenticated;

-- Override: validate payment -> if transfert_ligne then assign port/update subscription immediately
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

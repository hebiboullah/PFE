-- Enable PostGIS for geospatial queries
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================
-- TABLE: boxes
-- Stores network boxes (imported from Excel). Default type: subbox
-- Unique key is (zone, code)
-- ============================================
CREATE TABLE IF NOT EXISTS boxes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  box_type TEXT NOT NULL DEFAULT 'subbox',

  zone TEXT NOT NULL,
  code TEXT NOT NULL,

  city TEXT,
  area TEXT,
  msan_olt TEXT,
  property TEXT,
  property_name TEXT,

  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,

  geom GEOGRAPHY(POINT, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  ) STORED,

  total_ports INTEGER NOT NULL DEFAULT 8,

  status TEXT NOT NULL DEFAULT 'active',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT boxes_zone_code_unique UNIQUE (zone, code)
);

CREATE INDEX IF NOT EXISTS idx_boxes_geom ON boxes USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_boxes_zone ON boxes(zone);
CREATE INDEX IF NOT EXISTS idx_boxes_type ON boxes(box_type);

CREATE TRIGGER update_boxes_updated_at
  BEFORE UPDATE ON boxes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TABLE: box_ports
-- Each box has ports (1..8). A port can be reserved/active.
-- ============================================
CREATE TABLE IF NOT EXISTS box_ports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  box_id UUID NOT NULL REFERENCES boxes(id) ON DELETE CASCADE,
  port_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'free',
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  reserved_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT box_ports_box_port_unique UNIQUE (box_id, port_number)
);

CREATE INDEX IF NOT EXISTS idx_box_ports_box_id ON box_ports(box_id);
CREATE INDEX IF NOT EXISTS idx_box_ports_status ON box_ports(status);
CREATE INDEX IF NOT EXISTS idx_box_ports_subscription_id ON box_ports(subscription_id);

CREATE TRIGGER update_box_ports_updated_at
  BEFORE UPDATE ON box_ports
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- SUBSCRIPTIONS: assignment fields
-- ============================================
ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS assigned_box_id UUID REFERENCES boxes(id) ON DELETE SET NULL;

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS assigned_port_id UUID REFERENCES box_ports(id) ON DELETE SET NULL;

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS assigned_port_number INTEGER;

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS assigned_distance_m DOUBLE PRECISION;

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_subscriptions_assigned_box_id ON subscriptions(assigned_box_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_assigned_port_id ON subscriptions(assigned_port_id);

-- ============================================
-- RLS
-- NOTE: For production you may want stricter policies.
-- ============================================
ALTER TABLE boxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE box_ports ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read boxes (for mapping/backoffice display)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'boxes' AND policyname = 'Authenticated can view boxes'
  ) THEN
    CREATE POLICY "Authenticated can view boxes"
      ON boxes FOR SELECT
      USING (true);
  END IF;
END $$;

-- Allow authenticated users to read ports (optional)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'box_ports' AND policyname = 'Authenticated can view box ports'
  ) THEN
    CREATE POLICY "Authenticated can view box ports"
      ON box_ports FOR SELECT
      USING (true);
  END IF;
END $$;

-- ============================================
-- RPC: assign_nearest_subbox_port
-- Finds nearest available subbox port within radius (meters), reserves it,
-- and stores assignment on the subscription.
-- Concurrency is handled by locking the chosen port row.
-- ============================================
CREATE OR REPLACE FUNCTION assign_nearest_subbox_port(
  p_subscription_id UUID,
  p_radius_m INTEGER DEFAULT 350
)
RETURNS JSON AS $$
DECLARE
  sub_rec RECORD;
  candidate RECORD;
  locked_port RECORD;
  attempts INTEGER := 0;
BEGIN
  SELECT
    s.id,
    s.user_id,
    s.gps_latitude,
    s.gps_longitude,
    s.assigned_box_id,
    s.assigned_port_id,
    s.assigned_port_number,
    s.assigned_distance_m
  INTO sub_rec
  FROM subscriptions s
  WHERE s.id = p_subscription_id;

  IF sub_rec.id IS NULL THEN
    RAISE EXCEPTION 'subscription_not_found';
  END IF;

  -- Security: only subscription owner can assign
  IF auth.uid() IS NULL OR auth.uid() <> sub_rec.user_id THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  -- Idempotency: if already assigned, return current assignment
  IF sub_rec.assigned_port_id IS NOT NULL THEN
    RETURN json_build_object(
      'subscription_id', p_subscription_id,
      'box_id', sub_rec.assigned_box_id,
      'port_id', sub_rec.assigned_port_id,
      'port_number', sub_rec.assigned_port_number,
      'distance_m', sub_rec.assigned_distance_m,
      'radius_m', p_radius_m,
      'already_assigned', true
    );
  END IF;

  IF sub_rec.gps_latitude IS NULL OR sub_rec.gps_longitude IS NULL THEN
    RAISE EXCEPTION 'subscription_missing_gps';
  END IF;

  -- Try a few times in case of concurrent locks on ports
  LOOP
    attempts := attempts + 1;
    IF attempts > 10 THEN
      RAISE EXCEPTION 'no_available_port_locked';
    END IF;

    -- Find nearest port candidate (free) within radius
    SELECT
      p.id AS port_id,
      p.box_id,
      p.port_number,
      ST_Distance(
        b.geom,
        ST_SetSRID(ST_MakePoint(sub_rec.gps_longitude::double precision, sub_rec.gps_latitude::double precision), 4326)::geography
      ) AS distance_m
    INTO candidate
    FROM boxes b
    JOIN box_ports p ON p.box_id = b.id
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

    -- Lock chosen port row; if locked by another transaction, SKIP LOCKED returns nothing and we retry
    SELECT id, box_id, port_number
    INTO locked_port
    FROM box_ports
    WHERE id = candidate.port_id
      AND status = 'free'
    FOR UPDATE SKIP LOCKED;

    IF locked_port.id IS NULL THEN
      CONTINUE;
    END IF;

    -- Reserve the port
    UPDATE box_ports
    SET status = 'reserved',
        subscription_id = p_subscription_id,
        reserved_at = NOW()
    WHERE id = locked_port.id;

    -- Store assignment on subscription
    UPDATE subscriptions
    SET assigned_box_id = locked_port.box_id,
        assigned_port_id = locked_port.id,
        assigned_port_number = locked_port.port_number,
        assigned_distance_m = candidate.distance_m,
        assigned_at = NOW()
    WHERE id = p_subscription_id;

    RETURN json_build_object(
      'subscription_id', p_subscription_id,
      'box_id', locked_port.box_id,
      'port_id', locked_port.id,
      'port_number', locked_port.port_number,
      'distance_m', candidate.distance_m,
      'radius_m', p_radius_m
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION assign_nearest_subbox_port(UUID, INTEGER) TO authenticated;

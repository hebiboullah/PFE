-- Public coverage pre-check for client subscription submit (no reservation, no assignments)

CREATE OR REPLACE FUNCTION public.check_coverage(
  p_lat DOUBLE PRECISION,
  p_lon DOUBLE PRECISION,
  p_radius_m INTEGER DEFAULT 350
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  covered BOOLEAN := FALSE;
  has_available_port BOOLEAN := FALSE;
BEGIN
  IF p_lat IS NULL OR p_lon IS NULL THEN
    RAISE EXCEPTION 'missing_gps';
  END IF;

  -- Coverage for client UX: based on configured zone extents (same as rectangles on map)
  SELECT EXISTS (
    SELECT 1
    FROM public.coverage_zones cz
    WHERE cz.min_lon IS NOT NULL
      AND cz.min_lat IS NOT NULL
      AND cz.max_lon IS NOT NULL
      AND cz.max_lat IS NOT NULL
      AND p_lon BETWEEN LEAST(cz.min_lon, cz.max_lon) AND GREATEST(cz.min_lon, cz.max_lon)
      AND p_lat BETWEEN LEAST(cz.min_lat, cz.max_lat) AND GREATEST(cz.min_lat, cz.max_lat)
  )
  INTO covered;

  -- Secondary diagnostic: do we also have a nearby free port? (used by backoffice later)
  SELECT EXISTS (
    SELECT 1
    FROM public.boxes b
    JOIN public.box_ports p ON p.box_id = b.id
    WHERE b.box_type = 'subbox'
      AND b.status = 'active'
      AND p.status = 'free'
      AND ST_DWithin(
        b.geom,
        ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography,
        p_radius_m
      )
  )
  INTO has_available_port;

  RETURN json_build_object(
    'covered', covered,
    'has_available_port', has_available_port,
    'radius_m', p_radius_m
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_coverage(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_coverage(DOUBLE PRECISION, DOUBLE PRECISION, INTEGER) TO authenticated;

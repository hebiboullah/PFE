-- Store per-zone extent (bounding box) to support map zooming/previewing coverage areas.
-- Extent can be provided during point import (Excel/GeoJSON) via feature.properties:
-- - min_lon, min_lat, max_lon, max_lat
-- Or computed from the set of imported points.

CREATE TABLE IF NOT EXISTS public.coverage_zones (
  zone TEXT PRIMARY KEY,
  min_lon DOUBLE PRECISION,
  min_lat DOUBLE PRECISION,
  max_lon DOUBLE PRECISION,
  max_lat DOUBLE PRECISION,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.coverage_zones ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'coverage_zones'
      AND policyname = 'coverage_zones_select_authenticated'
  ) THEN
    CREATE POLICY coverage_zones_select_authenticated
    ON public.coverage_zones
    FOR SELECT
    TO authenticated
    USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'coverage_zones'
      AND policyname = 'coverage_zones_write_staff_admin'
  ) THEN
    CREATE POLICY coverage_zones_write_staff_admin
    ON public.coverage_zones
    FOR ALL
    TO authenticated
    USING (public.is_staff_or_admin())
    WITH CHECK (public.is_staff_or_admin());
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.import_subboxes_geojson(
  p_geojson JSONB,
  p_default_city TEXT DEFAULT NULL,
  p_default_area TEXT DEFAULT NULL,
  p_default_box_type TEXT DEFAULT 'subbox',
  p_default_status TEXT DEFAULT 'active'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  features JSONB;
  f JSONB;
  imported_count INTEGER := 0;
  skipped_count INTEGER := 0;
  err_count INTEGER := 0;
  zone_value TEXT;
  code_value TEXT;
  city_value TEXT;
  area_value TEXT;
  pole_value TEXT;
  lon DOUBLE PRECISION;
  lat DOUBLE PRECISION;
  ext_min_lon DOUBLE PRECISION;
  ext_min_lat DOUBLE PRECISION;
  ext_max_lon DOUBLE PRECISION;
  ext_max_lat DOUBLE PRECISION;
BEGIN
  IF NOT public.is_staff_or_admin() THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  IF p_geojson IS NULL OR p_geojson->>'type' <> 'FeatureCollection' THEN
    RAISE EXCEPTION 'invalid_geojson';
  END IF;

  features := p_geojson->'features';
  IF features IS NULL OR jsonb_typeof(features) <> 'array' THEN
    RAISE EXCEPTION 'invalid_geojson_features';
  END IF;

  CREATE TEMP TABLE IF NOT EXISTS tmp_zone_extents (
    zone TEXT PRIMARY KEY,
    min_lon DOUBLE PRECISION,
    min_lat DOUBLE PRECISION,
    max_lon DOUBLE PRECISION,
    max_lat DOUBLE PRECISION
  ) ON COMMIT DROP;

  FOR f IN SELECT value FROM jsonb_array_elements(features) LOOP
    BEGIN
      IF (f->>'type') IS DISTINCT FROM 'Feature' THEN
        skipped_count := skipped_count + 1;
        CONTINUE;
      END IF;

      IF (f->'geometry'->>'type') IS DISTINCT FROM 'Point' THEN
        skipped_count := skipped_count + 1;
        CONTINUE;
      END IF;

      zone_value := NULLIF(TRIM(COALESCE(f->'properties'->>'Zone', f->'properties'->>'zone')), '');
      code_value := NULLIF(TRIM(COALESCE(f->'properties'->>'Name', f->'properties'->>'Text', f->'properties'->>'name')), '');

      IF zone_value IS NULL OR code_value IS NULL THEN
        skipped_count := skipped_count + 1;
        CONTINUE;
      END IF;

      city_value := NULLIF(TRIM(COALESCE(f->'properties'->>'City', f->'properties'->>'city', p_default_city)), '');
      area_value := NULLIF(TRIM(COALESCE(f->'properties'->>'Area', f->'properties'->>'area', p_default_area)), '');
      pole_value := NULLIF(TRIM(COALESCE(f->'properties'->>'Pole Code', f->'properties'->>'PoleCode', f->'properties'->>'pole_code', f->'properties'->>'MSAN/OLT', f->'properties'->>'msan_olt')), '');

      lon := NULL;
      lat := NULL;
      IF jsonb_typeof(f->'geometry'->'coordinates') = 'array' THEN
        lon := (f->'geometry'->'coordinates'->>0)::double precision;
        lat := (f->'geometry'->'coordinates'->>1)::double precision;
      END IF;

      IF lon IS NULL OR lat IS NULL THEN
        skipped_count := skipped_count + 1;
        CONTINUE;
      END IF;

      -- Optional extent provided by the import file (same zone on every row is ok)
      ext_min_lon := NULL;
      ext_min_lat := NULL;
      ext_max_lon := NULL;
      ext_max_lat := NULL;
      BEGIN
        ext_min_lon := NULLIF(TRIM(COALESCE(f->'properties'->>'min_lon', f->'properties'->>'minLon')), '')::double precision;
      EXCEPTION WHEN OTHERS THEN
        ext_min_lon := NULL;
      END;
      BEGIN
        ext_min_lat := NULLIF(TRIM(COALESCE(f->'properties'->>'min_lat', f->'properties'->>'minLat')), '')::double precision;
      EXCEPTION WHEN OTHERS THEN
        ext_min_lat := NULL;
      END;
      BEGIN
        ext_max_lon := NULLIF(TRIM(COALESCE(f->'properties'->>'max_lon', f->'properties'->>'maxLon')), '')::double precision;
      EXCEPTION WHEN OTHERS THEN
        ext_max_lon := NULL;
      END;
      BEGIN
        ext_max_lat := NULLIF(TRIM(COALESCE(f->'properties'->>'max_lat', f->'properties'->>'maxLat')), '')::double precision;
      EXCEPTION WHEN OTHERS THEN
        ext_max_lat := NULL;
      END;

      IF ext_min_lon IS NOT NULL AND ext_min_lat IS NOT NULL AND ext_max_lon IS NOT NULL AND ext_max_lat IS NOT NULL THEN
        INSERT INTO tmp_zone_extents(zone, min_lon, min_lat, max_lon, max_lat)
        VALUES (zone_value, ext_min_lon, ext_min_lat, ext_max_lon, ext_max_lat)
        ON CONFLICT (zone)
        DO UPDATE SET
          min_lon = LEAST(tmp_zone_extents.min_lon, EXCLUDED.min_lon),
          min_lat = LEAST(tmp_zone_extents.min_lat, EXCLUDED.min_lat),
          max_lon = GREATEST(tmp_zone_extents.max_lon, EXCLUDED.max_lon),
          max_lat = GREATEST(tmp_zone_extents.max_lat, EXCLUDED.max_lat);
      END IF;

      INSERT INTO public.boxes (
        box_type,
        zone,
        code,
        city,
        area,
        msan_olt,
        property,
        property_name,
        latitude,
        longitude,
        total_ports,
        status
      ) VALUES (
        COALESCE(NULLIF(TRIM(p_default_box_type), ''), 'subbox'),
        zone_value,
        code_value,
        city_value,
        area_value,
        pole_value,
        NULL,
        NULL,
        lat,
        lon,
        8,
        COALESCE(NULLIF(TRIM(p_default_status), ''), 'active')
      )
      ON CONFLICT (zone, code)
      DO UPDATE SET
        city = EXCLUDED.city,
        area = EXCLUDED.area,
        msan_olt = EXCLUDED.msan_olt,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        status = EXCLUDED.status,
        updated_at = NOW();

      imported_count := imported_count + 1;
    EXCEPTION
      WHEN OTHERS THEN
        err_count := err_count + 1;
    END;
  END LOOP;

  -- If extent columns were provided, use them.
  INSERT INTO public.coverage_zones(zone, min_lon, min_lat, max_lon, max_lat, updated_at)
  SELECT zone, min_lon, min_lat, max_lon, max_lat, NOW()
  FROM tmp_zone_extents
  ON CONFLICT (zone)
  DO UPDATE SET
    min_lon = EXCLUDED.min_lon,
    min_lat = EXCLUDED.min_lat,
    max_lon = EXCLUDED.max_lon,
    max_lat = EXCLUDED.max_lat,
    updated_at = NOW();

  -- Otherwise (or additionally), compute extents from points for any zone missing extents.
  INSERT INTO public.coverage_zones(zone, min_lon, min_lat, max_lon, max_lat, updated_at)
  SELECT
    b.zone,
    MIN(b.longitude) AS min_lon,
    MIN(b.latitude) AS min_lat,
    MAX(b.longitude) AS max_lon,
    MAX(b.latitude) AS max_lat,
    NOW() AS updated_at
  FROM public.boxes b
  WHERE b.box_type = 'subbox'
    AND b.zone IS NOT NULL
    AND LENGTH(TRIM(b.zone)) > 0
  GROUP BY b.zone
  ON CONFLICT (zone)
  DO UPDATE SET
    min_lon = COALESCE(public.coverage_zones.min_lon, EXCLUDED.min_lon),
    min_lat = COALESCE(public.coverage_zones.min_lat, EXCLUDED.min_lat),
    max_lon = COALESCE(public.coverage_zones.max_lon, EXCLUDED.max_lon),
    max_lat = COALESCE(public.coverage_zones.max_lat, EXCLUDED.max_lat),
    updated_at = NOW();

  RETURN json_build_object(
    'imported', imported_count,
    'skipped', skipped_count,
    'errors', err_count
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.import_subboxes_geojson(JSONB, TEXT, TEXT, TEXT, TEXT) TO authenticated;

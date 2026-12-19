-- Import subbox points (GeoJSON FeatureCollection of Points) into public.boxes
-- Expected feature.properties mapping:
-- - Zone (required) -> boxes.zone
-- - Name or Text (required) -> boxes.code
-- - City (optional) -> boxes.city
-- - Area (optional) -> boxes.area
-- - Pole Code (optional) -> boxes.msan_olt
-- Coordinates: geometry.coordinates[0]=lon, [1]=lat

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

  RETURN json_build_object(
    'imported', imported_count,
    'skipped', skipped_count,
    'errors', err_count
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.import_subboxes_geojson(JSONB, TEXT, TEXT, TEXT, TEXT) TO authenticated;

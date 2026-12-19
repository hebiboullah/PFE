-- Transfert de ligne: align new location fields with subscriptions (address + gps_latitude/longitude)

ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS new_gps_latitude DECIMAL(10, 8),
  ADD COLUMN IF NOT EXISTS new_gps_longitude DECIMAL(11, 8);

CREATE INDEX IF NOT EXISTS idx_service_requests_new_gps_latitude ON public.service_requests(new_gps_latitude);
CREATE INDEX IF NOT EXISTS idx_service_requests_new_gps_longitude ON public.service_requests(new_gps_longitude);

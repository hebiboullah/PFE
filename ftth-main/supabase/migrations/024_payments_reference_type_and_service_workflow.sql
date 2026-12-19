-- Extend manual payments to support paid service requests and speed change penalties

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_reference_type') THEN
    CREATE TYPE payment_reference_type AS ENUM ('subscription', 'service_request', 'speed_change');
  END IF;
END $$;

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS reference_type payment_reference_type NOT NULL DEFAULT 'subscription',
  ADD COLUMN IF NOT EXISTS reference_id UUID;

-- Auto-fill reference_id for subscription payments for backward compatibility (Flutter/old inserts)
CREATE OR REPLACE FUNCTION public.set_payment_reference_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.reference_type = 'subscription' AND NEW.reference_id IS NULL THEN
    NEW.reference_id := NEW.subscription_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_set_payment_reference_defaults ON public.payments;
CREATE TRIGGER trigger_set_payment_reference_defaults
  BEFORE INSERT ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_payment_reference_defaults();

-- Backfill reference_id for existing rows (subscription payments)
UPDATE public.payments
SET reference_id = subscription_id
WHERE reference_id IS NULL;

ALTER TABLE public.payments
  ALTER COLUMN reference_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payments_reference ON public.payments(reference_type, reference_id);

-- Avoid multiple pending payments for the same reference
CREATE UNIQUE INDEX IF NOT EXISTS ux_payments_pending_reference
ON public.payments(reference_type, reference_id)
WHERE status = 'en_attente_validation';

-- Update insert RLS to validate reference ownership
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='payments' AND policyname='Client can create payment proof'
  ) THEN
    DROP POLICY "Client can create payment proof" ON public.payments;
  END IF;

  CREATE POLICY "Client can create payment proof"
    ON public.payments
    FOR INSERT
    TO authenticated
    WITH CHECK (
      user_id = auth.uid()
      AND (
        -- Subscription payment
        (
          reference_type = 'subscription'
          AND reference_id = subscription_id
          AND EXISTS (
            SELECT 1 FROM public.subscriptions s
            WHERE s.id = payments.subscription_id
              AND s.user_id = auth.uid()
          )
        )
        OR
        -- Service request payment (must belong to the same subscription/user)
        (
          reference_type = 'service_request'
          AND EXISTS (
            SELECT 1
            FROM public.service_requests sr
            WHERE sr.id = payments.reference_id
              AND sr.subscription_id = payments.subscription_id
              AND sr.user_id = auth.uid()
          )
        )
        OR
        -- Speed change penalty payment (must belong to the same subscription/user)
        (
          reference_type = 'speed_change'
          AND EXISTS (
            SELECT 1
            FROM public.speed_change_requests scr
            WHERE scr.id = payments.reference_id
              AND scr.subscription_id = payments.subscription_id
              AND scr.user_id = auth.uid()
          )
        )
      )
    );
END $$;

-- Validate payment and advance workflow depending on reference_type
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
  v_sub_rows_updated INTEGER := 0;
  v_req_rows_updated INTEGER := 0;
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
    'request_status_updated', (v_req_rows_updated > 0)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.backoffice_reject_payment(
  p_payment_id UUID,
  p_reason TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  pay_rec RECORD;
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
  SET status = 'rejetee',
      rejection_reason = NULLIF(TRIM(p_reason), ''),
      validated_at = NOW(),
      validated_by = auth.uid()
  WHERE id = p_payment_id;

  RETURN json_build_object(
    'payment_id', p_payment_id,
    'status', 'rejetee',
    'reference_type', pay_rec.reference_type,
    'reference_id', pay_rec.reference_id
  );
END;
$$;

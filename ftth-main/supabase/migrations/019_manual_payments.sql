-- Manual payments (proof upload + backoffice validation)

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method') THEN
    CREATE TYPE payment_method AS ENUM ('transfert', 'mobile_money', 'cash', 'autre');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE payment_status AS ENUM ('en_attente_validation', 'payee', 'rejetee');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  amount_mru INTEGER NOT NULL DEFAULT 0,
  method payment_method NOT NULL DEFAULT 'autre',
  status payment_status NOT NULL DEFAULT 'en_attente_validation',

  proof_url TEXT NOT NULL,
  rejection_reason TEXT,

  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  validated_at TIMESTAMP WITH TIME ZONE,
  validated_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_payments_subscription_id ON public.payments(subscription_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Client can view own payments (via subscription ownership)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='payments' AND policyname='Client can view own payments'
  ) THEN
    CREATE POLICY "Client can view own payments"
      ON public.payments
      FOR SELECT
      TO authenticated
      USING (
        user_id = auth.uid()
        AND EXISTS (
          SELECT 1 FROM public.subscriptions s
          WHERE s.id = payments.subscription_id
            AND s.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Client can create payment proof for own subscription
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='payments' AND policyname='Client can create payment proof'
  ) THEN
    CREATE POLICY "Client can create payment proof"
      ON public.payments
      FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
          SELECT 1 FROM public.subscriptions s
          WHERE s.id = payments.subscription_id
            AND s.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Backoffice (staff/admin) can view payments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='payments' AND policyname='Backoffice can view payments'
  ) THEN
    CREATE POLICY "Backoffice can view payments"
      ON public.payments
      FOR SELECT
      TO authenticated
      USING (
        public.is_staff_or_admin()
      );
  END IF;
END $$;

-- No direct UPDATE/DELETE for clients (only backoffice via RPC)

-- Helper: check staff/admin
-- (function public.is_staff_or_admin() already exists in your migrations)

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
  v_rows_updated INTEGER := 0;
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

  UPDATE public.subscriptions
  SET status = 'equipe_en_route'
  WHERE id = pay_rec.subscription_id
    AND status = 'en_cours_de_traitement';

  GET DIAGNOSTICS v_rows_updated = ROW_COUNT;

  RETURN json_build_object(
    'payment_id', p_payment_id,
    'status', 'payee',
    'subscription_id', pay_rec.subscription_id,
    'subscription_status_updated', (v_rows_updated > 0)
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
    'status', 'rejetee'
  );
END;
$$;

REVOKE ALL ON TABLE public.payments FROM PUBLIC;
GRANT SELECT, INSERT ON TABLE public.payments TO authenticated;

REVOKE ALL ON FUNCTION public.backoffice_validate_payment(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.backoffice_reject_payment(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.backoffice_validate_payment(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.backoffice_reject_payment(UUID, TEXT) TO authenticated;

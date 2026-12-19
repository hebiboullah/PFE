-- Fix: prevent duplicate installation factures + secure RLS INSERT on factures

-- ============================================
-- 1) Clean existing duplicates (keep oldest by created_at)
-- ============================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'factures'
  ) THEN
    WITH ranked AS (
      SELECT
        id,
        ROW_NUMBER() OVER (
          PARTITION BY subscription_id, facture_type
          ORDER BY created_at ASC NULLS LAST, date_emission ASC NULLS LAST, id ASC
        ) AS rn
      FROM public.factures
      WHERE facture_type = 'installation'
    )
    DELETE FROM public.factures f
    USING ranked r
    WHERE f.id = r.id AND r.rn > 1;
  END IF;
END $$;

-- ============================================
-- 2) Add uniqueness (installation facture per subscription)
-- ============================================
CREATE UNIQUE INDEX IF NOT EXISTS uniq_factures_installation_per_subscription
  ON public.factures(subscription_id)
  WHERE facture_type = 'installation';

-- ============================================
-- 3) Patch trigger function to be idempotent
-- ============================================
CREATE OR REPLACE FUNCTION public.create_installation_facture()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'en_cours_de_traitement' AND NEW.status = 'equipe_en_route' THEN
    -- Prevent duplicates
    IF EXISTS (
      SELECT 1
      FROM public.factures
      WHERE subscription_id = NEW.id
        AND facture_type = 'installation'
    ) THEN
      RETURN NEW;
    END IF;

    INSERT INTO public.factures (
      user_id,
      subscription_id,
      facture_type,
      montant_base,
      montant_total,
      status,
      date_echeance,
      date_paiement,
      reference_type,
      reference_id,
      details
    ) VALUES (
      NEW.user_id,
      NEW.id,
      'installation',
      1000,
      1000,
      'payee',
      NOW(),
      NOW(),
      'subscription',
      NEW.id,
      jsonb_build_array(
        jsonb_build_object(
          'description', 'Frais d''installation FTTH',
          'quantite', 1,
          'prix_unitaire', 1000,
          'total', 1000
        )
      )
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================
-- 4) Secure RLS: remove permissive INSERT policy on factures
--    (service_role bypasses RLS; triggers still work)
-- ============================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'factures'
      AND policyname = 'System can insert factures'
  ) THEN
    DROP POLICY "System can insert factures" ON public.factures;
  END IF;
END $$;

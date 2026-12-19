-- ============================================
-- Phone index for "Reset PIN via OTP"
-- Maps a phone number (E.164) to the auth.users id created by phone+PIN pseudo-email signup.
-- ============================================

CREATE TABLE IF NOT EXISTS user_phones (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE user_phones ENABLE ROW LEVEL SECURITY;

-- Users can view their own mapping
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_phones' AND policyname = 'Users can view own phone'
  ) THEN
    CREATE POLICY "Users can view own phone"
      ON user_phones FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Users can insert their own mapping (if needed)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_phones' AND policyname = 'Users can insert own phone'
  ) THEN
    CREATE POLICY "Users can insert own phone"
      ON user_phones FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- Users can update their own mapping
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_phones' AND policyname = 'Users can update own phone'
  ) THEN
    CREATE POLICY "Users can update own phone"
      ON user_phones FOR UPDATE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Automatically create mapping from auth.users raw_user_meta_data.phone if present
CREATE OR REPLACE FUNCTION sync_user_phone_on_auth_user_created()
RETURNS TRIGGER AS $$
DECLARE
  phone_value TEXT;
BEGIN
  phone_value := NEW.raw_user_meta_data ->> 'phone';

  IF phone_value IS NOT NULL AND phone_value <> '' THEN
    INSERT INTO public.user_phones (user_id, phone)
    VALUES (NEW.id, phone_value)
    ON CONFLICT (phone) DO UPDATE SET user_id = EXCLUDED.user_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_sync_user_phone_on_auth_user_created ON auth.users;

CREATE TRIGGER trigger_sync_user_phone_on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION sync_user_phone_on_auth_user_created();

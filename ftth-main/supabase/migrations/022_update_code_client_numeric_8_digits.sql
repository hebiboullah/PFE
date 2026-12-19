-- Update code_client generation to numeric 8 digits (e.g. 15833100)

CREATE OR REPLACE FUNCTION public.generate_code_client_value()
RETURNS VARCHAR(20)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_code VARCHAR(20);
  code_exists BOOLEAN;
BEGIN
  LOOP
    new_code := LPAD(FLOOR(RANDOM() * 100000000)::BIGINT::TEXT, 8, '0');
    SELECT EXISTS(
      SELECT 1 FROM public.subscriptions WHERE code_client = new_code
    ) INTO code_exists;
    EXIT WHEN NOT code_exists;
  END LOOP;

  RETURN new_code;
END;
$$;

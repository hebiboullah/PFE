-- 034 - Gestion des utilisateurs depuis le backoffice
--
-- La table profiles ne contient que (id, role) et chaque utilisateur ne voit
-- que son propre profil. Pour la page « Utilisateurs » du backoffice, on
-- expose deux fonctions réservées aux administrateurs :
--   - admin_list_users()               : liste comptes + rôle + infos client
--   - admin_set_user_role(user, role)  : change le rôle d'un compte
-- Un admin ne peut pas retirer son propre rôle admin (évite de se bloquer).

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid()), false);
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  id UUID,
  email TEXT,
  phone TEXT,
  role TEXT,
  full_name TEXT,
  code_client TEXT,
  subscriptions_count BIGINT,
  created_at TIMESTAMPTZ,
  last_sign_in_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden: admin only' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    u.email::TEXT,
    u.phone::TEXT,
    COALESCE(p.role, 'client')::TEXT,
    s.full_name::TEXT,
    s.code_client::TEXT,
    COALESCE(s.cnt, 0)::BIGINT,
    u.created_at,
    u.last_sign_in_at
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  LEFT JOIN LATERAL (
    SELECT
      (ARRAY_AGG(x.full_name ORDER BY x.created_at DESC))[1] AS full_name,
      (ARRAY_AGG(x.code_client ORDER BY x.created_at DESC))[1] AS code_client,
      COUNT(*) AS cnt
    FROM public.subscriptions x
    WHERE x.user_id = u.id
  ) s ON TRUE
  ORDER BY u.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_user_role(p_user_id UUID, p_role TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden: admin only' USING ERRCODE = '42501';
  END IF;

  IF p_role NOT IN ('client', 'staff', 'admin') THEN
    RAISE EXCEPTION 'invalid_role';
  END IF;

  IF p_user_id = auth.uid() AND p_role <> 'admin' THEN
    RAISE EXCEPTION 'cannot_demote_self';
  END IF;

  INSERT INTO public.profiles (id, role)
  VALUES (p_user_id, p_role)
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, updated_at = NOW();

  RETURN p_role;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;

import { supabase } from '../supabaseClient';

/**
 * Service de gestion de l'authentification pour le personnel administratif (staff/admin)
 * 
 * IMPORTANT: Ce service est exclusivement dédié à l'interface React pour le personnel administratif.
 * Les clients utilisent l'application Flutter pour s'authentifier et accéder aux services.
 */

/**
 * Connecte un utilisateur avec ses identifiants
 * @param {string} username - Nom d'utilisateur ou email
 * @param {string} password - Mot de passe
 * @returns {Promise} - Promesse contenant les données de l'utilisateur et les tokens
 */
export const login = async (username, password) => {
  try {
    if (!supabase) {
      throw new Error('Supabase is not configured');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: username,
      password,
    });

    if (error) throw error;

    const accessToken = data.session?.access_token;
    if (accessToken) {
      localStorage.setItem('token', accessToken);
      localStorage.setItem('access_token', accessToken);
    }

    const refreshToken = data.session?.refresh_token;
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('refresh_token', refreshToken);
    }

    const user = data.user;
    const userId = user?.id;
    if (!userId) {
      throw new Error('No user in session');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) throw profileError;

    const role = profile?.role;
    if (role !== 'staff' && role !== 'admin') {
      await supabase.auth.signOut();
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      throw new Error('Accès interdit: compte non staff/admin');
    }

    return {
      user: {
        id: user?.id,
        email: user?.email,
        role,
      },
      session: data.session,
    };
  } catch (error) {
    throw new Error(error?.message ?? String(error));
  }
};

/**
 * Déconnecte l'utilisateur courant
 */
export const logout = async () => {
  try {
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error);
  } finally {
    // Dans tous les cas, supprimer les données locales
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('username');
  }
};

/**
 * Récupère les informations de l'utilisateur courant
 * @returns {Promise} - Promesse contenant les données de l'utilisateur
 */
export const getCurrentUser = async () => {
  try {
    if (!supabase) {
      throw new Error('Supabase is not configured');
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) throw error;

    if (!user) return null;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) throw profileError;

    const role = profile?.role;
    return {
      id: user.id,
      email: user.email,
      role,
    };
  } catch (error) {
    throw new Error(error?.message ?? String(error));
  }
};

/**
 * Rafraîchit le token d'accès
 * @returns {Promise} - Promesse contenant le nouveau token
 */
export const refreshToken = async () => {
  // Supabase gère le refresh automatiquement côté client
  return null;
};

// La fonction register a été supprimée - l'inscription des clients se fait exclusivement via Flutter

/**
 * Inscrit un membre du personnel administratif (pour React)
 * @param {Object} staffData - Données d'inscription (username, email, password, etc.)
 * @returns {Promise} - Promesse contenant les données de l'utilisateur et le token
 */
export const staffRegister = async (staffData) => {
  try {
    if (!supabase) {
      throw new Error('Supabase is not configured');
    }

    const email = staffData?.email;
    const password = staffData?.password;

    if (!email || !password) {
      throw new Error('Missing email or password');
    }

    // For security: the backoffice app should not be able to self-assign admin.
    // New users are created as 'client' in DB trigger; admin must promote them in Supabase SQL.
    const desiredRole = staffData?.role || 'staff';
    if (desiredRole === 'admin') {
      throw new Error('Création admin interdite depuis le backoffice. Promotion via SQL uniquement.');
    }

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: staffData?.username,
          first_name: staffData?.first_name,
          last_name: staffData?.last_name,
          phone_number: staffData?.phone_number,
        },
      },
    });

    if (signUpError) throw signUpError;

    // Selon config Supabase, signUp peut ne pas retourner de session (email confirmation).
    // On tente un sign-in pour obtenir une session si possible.
    let session = signUpData.session;
    if (!session) {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (!signInError) {
        session = signInData.session;
      }
    }

    const accessToken = session?.access_token;
    if (accessToken) {
      localStorage.setItem('token', accessToken);
      localStorage.setItem('access_token', accessToken);
    }

    const refreshToken = session?.refresh_token;
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('refresh_token', refreshToken);
    }

    // Important: DB trigger creates profile as 'client'. Backoffice access requires manual promotion.
    const user = signUpData.user;
    return {
      user: {
        id: user?.id,
        email: user?.email,
        role: 'client',
      },
      session,
    };
  } catch (error) {
    throw new Error(error?.message ?? String(error));
  }
};

/**
 * Demande de réinitialisation du mot de passe
 * @param {string} username - Identifiant (username, email ou téléphone)
 * @returns {Promise} - Promesse avec statut de la demande
 */
export const requestPasswordReset = async (username) => {
  try {
    if (!supabase) {
      throw new Error('Supabase is not configured');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(username, {
      redirectTo: `${window.location.origin}/confirm-reset`,
    });
    if (error) throw error;
    return { success: true };
  } catch (error) {
    throw new Error(error?.message ?? String(error));
  }
};

/**
 * Termine la réinitialisation : l'utilisateur arrive depuis le lien reçu par
 * e-mail (Supabase ouvre alors une session de récupération) et choisit un
 * nouveau mot de passe.
 */
export const confirmPasswordReset = async (newPassword) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data } = await supabase.auth.getSession();
  if (!data?.session) throw new Error('Lien expiré ou invalide : refaites une demande de réinitialisation.');
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  await supabase.auth.signOut();
  return { success: true };
};

/**
 * Vérifie si l'utilisateur est authentifié
 * @returns {boolean} - true si l'utilisateur est authentifié
 */
export const isAuthenticated = () => {
  try {
    const hasLegacyToken = Boolean(localStorage.getItem('token'));
    if (!supabase) return hasLegacyToken;

    // Prefer Supabase session if available
    // Note: getSession is async, so here we keep backward-compatible localStorage check.
    return hasLegacyToken;
  } catch (_) {
    return Boolean(localStorage.getItem('token'));
  }
};

/**
 * Change le mot de passe de l'utilisateur connecté après avoir vérifié
 * l'ancien (nouvelle connexion avec l'e-mail du compte).
 */
export const changePassword = async (email, currentPassword, newPassword) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error: checkError } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
  if (checkError) throw new Error('Mot de passe actuel incorrect');
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return true;
};

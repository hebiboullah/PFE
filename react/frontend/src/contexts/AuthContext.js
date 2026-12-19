import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { login as apiLogin, logout as apiLogout, getCurrentUser, isAuthenticated as checkAuth } from '../services/authService';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Fonction de déconnexion
  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    } finally {
      setUser(null);
      navigate('/login');
    }
  }, [navigate]);

  // Vérifier si l'utilisateur est déjà connecté au chargement
  useEffect(() => {
    const checkAuthentication = async () => {
      if (checkAuth()) {
        try {
          // Récupérer les informations de l'utilisateur depuis l'API
          const userData = await getCurrentUser();
          setUser(userData);
        } catch (error) {
          console.error('Erreur lors de la récupération des données utilisateur:', error);
          // En cas d'erreur, déconnecter l'utilisateur
          await logout();
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };

    checkAuthentication();
  }, [logout]);

  // Fonction de connexion
  const login = async (username, password) => {
    try {
      const response = await apiLogin(username, password);
      
      if (response.user) {
        setUser(response.user);
        navigate('/');
        return { success: true };
      } else {
        return { 
          success: false, 
          message: 'Réponse du serveur invalide. Veuillez réessayer.'
        };
      }
    } catch (error) {
      console.error('Erreur de connexion:', error);
      return { 
        success: false, 
        message: error.message || 'Identifiants invalides. Veuillez réessayer.'
      };
    }
  };

  // Vérifier si l'utilisateur est authentifié
  const isAuthenticated = () => {
    return checkAuth();
  };

  // Vérifier si l'utilisateur a un rôle spécifique
  const hasRole = (role) => {
    if (!user) return false;
    return user.role === role;
  };

  // Contexte à exporter
  const authContext = {
    user,
    loading,
    login,
    logout,
    isAuthenticated,
    hasRole
  };

  return (
    <AuthContext.Provider value={authContext}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;

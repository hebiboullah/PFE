import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Composant qui conditionne l'affichage du contenu en fonction du rôle de l'utilisateur
 * @param {Object} props - Les propriétés du composant
 * @param {string[]} props.allowedRoles - Les rôles autorisés à accéder au contenu
 * @param {React.ReactNode} props.children - Le contenu à afficher
 * @param {string} [props.redirectTo='/'] - L'URL de redirection si l'utilisateur n'est pas autorisé
 */
const RoleBasedRoute = ({ allowedRoles, children, redirectTo = '/' }) => {
  const { user, isAuthenticated } = useAuth();

  // Si l'utilisateur n'est pas authentifié, rediriger vers login
  if (!isAuthenticated()) {
    return <Navigate to="/login" />;
  }

  // Si l'utilisateur est authentifié mais n'a pas le rôle requis
  if (!allowedRoles.includes(user?.role)) {
    return <Navigate to={redirectTo} />;
  }

  // Si l'utilisateur est authentifié et a le rôle requis
  return children;
};

export default RoleBasedRoute;

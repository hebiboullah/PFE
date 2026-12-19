import React, { Suspense, lazy, useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import RoleBasedRoute from './components/auth/RoleBasedRoute';

// Layouts
import Layout from './components/Layout/Layout';

// Pages (chargées à la demande, sauf la connexion)
import Login from './pages/Login';
import { Spinner } from './components/ui';
// Register import supprimé car non utilisé
const StaffRegister = lazy(() => import('./pages/StaffRegister'));
const RequestPasswordReset = lazy(() => import('./pages/RequestPasswordReset'));
const ConfirmPasswordReset = lazy(() => import('./pages/ConfirmPasswordReset'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Demandes = lazy(() => import('./pages/Demandes'));
const DemandeDetails = lazy(() => import('./pages/DemandeDetails'));
const ServiceRequests = lazy(() => import('./pages/ServiceRequests'));
const ServiceRequestDetails = lazy(() => import('./pages/ServiceRequestDetails'));
const SpeedChangeRequests = lazy(() => import('./pages/SpeedChangeRequests'));
const SpeedChangeRequestDetails = lazy(() => import('./pages/SpeedChangeRequestDetails'));
const Incidents = lazy(() => import('./pages/Incidents'));
const IncidentDetails = lazy(() => import('./pages/IncidentDetails'));
const Parametres = lazy(() => import('./pages/Parametres'));
const Users = lazy(() => import('./pages/Users'));
const Factures = lazy(() => import('./pages/Factures'));
const Paiements = lazy(() => import('./pages/Paiements'));
const Rapports = lazy(() => import('./pages/Rapports'));
const CoverageAdmin = lazy(() => import('./pages/admin/CoverageAdmin'));
const NotFound = lazy(() => import('./pages/NotFound'));

function App() {
  const { loading } = useAuth(); // isAuthenticated supprimé car non utilisé
  const [theme, setTheme] = useState('light');
  const { i18n } = useTranslation();

  // Effet pour charger le thème
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    const savedLang = localStorage.getItem('language') || 'fr';
    
    setTheme(savedTheme);
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    
    i18n.changeLanguage(savedLang);
  }, [i18n]);

  // Gestion du changement de thème
  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  // Gestion du changement de langue
  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
  };

  // Composant de chargement
  const LoadingScreen = () => (
    <div className="flex justify-center items-center h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
    </div>
  );

  // Route protégée par rôle
  const ProtectedRoleRoute = ({ allowedRoles, redirectTo = '/', children }) => {
    if (loading) {
      return <LoadingScreen />;
    }
    
    return (
      <RoleBasedRoute allowedRoles={allowedRoles} redirectTo={redirectTo}>
        {children}
      </RoleBasedRoute>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors">
      <Suspense fallback={<Spinner label="Chargement de la page…" />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* Route /register supprimée - les clients doivent utiliser l'application Flutter */}
        <Route path="/staff-register" element={<StaffRegister />} />
        <Route path="/request-reset" element={<RequestPasswordReset />} />
        <Route path="/confirm-reset" element={<ConfirmPasswordReset />} />
        
        <Route path="/" element={
          <ProtectedRoleRoute allowedRoles={['client', 'staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Dashboard />
            </Layout>
          </ProtectedRoleRoute>
        } />
        
        <Route path="/demandes" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Demandes />
            </Layout>
          </ProtectedRoleRoute>
        } />
        
        <Route path="/demandes/:id" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <DemandeDetails />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/services" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <ServiceRequests />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/services/:id" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <ServiceRequestDetails />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/speed-changes" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <SpeedChangeRequests />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/speed-changes/:id" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <SpeedChangeRequestDetails />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/incidents" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Incidents />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/incidents/:id" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <IncidentDetails />
            </Layout>
          </ProtectedRoleRoute>
        } />
        
        <Route path="/factures" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Factures />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/paiements" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Paiements />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/rapports" element={
          <ProtectedRoleRoute allowedRoles={['staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Rapports />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/utilisateurs" element={
          <ProtectedRoleRoute allowedRoles={['admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Users />
            </Layout>
          </ProtectedRoleRoute>
        } />

        <Route path="/permissions" element={<Navigate to="/utilisateurs" replace />} />

        <Route path="/admin/coverage" element={
          <ProtectedRoleRoute allowedRoles={['admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <CoverageAdmin />
            </Layout>
          </ProtectedRoleRoute>
        } />
        
        <Route path="/parametres" element={
          <ProtectedRoleRoute allowedRoles={['client', 'staff', 'admin']}>
            <Layout toggleTheme={toggleTheme} theme={theme} changeLanguage={changeLanguage}>
              <Parametres />
            </Layout>
          </ProtectedRoleRoute>
        } />
        
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </div>
  );
}

export default App;

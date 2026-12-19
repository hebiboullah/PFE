import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { tr } from '../i18n/tr';

const Login = () => {
  const { t, i18n } = useTranslation();
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated()) navigate('/');
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError(t('auth.invalidCredentials', 'Identifiants invalides'));
      return;
    }
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result.success) navigate('/');
      else setError(result.message || t('auth.invalidCredentials', 'Identifiants invalides'));
    } catch {
      setError(t('auth.invalidCredentials', 'Identifiants invalides'));
    } finally {
      setLoading(false);
    }
  };

  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
  };

  return (
    <div className="grid min-h-screen bg-white dark:bg-gray-900 lg:grid-cols-2">
      {/* Panneau de marque */}
      <div className="relative hidden overflow-hidden bg-primary-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-primary-500/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
            <img src={`${process.env.PUBLIC_URL}/moov.png`} alt="" className="h-8 w-8 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </span>
          <div>
            <p className="font-bold text-white">{tr("Moov Mauritel")}</p>
            <p className="text-sm text-accent-300">{tr("Fibre FTTH")}</p>
          </div>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-bold leading-tight text-white">
            {tr("La fibre, du dossier")}
            <br />{tr("à l’activation.")}
          </h1>
          <p className="mt-4 max-w-md text-primary-100">
            {tr("Abonnements, paiements, interventions et dérangements : tout le suivi FTTH au même endroit.")}
          </p>
        </div>
        <p className="relative text-xs text-primary-300">© {new Date().getFullYear()} Moov Mauritel — Backoffice FTTH</p>
      </div>

      {/* Formulaire */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center justify-between">
            <span className="text-sm font-semibold text-primary-700 dark:text-primary-300 lg:hidden">{tr("Moov Mauritel · FTTH")}</span>
            <div className="ml-auto flex gap-1 rounded-lg bg-gray-100 p-1 text-xs dark:bg-gray-800">
              {[['fr', 'FR'], ['ar', 'ع']].map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => changeLanguage(code)}
                  className={`rounded-md px-3 py-1 font-semibold ${
                    i18n.language === code ? 'bg-white text-primary-700 shadow-sm dark:bg-gray-700 dark:text-white' : 'text-gray-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('auth.login', 'Connexion')}</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{tr("Espace réservé au personnel Moov Mauritel.")}</p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="email" className="form-label">{tr("E-mail")}</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                className="form-input"
                placeholder={tr("prenom.nom@moov.mr")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="form-label">{t('auth.password', 'Mot de passe')}</label>
                <Link to="/request-reset" className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400">
                  {t('auth.forgotPassword', 'Mot de passe oublié ?')}
                </Link>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full !py-2.5">
              {loading && <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {t('auth.login', 'Connexion')}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
            Nouveau membre du personnel ?{' '}
            <Link to="/staff-register" className="font-medium text-primary-600 hover:underline dark:text-primary-400">
              {tr("Créer un compte")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

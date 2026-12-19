import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { confirmPasswordReset } from '../services/authService';
import { tr } from '../i18n/tr';

const ConfirmPasswordReset = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères.');
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.');
    setLoading(true);
    try {
      await confirmPasswordReset(password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.message || 'Réinitialisation impossible.');
    } finally {
      setLoading(false);
    }
    return undefined;
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900">
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">{tr("Nouveau mot de passe")}</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{tr("Choisissez un nouveau mot de passe pour votre compte backoffice.")}</p>

        {done ? (
          <p className="mt-6 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {tr("Mot de passe modifié. Redirection vers la connexion…")}
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
            <label className="block">
              <span className="form-label">{tr("Nouveau mot de passe")}</span>
              <input type="password" autoComplete="new-password" className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <label className="block">
              <span className="form-label">{tr("Confirmer")}</span>
              <input type="password" autoComplete="new-password" className="form-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={loading}>{tr("Enregistrer")}</button>
          </form>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="font-medium text-primary-600 hover:underline dark:text-primary-400">{tr("Retour à la connexion")}</Link>
        </p>
      </div>
    </div>
  );
};

export default ConfirmPasswordReset;

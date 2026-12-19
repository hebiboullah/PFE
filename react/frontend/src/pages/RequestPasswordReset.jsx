import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requestPasswordReset } from '../services/authService';

const RequestPasswordReset = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!username) {
      setError('Veuillez entrer un identifiant (nom d\'utilisateur, email ou téléphone)');
      setLoading(false);
      return;
    }

    try {
      await requestPasswordReset(username);
      setSuccess(true);
      // On va stocker temporairement l'identifiant pour l'utiliser dans l'étape suivante
      sessionStorage.setItem('resetUsername', username);
    } catch (err) {
      console.error('Erreur lors de la demande de réinitialisation:', err);
      setError(err.detail || err.message || 'Une erreur s\'est produite');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    navigate('/confirm-reset');
  };

  return (
    <div className="flex min-h-full flex-1 flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <img
          className="mx-auto h-16 w-auto"
          src="/logo.png"
          alt="FTTH Logo"
        />
        <h2 className="mt-6 text-center text-2xl font-bold leading-9 tracking-tight text-gray-900">
          Réinitialisation de mot de passe
        </h2>
      </div>

      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-[480px]">
        <div className="bg-white px-6 py-12 shadow sm:rounded-lg sm:px-12">
          {success ? (
            <div className="space-y-6">
              <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4">
                <p>Un code de vérification (OTP) a été envoyé à votre numéro de téléphone associé au compte.</p>
              </div>
              <button
                type="button"
                onClick={handleContinue}
                className="flex w-full justify-center rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-semibold leading-6 text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Continuer
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4 bg-red-100 border-l-4 border-red-500 text-red-700 p-4">
                  {error}
                </div>
              )}
              
              <p className="mb-6 text-sm text-gray-600">
                Entrez votre nom d'utilisateur, email ou numéro de téléphone associé à votre compte. 
                Nous vous enverrons un code de vérification pour réinitialiser votre mot de passe.
              </p>
              
              <form className="space-y-6" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="username" className="block text-sm font-medium leading-6 text-gray-900">
                    Identifiant (nom d'utilisateur, email ou téléphone)
                  </label>
                  <div className="mt-2">
                    <input
                      id="username"
                      name="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`flex w-full justify-center rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-semibold leading-6 text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {loading ? 'Envoi en cours...' : 'Envoyer le code'}
                  </button>
                </div>
              </form>
            </>
          )}
          
          <p className="mt-10 text-center text-sm text-gray-500">
            <Link to="/login" className="font-semibold leading-6 text-indigo-600 hover:text-indigo-500">
              Retour à la connexion
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RequestPasswordReset;

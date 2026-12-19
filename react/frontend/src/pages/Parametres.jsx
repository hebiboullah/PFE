import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { KeyIcon, UserCircleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { changePassword } from '../services/authService';
import { isSupabaseConfigured } from '../supabaseClient';
import { Badge, Card, PageHeader } from '../components/ui';
import SpeedTest from '../components/SpeedTest';
import { ROLE_LABELS } from '../utils/format';
import { tr } from '../i18n/tr';

const Parametres = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.next.length < 8) return toast.error(tr("Le nouveau mot de passe doit contenir au moins 8 caractères."));
    if (form.next !== form.confirm) return toast.error(tr("Les deux mots de passe ne correspondent pas."));
    setSaving(true);
    try {
      await changePassword(user?.email, form.current, form.next);
      toast.success(tr("Mot de passe modifié"));
      setForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      toast.error(err.message || 'Modification impossible');
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <div>
      <PageHeader title={tr("Paramètres")} subtitle={tr("Votre compte backoffice et sa sécurité.")} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title={<span className="inline-flex items-center gap-2"><UserCircleIcon className="h-5 w-5" /> {tr("Mon compte")}</span>}>
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{tr("E-mail")}</dt>
              <dd className="mt-1 font-medium text-gray-900 dark:text-white">{user?.email || '-'}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{tr("Rôle")}</dt>
              <dd className="mt-1"><Badge tone={user?.role === 'admin' ? 'danger' : 'info'}>{ROLE_LABELS[user?.role] || user?.role || '-'}</Badge></dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{tr("Connexion à la base")}</dt>
              <dd className="mt-1">
                {isSupabaseConfigured ? <Badge tone="success">{tr("Supabase configuré")}</Badge> : <Badge tone="danger">{tr("Variables .env manquantes")}</Badge>}
              </dd>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Le thème (clair/sombre) et la langue se changent depuis la barre du haut. Les rôles sont gérés par un administrateur dans « Utilisateurs ».
            </p>
          </dl>
        </Card>

        <Card title={<span className="inline-flex items-center gap-2"><KeyIcon className="h-5 w-5" /> {tr("Changer le mot de passe")}</span>}>
          <form className="space-y-4" onSubmit={submit} noValidate>
            <label className="block">
              <span className="form-label">{tr("Mot de passe actuel")}</span>
              <input type="password" autoComplete="current-password" className="form-input" value={form.current} onChange={set('current')} />
            </label>
            <label className="block">
              <span className="form-label">{tr("Nouveau mot de passe")}</span>
              <input type="password" autoComplete="new-password" className="form-input" value={form.next} onChange={set('next')} />
              <span className="mt-1 block text-xs text-gray-500">{tr("8 caractères minimum.")}</span>
            </label>
            <label className="block">
              <span className="form-label">{tr("Confirmer le nouveau mot de passe")}</span>
              <input type="password" autoComplete="new-password" className="form-input" value={form.confirm} onChange={set('confirm')} />
            </label>
            <button type="submit" className="btn-primary" disabled={saving || !form.current || !form.next}>
              {saving ? 'Enregistrement…' : 'Mettre à jour'}
            </button>
          </form>
        </Card>

        <div className="lg:col-span-2">
          <SpeedTest />
        </div>
      </div>
    </div>
  );
};

export default Parametres;

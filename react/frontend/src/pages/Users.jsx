import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { ShieldCheckIcon, UserGroupIcon, UsersIcon } from '@heroicons/react/24/outline';
import { listUsers, setUserRole } from '../services/backofficeService';
import { useAuth } from '../contexts/AuthContext';
import {
  Badge, Card, EmptyState, ErrorState, PageHeader, SearchInput, Select, Spinner, StatCard, Table, Td, Th, useAsync,
} from '../components/ui';
import { ROLE_LABELS, formatDate } from '../utils/format';
import { tr } from '../i18n/tr';

const ROLE_TONE = { admin: 'danger', staff: 'info', client: 'neutral' };

const ROLE_RIGHTS = [
  ['admin', 'Tout le backoffice, gestion des utilisateurs et de la couverture.'],
  ['staff', 'Traitement des abonnements, services, dérangements, paiements et factures.'],
  ['client', 'Application mobile uniquement : ses propres demandes, factures et incidents.'],
];

const Users = () => {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(listUsers, []);
  const [filters, setFilters] = useState({ role: '', q: '' });
  const [savingId, setSavingId] = useState(null);

  const users = useMemo(() => data ?? [], [data]);

  const counts = useMemo(
    () => users.reduce((acc, u) => ({ ...acc, [u.role]: (acc[u.role] || 0) + 1 }), {}),
    [users]
  );

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return users.filter((u) => {
      if (filters.role && u.role !== filters.role) return false;
      if (!q) return true;
      return [u.email, u.phone, u.full_name, u.code_client].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
  }, [users, filters]);

  const changeRole = async (u, role) => {
    if (role === u.role) return;
    if (!window.confirm(`Passer ${u.email || u.phone || 'ce compte'} au rôle « ${ROLE_LABELS[role]} » ?`)) return;
    setSavingId(u.id);
    try {
      await setUserRole(u.id, role);
      toast.success(tr("Rôle mis à jour"));
      reload();
    } catch (e) {
      const msg = String(e.message || '');
      toast.error(msg.includes('cannot_demote_self') ? 'Vous ne pouvez pas retirer votre propre rôle administrateur.' : msg || 'Mise à jour impossible');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title={tr("Utilisateurs et rôles")}
        subtitle={tr("Pour ajouter un membre du personnel : il crée son compte sur la page « Inscription personnel », puis vous lui donnez ici le rôle Personnel.")}
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={tr("Administrateurs")} value={counts.admin || 0} icon={ShieldCheckIcon} accent="danger" />
        <StatCard label={tr("Personnel")} value={counts.staff || 0} icon={UserGroupIcon} />
        <StatCard label={tr("Clients")} value={counts.client || 0} icon={UsersIcon} accent="accent" />
      </div>

      <Card className="mb-6" title={tr("Droits par rôle")}>
        <ul className="grid gap-3 md:grid-cols-3">
          {ROLE_RIGHTS.map(([role, text]) => (
            <li key={role} className="rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-900/40">
              <Badge tone={ROLE_TONE[role]}>{tr(ROLE_LABELS[role])}</Badge>
              <p className="mt-2 text-gray-600 dark:text-gray-400">{text}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SearchInput value={filters.q} onChange={(q) => setFilters((p) => ({ ...p, q }))} placeholder={tr("E-mail, téléphone, nom, code client…")} />
          <Select
            label={tr("Rôle")}
            value={filters.role}
            onChange={(role) => setFilters((p) => ({ ...p, role }))}
            options={[['', 'Tous'], ...Object.entries(ROLE_LABELS)]}
          />
        </div>
      </Card>

      {loading && <Spinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && (
        <Card padded={false}>
          {filtered.length === 0 ? (
            <EmptyState />
          ) : (
            <Table
              head={
                <>
                  <Th>{tr("Compte")}</Th>
                  <Th>{tr("Client")}</Th>
                  <Th>{tr("Abonnements")}</Th>
                  <Th>{tr("Créé le")}</Th>
                  <Th>{tr("Dernière connexion")}</Th>
                  <Th>{tr("Rôle")}</Th>
                </>
              }
            >
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                  <Td>
                    <div className="font-medium text-gray-900 dark:text-white">{u.email || '-'}</div>
                    <div className="text-xs text-gray-400">{u.phone ? `+${String(u.phone).replace(/^\+/, '')}` : ''}</div>
                  </Td>
                  <Td>
                    <div>{u.full_name || '-'}</div>
                    <div className="text-xs text-gray-400">{u.code_client}</div>
                  </Td>
                  <Td className="tabular-nums">{u.subscriptions_count}</Td>
                  <Td>{formatDate(u.created_at)}</Td>
                  <Td>{formatDate(u.last_sign_in_at, true)}</Td>
                  <Td>
                    <select
                      aria-label={tr("Rôle")}
                      className="form-input !w-40 !py-1"
                      value={u.role}
                      disabled={savingId === u.id || (u.id === user?.id)}
                      onChange={(e) => changeRole(u, e.target.value)}
                    >
                      {Object.entries(ROLE_LABELS).map(([k, l]) => (
                        <option key={k} value={k}>{tr(l)}</option>
                      ))}
                    </select>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}
    </div>
  );
};

export default Users;

import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getAllInstallationRequests, updateInstallationRequestStatus } from '../services/installationRequestService';
import {
  getApproveTargetStatus, getPackageMeta, getStatusMeta, SUBSCRIPTION_STATUS, SUBSCRIPTION_STATUS_ORDER,
} from '../constants/subscriptions';
import {
  Badge, Card, EmptyState, ErrorState, PageHeader, SearchInput, Select, Spinner, Table, Td, Th, useAsync,
} from '../components/ui';
import { formatDate } from '../utils/format';
import { useLiveReload } from '../services/realtimeService';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { exportCsv } from '../utils/exportCsv';
import { tr } from '../i18n/tr';

const PAGE_SIZE = 25;
const BADGE_TONE = { 'badge-warning': 'warning', 'badge-info': 'info', 'badge-success': 'success', 'badge-danger': 'danger' };
const EMPTY_FILTER = { q: '', status: '', speed: '', dateFrom: '', dateTo: '' };

const EXPORT_COLUMNS = [
  ['code_client', 'Code client'],
  ['full_name', 'Client'],
  ['phone1', 'Téléphone'],
  ['package', 'Offre'],
  ['status', 'Statut', (d) => getStatusMeta(d.status).label],
  ['address', 'Adresse'],
  ['created_at', 'Déposé le'],
];

const Demandes = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(getAllInstallationRequests, []);
  useLiveReload(['subscriptions', 'payments'], () => reload({ silent: true }));
  const [overrides, setOverrides] = useState({});
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [page, setPage] = useState(1);

  const demandes = useMemo(() => (data ?? []).map((d) => (overrides[d.id] ? { ...d, status: overrides[d.id] } : d)), [data, overrides]);

  const filtered = useMemo(() => {
    const q = filter.q.trim().toLowerCase();
    const from = filter.dateFrom ? new Date(filter.dateFrom) : null;
    const to = filter.dateTo ? new Date(`${filter.dateTo}T23:59:59`) : null;
    return demandes.filter((d) => {
      if (filter.status && d.status !== filter.status) return false;
      if (filter.speed && getPackageMeta(d.package).speedLabel !== filter.speed) return false;
      const created = new Date(d.created_at);
      if (from && created < from) return false;
      if (to && created > to) return false;
      if (!q) return true;
      return [d.full_name, d.code_client, d.phone1, d.address].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
  }, [demandes, filter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const setF = (key) => (value) => {
    setFilter((p) => ({ ...p, [key]: value }));
    setPage(1);
  };

  const updateStatus = async (d, status) => {
    if (!status || status === d.status) return;
    if (!window.confirm(`${d.full_name} : passer le dossier à « ${getStatusMeta(status).label} » ?`)) return;
    try {
      await updateInstallationRequestStatus(d.id, { status });
      setOverrides((p) => ({ ...p, [d.id]: status }));
      toast.success(`Statut mis à jour : ${getStatusMeta(status).label}`);
    } catch (e) {
      toast.error(e.message || 'Erreur lors de la mise à jour du statut');
    }
  };

  return (
    <div>
      <PageHeader
        title={tr("Abonnements FTTH")}
        subtitle={`${demandes.length} dossier(s) · de la demande à l'activation de la ligne.`}
        actions={
          <>
            <button type="button" className="btn-secondary inline-flex items-center gap-1" disabled={filtered.length === 0} onClick={() => exportCsv('abonnements', EXPORT_COLUMNS, filtered)}>
              <ArrowDownTrayIcon className="h-4 w-4" /> {tr('Exporter')} ({filtered.length})
            </button>
            <button type="button" className="btn-secondary" onClick={() => reload()}>{tr("Actualiser")}</button>
          </>
        }
      />

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
          <div className="xl:col-span-2">
            <SearchInput value={filter.q} onChange={setF('q')} placeholder={tr("Nom, code client, téléphone, adresse…")} />
          </div>
          <Select
            label={tr("Statut")}
            value={filter.status}
            onChange={setF('status')}
            options={[['', 'Tous'], ...SUBSCRIPTION_STATUS_ORDER.map((s) => [s, getStatusMeta(s).label])]}
          />
          <Select label={tr("Débit")} value={filter.speed} onChange={setF('speed')} options={[['', 'Tous'], ['100 Mbps', '100 Mbps'], ['200 Mbps', '200 Mbps'], ['500 Mbps', '500 Mbps']]} />
          <div className="grid grid-cols-2 gap-2 md:col-span-2 xl:col-span-2">
            <label className="block">
              <span className="form-label">{tr("Du")}</span>
              <input type="date" className="form-input" value={filter.dateFrom} onChange={(e) => setF('dateFrom')(e.target.value)} />
            </label>
            <label className="block">
              <span className="form-label">{tr("Au")}</span>
              <input type="date" className="form-input" value={filter.dateTo} onChange={(e) => setF('dateTo')(e.target.value)} />
            </label>
          </div>
        </div>
        {JSON.stringify(filter) !== JSON.stringify(EMPTY_FILTER) && (
          <button type="button" className="mt-3 text-sm font-medium text-primary-600 hover:underline" onClick={() => { setFilter(EMPTY_FILTER); setPage(1); }}>
            {tr("Réinitialiser les filtres")}
          </button>
        )}
      </Card>

      {loading && <Spinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && (
        <Card padded={false}>
          {visible.length === 0 ? (
            <EmptyState text={tr("Aucun dossier ne correspond aux filtres.")} />
          ) : (
            <Table
              head={
                <>
                  <Th>{tr("Code client")}</Th>
                  <Th>{tr("Client")}</Th>
                  <Th>{tr("Offre")}</Th>
                  <Th>{tr("Statut")}</Th>
                  <Th>{tr("Déposé le")}</Th>
                  <Th className="text-right">{tr("Actions")}</Th>
                </>
              }
            >
              {visible.map((d) => {
                const meta = getStatusMeta(d.status);
                const pkg = getPackageMeta(d.package);
                const next = getApproveTargetStatus(d.status);
                const actionable = d.status === SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT || d.status === SUBSCRIPTION_STATUS.EQUIPE_EN_ROUTE;
                return (
                  <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <Td className="font-medium text-gray-900 dark:text-white">{d.code_client || '—'}</Td>
                    <Td>
                      <div>{d.full_name || '-'}</div>
                      <div className="text-xs text-gray-400">{d.phone1}</div>
                    </Td>
                    <Td>{pkg.speedLabel !== '-' ? pkg.speedLabel : d.package || '-'}</Td>
                    <Td><Badge tone={BADGE_TONE[meta.badgeClass] || 'neutral'}>{tr(meta.label)}</Badge></Td>
                    <Td>{formatDate(d.created_at, true)}</Td>
                    <Td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {actionable && next && (
                          <button type="button" className="btn-secondary !px-3 !py-1 text-xs" onClick={() => updateStatus(d, next)}>
                            {d.status === SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT ? 'Valider' : 'Activer'}
                          </button>
                        )}
                        <select
                          aria-label={tr("Changer le statut")}
                          className="form-input !w-40 !py-1 text-xs"
                          value={d.status || ''}
                          onChange={(e) => updateStatus(d, e.target.value)}
                        >
                          {SUBSCRIPTION_STATUS_ORDER.map((s) => (
                            <option key={s} value={s}>{tr(getStatusMeta(s).label)}</option>
                          ))}
                        </select>
                        <button type="button" className="btn-primary !px-3 !py-1 text-xs" onClick={() => navigate(`/demandes/${d.id}`)}>
                          {tr("Ouvrir")}
                        </button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </Table>
          )}
          <footer className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm text-gray-500 dark:border-gray-700">
            <span>
              {filtered.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} sur {filtered.length}
            </span>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary !px-3 !py-1" disabled={current <= 1} onClick={() => setPage(current - 1)}>{tr("Précédent")}</button>
              <span className="self-center">{current} / {pages}</span>
              <button type="button" className="btn-secondary !px-3 !py-1" disabled={current >= pages} onClick={() => setPage(current + 1)}>{tr("Suivant")}</button>
            </div>
          </footer>
        </Card>
      )}
    </div>
  );
};

export default Demandes;

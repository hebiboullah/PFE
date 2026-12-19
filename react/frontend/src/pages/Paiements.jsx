import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { BanknotesIcon, ClockIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { listPayments, rejectPayment, resolveProofUrl, validatePayment } from '../services/backofficeService';
import {
  Badge, Card, EmptyState, ErrorState, Modal, PageHeader, SearchInput, Select, Spinner, StatCard, Table, Td, Th, useAsync,
} from '../components/ui';
import { PAYMENT_METHOD_LABELS, PAYMENT_REFERENCE_LABELS, PAYMENT_STATUS, formatDate, formatMRU } from '../utils/format';
import { useLiveReload } from '../services/realtimeService';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { exportCsv } from '../utils/exportCsv';
import { tr } from '../i18n/tr';

const referenceLink = (p) => {
  if (p.reference_type === 'service_request' && p.reference_id) return `/services/${p.reference_id}`;
  if (p.reference_type === 'speed_change' && p.reference_id) return `/speed-changes/${p.reference_id}`;
  if (p.reference_type === 'facture') return '/factures';
  return `/demandes/${p.subscription_id}`;
};

const EXPORT_COLUMNS = [
  ['subscriptions.code_client', 'Code client'],
  ['subscriptions.full_name', 'Client'],
  ['subscriptions.phone1', 'Téléphone'],
  ['reference_type', 'Objet', (p) => PAYMENT_REFERENCE_LABELS[p.reference_type] || p.reference_type],
  ['amount_mru', 'Montant (MRU)'],
  ['method', 'Méthode', (p) => PAYMENT_METHOD_LABELS[p.method] || p.method],
  ['status', 'Statut', (p) => PAYMENT_STATUS[p.status]?.label || p.status],
  ['rejection_reason', 'Motif de rejet'],
  ['created_at', 'Déposé le'],
  ['validated_at', 'Traité le'],
];

const Paiements = () => {
  const { data, loading, error, reload } = useAsync(listPayments, []);
  useLiveReload(['payments'], () => reload({ silent: true }));
  const [filters, setFilters] = useState({ status: 'en_attente_validation', ref: '', q: '' });
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const payments = useMemo(() => data ?? [], [data]);

  const stats = useMemo(() => {
    const pending = payments.filter((p) => p.status === 'en_attente_validation');
    const validated = payments.filter((p) => p.status === 'payee');
    return {
      pending: pending.length,
      validatedAmount: validated.reduce((a, p) => a + (Number(p.amount_mru) || 0), 0),
      rejected: payments.filter((p) => p.status === 'rejetee').length,
    };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return payments.filter((p) => {
      if (filters.status && p.status !== filters.status) return false;
      if (filters.ref && p.reference_type !== filters.ref) return false;
      if (!q) return true;
      return [p.subscriptions?.full_name, p.subscriptions?.code_client, p.subscriptions?.phone1]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [payments, filters]);

  const openProof = async (p) => {
    try {
      const url = await resolveProofUrl(p.proof_url);
      if (url) window.open(url, '_blank', 'noopener');
      else toast.info(tr("Aucun justificatif"));
    } catch (e) {
      toast.error(e.message || 'Justificatif inaccessible');
    }
  };

  const onValidate = async (p) => {
    if (!window.confirm(`Valider le paiement de ${formatMRU(p.amount_mru)} de ${p.subscriptions?.full_name || 'ce client'} ?`)) return;
    setBusyId(p.id);
    try {
      await validatePayment(p.id);
      toast.success(tr("Paiement validé — le dossier passe à l’étape suivante"));
      reload();
    } catch (e) {
      toast.error(e.message || 'Validation impossible');
    } finally {
      setBusyId(null);
    }
  };

  const onReject = async () => {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    try {
      await rejectPayment(rejecting.id, reason);
      toast.success(tr("Paiement rejeté"));
      setRejecting(null);
      setReason('');
      reload();
    } catch (e) {
      toast.error(e.message || 'Rejet impossible');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title={tr("Paiements")}
        subtitle={tr("Justificatifs de paiement envoyés depuis l'application mobile.")}
        actions={
            <button type="button" className="btn-secondary inline-flex items-center gap-1" disabled={filtered.length === 0} onClick={() => exportCsv('paiements', EXPORT_COLUMNS, filtered)}>
              <ArrowDownTrayIcon className="h-4 w-4" /> {tr('Exporter')} ({filtered.length})
            </button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={tr("À valider")} value={stats.pending} icon={ClockIcon} accent="accent" />
        <StatCard label={tr("Montant validé")} value={formatMRU(stats.validatedAmount)} icon={BanknotesIcon} accent="success" />
        <StatCard label={tr("Rejetés")} value={stats.rejected} icon={XCircleIcon} accent="danger" />
      </div>

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SearchInput value={filters.q} onChange={(q) => setFilters((p) => ({ ...p, q }))} placeholder={tr("Client, code client, téléphone…")} />
          <Select
            label={tr("Statut")}
            value={filters.status}
            onChange={(status) => setFilters((p) => ({ ...p, status }))}
            options={[['', 'Tous'], ...Object.entries(PAYMENT_STATUS).map(([k, v]) => [k, v.label])]}
          />
          <Select
            label={tr("Objet")}
            value={filters.ref}
            onChange={(ref) => setFilters((p) => ({ ...p, ref }))}
            options={[['', 'Tous'], ...Object.entries(PAYMENT_REFERENCE_LABELS)]}
          />
        </div>
      </Card>

      {loading && <Spinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && (
        <Card padded={false}>
          {filtered.length === 0 ? (
            <EmptyState text={tr("Aucun paiement ne correspond aux filtres.")} />
          ) : (
            <Table
              head={
                <>
                  <Th>{tr("Client")}</Th>
                  <Th>{tr("Objet")}</Th>
                  <Th className="text-right">{tr("Montant")}</Th>
                  <Th>{tr("Méthode")}</Th>
                  <Th>{tr("Déposé le")}</Th>
                  <Th>{tr("Statut")}</Th>
                  <Th className="text-right">{tr("Actions")}</Th>
                </>
              }
            >
              {filtered.map((p) => {
                const st = PAYMENT_STATUS[p.status] || { label: p.status, tone: 'neutral' };
                const pending = p.status === 'en_attente_validation';
                return (
                  <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <Td>
                      <div className="font-medium text-gray-900 dark:text-white">{p.subscriptions?.full_name || '-'}</div>
                      <div className="text-xs text-gray-400">{p.subscriptions?.code_client}</div>
                    </Td>
                    <Td>
                      <Link className="text-primary-600 hover:underline dark:text-primary-400" to={referenceLink(p)}>
                        {tr(PAYMENT_REFERENCE_LABELS[p.reference_type] || 'Abonnement')}
                      </Link>
                    </Td>
                    <Td className="text-right tabular-nums">{formatMRU(p.amount_mru)}</Td>
                    <Td>{tr(PAYMENT_METHOD_LABELS[p.method] || p.method)}</Td>
                    <Td>{formatDate(p.created_at, true)}</Td>
                    <Td>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      {p.rejection_reason && <div className="mt-1 max-w-[14rem] truncate text-xs text-gray-400" title={p.rejection_reason}>{p.rejection_reason}</div>}
                    </Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-2">
                        <button type="button" className="btn-secondary !px-3 !py-1 text-xs" onClick={() => openProof(p)}>
                          {tr("Justificatif")}
                        </button>
                        {pending && (
                          <>
                            <button type="button" disabled={busyId === p.id} className="btn-danger !px-3 !py-1 text-xs" onClick={() => setRejecting(p)}>
                              {tr("Rejeter")}
                            </button>
                            <button type="button" disabled={busyId === p.id} className="btn-primary !px-3 !py-1 text-xs" onClick={() => onValidate(p)}>
                              {tr("Valider")}
                            </button>
                          </>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(rejecting)}
        title={tr("Rejeter le paiement")}
        onClose={() => setRejecting(null)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setRejecting(null)}>{tr("Fermer")}</button>
            <button type="button" className="btn-danger" disabled={!reason.trim() || busyId} onClick={onReject}>{tr("Rejeter")}</button>
          </>
        }
      >
        <p className="mb-3">
          Le motif est enregistré avec le paiement de {rejecting?.subscriptions?.full_name || 'ce client'} et reste consultable ici.
        </p>
        <label className="form-label" htmlFor="reject-reason">{tr("Motif du rejet")}</label>
        <textarea id="reject-reason" rows={3} className="form-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("Ex. : montant incorrect, justificatif illisible…")} />
      </Modal>
    </div>
  );
};

export default Paiements;

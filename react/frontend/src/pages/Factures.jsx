import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { BanknotesIcon, ClockIcon, DocumentTextIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { listFactures, markFacturePaid, cancelFacture } from '../services/backofficeService';
import {
  Badge, Card, EmptyState, ErrorState, Modal, PageHeader, SearchInput, Select, Spinner, StatCard, Table, Td, Th, useAsync,
} from '../components/ui';
import { FACTURE_STATUS, FACTURE_TYPE_LABELS, formatDate, formatMRU } from '../utils/format';
import { useLiveReload } from '../services/realtimeService';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { exportCsv } from '../utils/exportCsv';
import { tr } from '../i18n/tr';

const EXPORT_COLUMNS = [
  ['code_facture', 'N° facture'],
  ['subscriptions.code_client', 'Code client'],
  ['subscriptions.full_name', 'Client'],
  ['facture_type', 'Type', (f) => FACTURE_TYPE_LABELS[f.facture_type] || f.facture_type],
  ['montant_total', 'Montant (MRU)'],
  ['status', 'Statut', (f) => FACTURE_STATUS[f.status]?.label || f.status],
  ['date_emission', 'Émise le'],
  ['date_echeance', 'Échéance'],
  ['date_paiement', 'Payée le'],
];

const Factures = () => {
  const { data, loading, error, reload } = useAsync(listFactures, []);
  useLiveReload(['factures'], () => reload({ silent: true }));
  const [filters, setFilters] = useState({ status: '', type: '', q: '' });
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  const factures = useMemo(() => data ?? [], [data]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return factures.filter((f) => {
      if (filters.status && f.status !== filters.status) return false;
      if (filters.type && f.facture_type !== filters.type) return false;
      if (!q) return true;
      return [f.code_facture, f.subscriptions?.full_name, f.subscriptions?.code_client, f.subscriptions?.phone1]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [factures, filters]);

  const totals = useMemo(() => {
    const sum = (list) => list.reduce((acc, f) => acc + (Number(f.montant_total) || 0), 0);
    const pending = factures.filter((f) => f.status === 'en_attente');
    const paid = factures.filter((f) => f.status === 'payee');
    return { count: factures.length, pending: sum(pending), pendingCount: pending.length, paid: sum(paid), paidCount: paid.length };
  }, [factures]);

  const runAction = async (action, success) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      setSelected(null);
      reload();
    } catch (e) {
      toast.error(e.message || 'Action impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={tr("Factures")}
        subtitle={tr("Factures d'installation, de services et mensuelles émises aux clients.")}
        actions={
            <button type="button" className="btn-secondary inline-flex items-center gap-1" disabled={filtered.length === 0} onClick={() => exportCsv('factures', EXPORT_COLUMNS, filtered)}>
              <ArrowDownTrayIcon className="h-4 w-4" /> {tr('Exporter')} ({filtered.length})
            </button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={tr("Factures émises")} value={totals.count} icon={DocumentTextIcon} />
        <StatCard label={tr("En attente")} value={formatMRU(totals.pending)} hint={`${totals.pendingCount} facture(s)`} icon={ClockIcon} accent="accent" />
        <StatCard label={tr("Encaissé")} value={formatMRU(totals.paid)} hint={`${totals.paidCount} facture(s)`} icon={BanknotesIcon} accent="success" />
      </div>

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SearchInput value={filters.q} onChange={(q) => setFilters((p) => ({ ...p, q }))} placeholder={tr("N° facture, client, code client…")} />
          <Select
            label={tr("Statut")}
            value={filters.status}
            onChange={(status) => setFilters((p) => ({ ...p, status }))}
            options={[['', 'Tous'], ...Object.entries(FACTURE_STATUS).map(([k, v]) => [k, v.label])]}
          />
          <Select
            label={tr("Type")}
            value={filters.type}
            onChange={(type) => setFilters((p) => ({ ...p, type }))}
            options={[['', 'Tous'], ...Object.entries(FACTURE_TYPE_LABELS)]}
          />
        </div>
      </Card>

      {loading && <Spinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && (
        <Card padded={false}>
          {filtered.length === 0 ? (
            <EmptyState text={tr("Aucune facture ne correspond aux filtres.")} />
          ) : (
            <Table
              head={
                <>
                  <Th>{tr("N° facture")}</Th>
                  <Th>{tr("Client")}</Th>
                  <Th>{tr("Type")}</Th>
                  <Th className="text-right">{tr("Montant")}</Th>
                  <Th>{tr("Émise le")}</Th>
                  <Th>{tr("Échéance")}</Th>
                  <Th>{tr("Statut")}</Th>
                  <Th />
                </>
              }
            >
              {filtered.map((f) => {
                const st = FACTURE_STATUS[f.status] || { label: f.status, tone: 'neutral' };
                return (
                  <tr key={f.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <Td className="font-medium text-gray-900 dark:text-white">{f.code_facture || f.id.slice(0, 8)}</Td>
                    <Td>
                      <div>{f.subscriptions?.full_name || '-'}</div>
                      <div className="text-xs text-gray-400">{f.subscriptions?.code_client}</div>
                    </Td>
                    <Td>{tr(FACTURE_TYPE_LABELS[f.facture_type] || f.facture_type)}</Td>
                    <Td className="text-right tabular-nums">{formatMRU(f.montant_total)}</Td>
                    <Td>{formatDate(f.date_emission)}</Td>
                    <Td>{formatDate(f.date_echeance)}</Td>
                    <Td><Badge tone={st.tone}>{st.label}</Badge></Td>
                    <Td className="text-right">
                      <button type="button" className="font-medium text-primary-600 hover:text-primary-800 dark:text-primary-400" onClick={() => setSelected(f)}>
                        {tr("Détails")}
                      </button>
                    </Td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(selected)}
        title={`Facture ${selected?.code_facture || ''}`}
        onClose={() => setSelected(null)}
        footer={
          selected && (
            <>
              {selected.pdf_url && (
                <a className="btn-secondary" href={selected.pdf_url} target="_blank" rel="noreferrer">
                  {tr("PDF")}
                </a>
              )}
              {selected.status === 'en_attente' && (
                <>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={busy}
                    onClick={() => window.confirm(tr("Annuler cette facture ?")) && runAction(() => cancelFacture(selected.id), 'Facture annulée')}
                  >
                    {tr("Annuler la facture")}
                  </button>
                  <button
                    type="button"
                    className="btn-primary inline-flex items-center gap-1"
                    disabled={busy}
                    onClick={() => runAction(() => markFacturePaid(selected.id), 'Facture marquée comme payée')}
                  >
                    <CheckCircleIcon className="h-4 w-4" /> {tr("Marquer payée")}
                  </button>
                </>
              )}
            </>
          )
        }
      >
        {selected && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <dt className="text-gray-500">{tr("Client")}</dt>
            <dd>{selected.subscriptions?.full_name || '-'} ({selected.subscriptions?.code_client || '-'})</dd>
            <dt className="text-gray-500">{tr("Téléphone")}</dt>
            <dd>{selected.subscriptions?.phone1 || '-'}</dd>
            <dt className="text-gray-500">{tr("Offre")}</dt>
            <dd>{selected.subscriptions?.package || '-'}</dd>
            <dt className="text-gray-500">{tr("Type")}</dt>
            <dd>{FACTURE_TYPE_LABELS[selected.facture_type] || selected.facture_type}</dd>
            {selected.periode_debut && (
              <>
                <dt className="text-gray-500">{tr("Période")}</dt>
                <dd>{formatDate(selected.periode_debut)} → {formatDate(selected.periode_fin)}</dd>
              </>
            )}
            <dt className="text-gray-500">{tr("Base")}</dt>
            <dd className="tabular-nums">{formatMRU(selected.montant_base)}</dd>
            {Number(selected.montant_ip_publique) > 0 && (<><dt className="text-gray-500">{tr("IP publique")}</dt><dd className="tabular-nums">{formatMRU(selected.montant_ip_publique)}</dd></>)}
            {Number(selected.montant_voip) > 0 && (<><dt className="text-gray-500">{tr("VoIP")}</dt><dd className="tabular-nums">{formatMRU(selected.montant_voip)}</dd></>)}
            {Number(selected.montant_autres) > 0 && (<><dt className="text-gray-500">{tr("Autres")}</dt><dd className="tabular-nums">{formatMRU(selected.montant_autres)}</dd></>)}
            <dt className="font-semibold">{tr("Total")}</dt>
            <dd className="font-semibold tabular-nums">{formatMRU(selected.montant_total)}</dd>
            <dt className="text-gray-500">{tr("Payée le")}</dt>
            <dd>{formatDate(selected.date_paiement, true)}</dd>
            {selected.notes && (<><dt className="text-gray-500">{tr("Notes")}</dt><dd>{selected.notes}</dd></>)}
          </dl>
        )}
      </Modal>
    </div>
  );
};

export default Factures;

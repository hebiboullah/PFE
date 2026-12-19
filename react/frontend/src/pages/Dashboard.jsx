import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS, ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  BanknotesIcon, ClockIcon, ExclamationTriangleIcon, SignalIcon, WifiIcon,
} from '@heroicons/react/24/outline';
import { getDashboardData } from '../services/backofficeService';
import { getStatusMeta, SUBSCRIPTION_STATUS_ORDER } from '../constants/subscriptions';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Spinner, StatCard, useAsync } from '../components/ui';
import { formatDate, formatMRU, lastMonths, monthKey, PAYMENT_STATUS } from '../utils/format';
import { useLiveReload } from '../services/realtimeService';
import { tr } from '../i18n/tr';

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);

const BRAND = { blue: '#005BAA', orange: '#F28C00', green: '#059669', gray: '#9CA3AF', red: '#DC2626' };
const STATUS_COLORS = [BRAND.orange, BRAND.blue, BRAND.green, BRAND.gray];
const BADGE_TONE = { 'badge-warning': 'warning', 'badge-info': 'info', 'badge-success': 'success', 'badge-danger': 'danger' };

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } },
};

const Dashboard = () => {
  const { data, loading, error, reload } = useAsync(getDashboardData, []);
  useLiveReload(['subscriptions', 'payments', 'factures', 'incidents', 'service_requests', 'speed_change_requests'], () => reload({ silent: true }));

  const view = useMemo(() => {
    if (!data) return null;
    const { subscriptions, serviceRequests, speedChanges, incidents, payments, factures } = data;
    const months = lastMonths(6);
    const countBy = (list, field) => months.map((m) => list.filter((x) => monthKey(x[field]) === m.key).length);

    const byStatus = SUBSCRIPTION_STATUS_ORDER.map((s) => subscriptions.filter((x) => x.status === s).length);
    const revenue = months.map((m) =>
      payments
        .filter((p) => p.status === 'payee' && monthKey(p.validated_at || p.created_at) === m.key)
        .reduce((a, p) => a + (Number(p.amount_mru) || 0), 0)
    );

    return {
      kpis: {
        active: subscriptions.filter((s) => s.status === 'active').length,
        total: subscriptions.length,
        pendingSubs: subscriptions.filter((s) => s.status === 'en_cours_de_traitement').length,
        enRoute: subscriptions.filter((s) => s.status === 'equipe_en_route').length,
        paymentsToValidate: payments.filter((p) => p.status === 'en_attente_validation').length,
        openIncidents: incidents.filter((i) => i.status === 'ouvert' || i.status === 'en_cours').length,
        highIncidents: incidents.filter((i) => (i.status === 'ouvert' || i.status === 'en_cours') && i.priority === 'haute').length,
        pendingServices:
          serviceRequests.filter((r) => r.status === 'en_attente' || r.status === 'en_cours').length +
          speedChanges.filter((r) => r.status === 'en_attente' || r.status === 'en_cours').length,
        unpaid: factures.filter((f) => f.status === 'en_attente').reduce((a, f) => a + (Number(f.montant_total) || 0), 0),
        revenueMonth: revenue[revenue.length - 1],
      },
      labels: months.map((m) => m.label),
      subsByMonth: countBy(subscriptions, 'created_at'),
      incidentsByMonth: countBy(incidents, 'created_at'),
      byStatus,
      revenue,
      recentSubs: subscriptions.slice(0, 6),
      recentPayments: payments.slice(0, 6),
    };
  }, [data]);

  if (loading) return <Spinner label={tr("Chargement du tableau de bord…")} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { kpis } = view;

  return (
    <div>
      <PageHeader
        title={tr("Tableau de bord")}
        subtitle={`Activité FTTH en temps réel · mis à jour le ${formatDate(new Date(), true)}`}
        actions={<button type="button" className="btn-secondary" onClick={reload}>{tr("Actualiser")}</button>}
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={tr("Abonnés actifs")} value={kpis.active} hint={`${kpis.total} abonnement(s) au total`} icon={WifiIcon} />
        <StatCard
          label={tr("Dossiers à traiter")}
          value={kpis.pendingSubs + kpis.enRoute + kpis.pendingServices}
          hint={`${kpis.pendingSubs} en attente paiement · ${kpis.enRoute} équipe en route · ${kpis.pendingServices} services`}
          icon={ClockIcon}
          accent="accent"
        />
        <StatCard
          label={tr("Dérangements ouverts")}
          value={kpis.openIncidents}
          hint={kpis.highIncidents ? `${kpis.highIncidents} priorité haute` : 'Aucun en priorité haute'}
          icon={ExclamationTriangleIcon}
          accent="danger"
        />
        <StatCard
          label={tr("Encaissé ce mois")}
          value={formatMRU(kpis.revenueMonth)}
          hint={`${kpis.paymentsToValidate} paiement(s) à valider · ${formatMRU(kpis.unpaid)} impayés`}
          icon={BanknotesIcon}
          accent="success"
        />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title={tr("Nouveaux abonnements (6 mois)")} className="lg:col-span-2">
          <div className="h-64">
            <Line
              options={chartOptions}
              data={{
                labels: view.labels,
                datasets: [
                  { label: 'Abonnements', data: view.subsByMonth, borderColor: BRAND.blue, backgroundColor: 'rgba(0,91,170,0.12)', fill: true, tension: 0.35 },
                  { label: 'Dérangements', data: view.incidentsByMonth, borderColor: BRAND.orange, backgroundColor: 'transparent', borderDash: [5, 4], tension: 0.35 },
                ],
              }}
            />
          </div>
          <div className="mt-3 flex gap-4 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-4 rounded" style={{ background: BRAND.blue }} /> {tr("Abonnements")}</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-4 rounded" style={{ background: BRAND.orange }} /> {tr("Dérangements")}</span>
          </div>
        </Card>

        <Card title={tr("Abonnements par statut")}>
          {kpis.total === 0 ? (
            <EmptyState title={tr("Aucun abonnement")} />
          ) : (
            <>
              <div className="mx-auto h-48 max-w-[12rem]">
                <Doughnut
                  options={{ responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { display: false } } }}
                  data={{
                    labels: SUBSCRIPTION_STATUS_ORDER.map((s) => getStatusMeta(s).label),
                    datasets: [{ data: view.byStatus, backgroundColor: STATUS_COLORS, borderWidth: 0 }],
                  }}
                />
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {SUBSCRIPTION_STATUS_ORDER.map((s, i) => (
                  <li key={s} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[i] }} />
                      {tr(getStatusMeta(s).label)}
                    </span>
                    <span className="font-semibold tabular-nums">{view.byStatus[i]}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="mb-6">
        <Card title={tr("Paiements validés par mois (MRU)")}>
          <div className="h-56">
            <Bar
              options={chartOptions}
              data={{ labels: view.labels, datasets: [{ label: 'MRU', data: view.revenue, backgroundColor: BRAND.blue, borderRadius: 6, maxBarThickness: 42 }] }}
            />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title={tr("Derniers abonnements")} actions={<Link to="/demandes" className="text-sm font-medium text-primary-600 hover:underline">{tr("Tout voir")}</Link>} padded={false}>
          {view.recentSubs.length === 0 ? <EmptyState /> : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {view.recentSubs.map((s) => {
                const meta = getStatusMeta(s.status);
                return (
                  <li key={s.id}>
                    <Link to={`/demandes/${s.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{s.full_name}</p>
                        <p className="text-xs text-gray-500">{s.package} · {formatDate(s.created_at)}</p>
                      </div>
                      <Badge tone={BADGE_TONE[meta.badgeClass] || 'neutral'}>{tr(meta.label)}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title={tr("Derniers paiements")} actions={<Link to="/paiements" className="text-sm font-medium text-primary-600 hover:underline">{tr("Tout voir")}</Link>} padded={false}>
          {view.recentPayments.length === 0 ? <EmptyState /> : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {view.recentPayments.map((p) => {
                const st = PAYMENT_STATUS[p.status] || { label: p.status, tone: 'neutral' };
                return (
                  <li key={p.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{p.subscriptions?.full_name || '-'}</p>
                      <p className="text-xs text-gray-500">{formatMRU(p.amount_mru)} · {formatDate(p.created_at)}</p>
                    </div>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-6 flex items-center gap-1 text-xs text-gray-400">
        <SignalIcon className="h-3.5 w-3.5" /> Données issues de Supabase. Les montants sont en ouguiyas (MRU).
      </p>
    </div>
  );
};

export default Dashboard;

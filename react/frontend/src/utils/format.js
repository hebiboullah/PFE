export const formatDate = (value, withTime = false) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(d);
};

export const formatMRU = (value) =>
  `${new Intl.NumberFormat('fr-FR').format(Number(value) || 0)} MRU`;

/** Lit une valeur imbriquée ("subscriptions.full_name"). */
export const pick = (obj, path) =>
  path.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), obj);

export const FACTURE_TYPE_LABELS = {
  installation: 'Installation',
  transfert_ligne: 'Transfert de ligne',
  achat_modem: 'Achat modem',
  mensuel: 'Mensuelle',
};

export const FACTURE_STATUS = {
  en_attente: { label: 'En attente', tone: 'warning' },
  payee: { label: 'Payée', tone: 'success' },
  annulee: { label: 'Annulée', tone: 'neutral' },
};

export const PAYMENT_STATUS = {
  en_attente_validation: { label: 'À valider', tone: 'warning' },
  payee: { label: 'Validé', tone: 'success' },
  rejetee: { label: 'Rejeté', tone: 'danger' },
};

export const PAYMENT_METHOD_LABELS = {
  transfert: 'Virement',
  mobile_money: 'Mobile money',
  cash: 'Espèces',
  autre: 'Autre',
};

export const PAYMENT_REFERENCE_LABELS = {
  subscription: 'Abonnement',
  service_request: 'Service',
  speed_change: 'Changement de débit',
  facture: 'Facture',
};

export const ROLE_LABELS = {
  admin: 'Administrateur',
  staff: 'Personnel',
  client: 'Client',
};

/** Liste des 6 derniers mois : [{ key: '2026-06', label: 'juin' }, ...] */
export const lastMonths = (n = 6) => {
  const out = [];
  const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i -= 1) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push({
      key: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`,
      label: new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(m),
    });
  }
  return out;
};

export const monthKey = (value) => (value ? String(value).slice(0, 7) : null);

export const REQUEST_STATUS = {
  en_attente: { label: 'En attente', tone: 'warning' },
  en_cours: { label: 'En cours', tone: 'info' },
  termine: { label: 'Terminé', tone: 'success' },
  annule: { label: 'Annulé', tone: 'neutral' },
};

export const INCIDENT_STATUS = {
  ouvert: { label: 'Ouvert', tone: 'danger' },
  en_cours: { label: 'En cours', tone: 'info' },
  resolu: { label: 'Résolu', tone: 'success' },
  ferme: { label: 'Fermé', tone: 'neutral' },
};

export const INCIDENT_PRIORITY = {
  basse: { label: 'Basse', tone: 'neutral' },
  moyenne: { label: 'Moyenne', tone: 'warning' },
  haute: { label: 'Haute', tone: 'danger' },
};

export const statusMeta = (map, value) => map[value] || { label: value || '-', tone: 'neutral' };

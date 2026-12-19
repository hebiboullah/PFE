export const SUBSCRIPTION_STATUS = {
  EN_COURS_DE_TRAITEMENT: 'en_cours_de_traitement',
  EQUIPE_EN_ROUTE: 'equipe_en_route',
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

export const SUBSCRIPTION_STATUS_ORDER = [
  SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT,
  SUBSCRIPTION_STATUS.EQUIPE_EN_ROUTE,
  SUBSCRIPTION_STATUS.ACTIVE,
  SUBSCRIPTION_STATUS.INACTIVE,
];

export const getStatusMeta = (status) => {
  switch (status) {
    case SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT:
      return { label: 'En attente paiement', badgeClass: 'badge-warning' };
    case SUBSCRIPTION_STATUS.EQUIPE_EN_ROUTE:
      return { label: 'Équipe en route', badgeClass: 'badge-info' };
    case SUBSCRIPTION_STATUS.ACTIVE:
      return { label: 'Active', badgeClass: 'badge-success' };
    case SUBSCRIPTION_STATUS.INACTIVE:
      return { label: 'Inactive', badgeClass: 'badge-danger' };
    default:
      return { label: status ?? '-', badgeClass: 'badge-info' };
  }
};

// Flutter pricing logic parity (DemandesController.getPricingInfo)
export const getPackageMeta = (packageName) => {
  const installationFee = 1000;

  if (!packageName) {
    return { label: '-', speedLabel: '-', monthlyPrice: 0, installationFee };
  }

  // Keep same fuzzy matching as Flutter: contains '100'/'200'/'500'
  if (String(packageName).includes('100')) {
    return { label: packageName, speedLabel: '100 Mbps', monthlyPrice: 1500, installationFee };
  }

  if (String(packageName).includes('200')) {
    return { label: packageName, speedLabel: '200 Mbps', monthlyPrice: 2500, installationFee };
  }

  if (String(packageName).includes('500')) {
    return { label: packageName, speedLabel: '500 Mbps', monthlyPrice: 4000, installationFee };
  }

  return { label: packageName, speedLabel: '-', monthlyPrice: 0, installationFee };
};

export const isValidSubscriptionStatus = (status) => {
  return Object.values(SUBSCRIPTION_STATUS).includes(status);
};

// Backoffice actions aligned with the enum flow:
// en_cours_de_traitement -> equipe_en_route -> active -> inactive
export const getApproveTargetStatus = (currentStatus) => {
  if (currentStatus === SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT) return SUBSCRIPTION_STATUS.EQUIPE_EN_ROUTE;
  if (currentStatus === SUBSCRIPTION_STATUS.EQUIPE_EN_ROUTE) return SUBSCRIPTION_STATUS.ACTIVE;
  return null;
};

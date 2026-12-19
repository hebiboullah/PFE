import { supabase } from '../supabaseClient';

/**
 * Accès aux données du backoffice (factures, paiements, utilisateurs,
 * statistiques, rapports). Toutes les requêtes passent par Supabase et sont
 * protégées côté base par les règles RLS « staff/admin ».
 */

const client = () => {
  if (!supabase) throw new Error('Supabase non configuré (voir react/frontend/.env)');
  return supabase;
};

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data ?? [];
};

const SUB_FIELDS = 'full_name, phone1, code_client, package';

// ---------------------------------------------------------------------------
// Factures
// ---------------------------------------------------------------------------
export const listFactures = async () =>
  unwrap(
    await client()
      .from('factures')
      .select(
        `id, code_facture, facture_type, status, montant_base, montant_ip_publique, montant_voip,
         montant_autres, montant_total, date_emission, date_echeance, date_paiement,
         periode_debut, periode_fin, details, notes, pdf_url, subscription_id, user_id,
         subscriptions ( ${SUB_FIELDS} )`
      )
      .order('date_emission', { ascending: false })
  );

export const markFacturePaid = async (factureId) => {
  const { data, error } = await client().rpc('mark_facture_paid', {
    p_facture_id: factureId,
    p_user_id: null,
  });
  if (error) throw error;
  if (data === false) throw new Error('Facture déjà réglée ou annulée');
  return data;
};

export const cancelFacture = async (factureId) =>
  unwrap(
    await client()
      .from('factures')
      .update({ status: 'annulee' })
      .eq('id', factureId)
      .eq('status', 'en_attente')
      .select('id')
  );

// ---------------------------------------------------------------------------
// Paiements
// ---------------------------------------------------------------------------
export const listPayments = async () =>
  unwrap(
    await client()
      .from('payments')
      .select(
        `id, subscription_id, user_id, amount_mru, method, status, proof_url, rejection_reason,
         created_at, validated_at, reference_type, reference_id,
         subscriptions ( ${SUB_FIELDS} )`
      )
      .order('created_at', { ascending: false })
  );

export const validatePayment = async (paymentId) => {
  const { data, error } = await client().rpc('backoffice_validate_payment', { p_payment_id: paymentId });
  if (error) throw error;
  return data;
};

export const rejectPayment = async (paymentId, reason) => {
  const { data, error } = await client().rpc('backoffice_reject_payment', {
    p_payment_id: paymentId,
    p_reason: reason ?? null,
  });
  if (error) throw error;
  return data;
};

/** Les justificatifs peuvent être une URL complète ou un chemin dans le bucket. */
export const resolveProofUrl = async (proofUrl) => {
  if (!proofUrl) return null;
  if (/^https?:\/\//i.test(proofUrl)) return proofUrl;
  const { data, error } = await client()
    .storage.from('subscription-documents')
    .createSignedUrl(proofUrl, 60 * 10);
  if (error) throw error;
  return data?.signedUrl ?? null;
};

// ---------------------------------------------------------------------------
// Utilisateurs (admin)
// ---------------------------------------------------------------------------
export const listUsers = async () => unwrap(await client().rpc('admin_list_users'));

export const setUserRole = async (userId, role) => {
  const { data, error } = await client().rpc('admin_set_user_role', { p_user_id: userId, p_role: role });
  if (error) throw error;
  return data;
};

// ---------------------------------------------------------------------------
// Statistiques et rapports
// ---------------------------------------------------------------------------
const since = (months) => {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

export const getDashboardData = async () => {
  const c = client();
  const [subs, services, speeds, incidents, payments, factures] = await Promise.all([
    c.from('subscriptions').select('id, full_name, package, status, code_client, created_at').order('created_at', { ascending: false }),
    c.from('service_requests').select('id, request_type, status, created_at'),
    c.from('speed_change_requests').select('id, change_type, status, created_at'),
    c.from('incidents').select('id, status, priority, created_at'),
    c.from('payments').select(`id, amount_mru, status, method, created_at, validated_at, subscriptions ( full_name )`).order('created_at', { ascending: false }),
    c.from('factures').select('id, status, montant_total, date_emission, date_paiement'),
  ]);

  return {
    subscriptions: unwrap(subs),
    serviceRequests: unwrap(services),
    speedChanges: unwrap(speeds),
    incidents: unwrap(incidents),
    payments: unwrap(payments),
    factures: unwrap(factures),
  };
};

/** Jeux de données exportables depuis la page Rapports. */
export const REPORTS = {
  abonnements: {
    label: 'Abonnements',
    fetch: async (from) =>
      unwrap(
        await client()
          .from('subscriptions')
          .select('code_client, full_name, phone1, package, status, address, created_at')
          .gte('created_at', from)
          .order('created_at', { ascending: false })
      ),
    columns: [
      ['code_client', 'Code client'],
      ['full_name', 'Client'],
      ['phone1', 'Téléphone'],
      ['package', 'Offre'],
      ['status', 'Statut'],
      ['address', 'Adresse'],
      ['created_at', 'Date'],
    ],
  },
  factures: {
    label: 'Factures',
    fetch: async (from) =>
      unwrap(
        await client()
          .from('factures')
          .select(`code_facture, facture_type, status, montant_total, date_emission, date_paiement, subscriptions ( full_name, code_client )`)
          .gte('date_emission', from)
          .order('date_emission', { ascending: false })
      ),
    columns: [
      ['code_facture', 'N° facture'],
      ['subscriptions.code_client', 'Code client'],
      ['subscriptions.full_name', 'Client'],
      ['facture_type', 'Type'],
      ['status', 'Statut'],
      ['montant_total', 'Montant (MRU)'],
      ['date_emission', 'Émise le'],
      ['date_paiement', 'Payée le'],
    ],
  },
  paiements: {
    label: 'Paiements',
    fetch: async (from) =>
      unwrap(
        await client()
          .from('payments')
          .select(`amount_mru, method, status, reference_type, created_at, validated_at, subscriptions ( full_name, code_client )`)
          .gte('created_at', from)
          .order('created_at', { ascending: false })
      ),
    columns: [
      ['subscriptions.code_client', 'Code client'],
      ['subscriptions.full_name', 'Client'],
      ['amount_mru', 'Montant (MRU)'],
      ['method', 'Méthode'],
      ['reference_type', 'Objet'],
      ['status', 'Statut'],
      ['created_at', 'Déposé le'],
      ['validated_at', 'Traité le'],
    ],
  },
  incidents: {
    label: 'Dérangements',
    fetch: async (from) =>
      unwrap(
        await client()
          .from('incidents')
          .select(`code_incident, category, priority, status, title, created_at, resolved_at, subscriptions ( full_name, code_client )`)
          .gte('created_at', from)
          .order('created_at', { ascending: false })
      ),
    columns: [
      ['code_incident', 'N° incident'],
      ['subscriptions.code_client', 'Code client'],
      ['subscriptions.full_name', 'Client'],
      ['category', 'Catégorie'],
      ['priority', 'Priorité'],
      ['status', 'Statut'],
      ['created_at', 'Signalé le'],
      ['resolved_at', 'Résolu le'],
    ],
  },
};

export const periodStart = since;

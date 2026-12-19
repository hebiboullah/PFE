import { supabase } from '../supabaseClient';

/**
 * Notifications du backoffice, calculées à partir des données réelles des
 * 14 derniers jours : nouveaux abonnements, paiements à valider, dérangements,
 * demandes de services et de changement de débit.
 * L'état « lu » est conservé localement (par navigateur et par utilisateur).
 */

const WINDOW_DAYS = 14;
const storageKey = (userId) => `ftth.notifications.read.${userId || 'anon'}`;

export const getReadIds = (userId) => {
  try {
    return new Set(JSON.parse(localStorage.getItem(storageKey(userId)) || '[]'));
  } catch {
    return new Set();
  }
};

export const saveReadIds = (userId, ids) => {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify([...ids].slice(-500)));
  } catch {
    // stockage indisponible : on ignore
  }
};

export const fetchNotifications = async () => {
  if (!supabase) return [];
  const from = new Date(Date.now() - WINDOW_DAYS * 864e5).toISOString();

  const [subs, pays, incs, svcs, speeds] = await Promise.all([
    supabase.from('subscriptions').select('id, full_name, package, created_at').gte('created_at', from),
    supabase.from('payments').select('id, amount_mru, created_at, subscriptions ( full_name )').eq('status', 'en_attente_validation').gte('created_at', from),
    supabase.from('incidents').select('id, title, priority, created_at, subscriptions ( full_name )').in('status', ['ouvert', 'en_cours']).gte('created_at', from),
    supabase.from('service_requests').select('id, request_type, created_at, subscriptions ( full_name )').eq('status', 'en_attente').gte('created_at', from),
    supabase.from('speed_change_requests').select('id, new_package, created_at, subscriptions ( full_name )').eq('status', 'en_attente').gte('created_at', from),
  ]);

  const list = [
    ...(subs.data || []).map((s) => ({
      id: `sub:${s.id}`, type: 'demande', date: s.created_at, link: `/demandes/${s.id}`,
      title: 'Nouvel abonnement', message: `${s.full_name} — ${s.package}`,
    })),
    ...(pays.data || []).map((p) => ({
      id: `pay:${p.id}`, type: 'paiement', date: p.created_at, link: '/paiements',
      title: 'Paiement à valider', message: `${p.subscriptions?.full_name || 'Client'} — ${p.amount_mru} MRU`,
    })),
    ...(incs.data || []).map((i) => ({
      id: `inc:${i.id}`, type: 'incident', date: i.created_at, link: `/incidents/${i.id}`,
      title: i.priority === 'haute' ? 'Dérangement urgent' : 'Dérangement signalé',
      message: `${i.subscriptions?.full_name || 'Client'} — ${i.title || 'sans titre'}`,
    })),
    ...(svcs.data || []).map((r) => ({
      id: `svc:${r.id}`, type: 'service', date: r.created_at, link: `/services/${r.id}`,
      title: 'Demande de service', message: `${r.subscriptions?.full_name || 'Client'} — ${r.request_type}`,
    })),
    ...(speeds.data || []).map((r) => ({
      id: `spd:${r.id}`, type: 'service', date: r.created_at, link: `/speed-changes/${r.id}`,
      title: 'Changement de débit', message: `${r.subscriptions?.full_name || 'Client'} — vers ${r.new_package}`,
    })),
  ];

  return list.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 40);
};

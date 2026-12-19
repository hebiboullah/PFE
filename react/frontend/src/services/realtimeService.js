import { useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';

/**
 * Temps réel : un seul canal Supabase pour tout le backoffice. Chaque
 * changement (insertion, mise à jour, suppression) sur une table suivie
 * déclenche l'événement navigateur « ftth:data-changed » avec le nom de la
 * table. Les pages abonnées se rechargent (avec un petit délai pour
 * regrouper les rafales de changements).
 */

export const LIVE_TABLES = ['subscriptions', 'payments', 'factures', 'incidents', 'service_requests', 'speed_change_requests'];
const EVENT = 'ftth:data-changed';

let channel = null;
let users = 0;

export const startRealtime = () => {
  users += 1;
  if (channel || !supabase) return;
  channel = supabase.channel('backoffice-live');
  LIVE_TABLES.forEach((table) => {
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
      window.dispatchEvent(new CustomEvent(EVENT, { detail: { table } }));
    });
  });
  channel.subscribe();
};

export const stopRealtime = () => {
  users = Math.max(0, users - 1);
  if (users === 0 && channel && supabase) {
    supabase.removeChannel(channel);
    channel = null;
  }
};

/**
 * Recharge automatiquement quand une des tables change.
 * @param {string[]} tables tables à surveiller
 * @param {() => void} reload fonction de rechargement de la page
 */
export const useLiveReload = (tables, reload, delayMs = 800) => {
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  const key = tables.join(',');

  useEffect(() => {
    let timer = null;
    const watched = new Set(key.split(','));
    const onChange = (e) => {
      if (!watched.has(e.detail?.table)) return;
      clearTimeout(timer);
      timer = setTimeout(() => reloadRef.current?.(), delayMs);
    };
    window.addEventListener(EVENT, onChange);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(EVENT, onChange);
    };
  }, [key, delayMs]);
};

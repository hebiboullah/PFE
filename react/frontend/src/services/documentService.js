import { supabase } from '../supabaseClient';

/**
 * Documents clients (pièces d'identité, factures, justificatifs de paiement,
 * photos d'incident) stockés dans Supabase Storage.
 *
 * Le bucket `subscription-documents` est privé (migration 035) : les
 * adresses enregistrées en base ne s'ouvrent plus directement. On en
 * extrait le chemin du fichier, puis on demande une URL signée temporaire,
 * que seuls le propriétaire et le personnel peuvent obtenir.
 */

export const DEFAULT_BUCKET = 'subscription-documents';
const SIGNED_URL_TTL = 60 * 10; // 10 minutes

/**
 * Accepte une URL Supabase (publique ou signée) ou un simple chemin, et
 * renvoie { bucket, path }. Renvoie null pour une URL externe.
 */
export const parseStorageRef = (value) => {
  if (!value) return null;
  const raw = String(value).trim();

  const match = raw.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/?#]+)\/([^?#]+)/);
  if (match) {
    return { bucket: match[1], path: decodeURIComponent(match[2]) };
  }
  if (/^https?:\/\//i.test(raw)) return null; // lien externe : laissé tel quel
  return { bucket: DEFAULT_BUCKET, path: raw.replace(/^\/+/, '') };
};

/** URL ouvrable pour un document (signée si c'est un fichier Supabase). */
export const resolveDocumentUrl = async (value) => {
  if (!value) return null;
  const ref = parseStorageRef(value);
  if (!ref) return String(value);
  if (!supabase) throw new Error('Supabase non configuré');

  const { data, error } = await supabase.storage.from(ref.bucket).createSignedUrl(ref.path, SIGNED_URL_TTL);
  if (error) throw error;
  return data?.signedUrl ?? null;
};

export const isImagePath = (value) => /\.(jpe?g|png|webp|gif|heic)(\?|$)/i.test(String(value || ''));

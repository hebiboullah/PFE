import i18n from './i18n';
import ar from './ar-pages.json';

/**
 * Traduction des textes des pages : le texte français sert de clé.
 * En arabe, on renvoie la traduction si elle existe, sinon le français.
 * (Les menus et les écrans historiques utilisent toujours t('clé').)
 */
export const tr = (fr) => {
  if (!fr) return fr;
  const lang = (i18n.language || 'fr').slice(0, 2);
  if (lang !== 'ar') return fr;
  return ar[fr] || fr;
};

export default tr;

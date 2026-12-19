import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowTopRightOnSquareIcon, DocumentIcon } from '@heroicons/react/24/outline';
import { isImagePath, resolveDocumentUrl } from '../services/documentService';
import { tr } from '../i18n/tr';

/**
 * Lien vers un document client privé : l'URL signée est demandée au clic
 * (valable 10 minutes), jamais exposée dans la page à l'avance.
 */
export const DocumentLink = ({ value, label = 'Voir le document', className = '' }) => {
  const [busy, setBusy] = useState(false);
  if (!value) return <span className="text-sm text-gray-400">{tr("Aucun document")}</span>;

  const open = async () => {
    // Ouvre l'onglet tout de suite (sinon le navigateur bloque la fenêtre),
    // puis y charge l'URL signée.
    const win = window.open('', '_blank');
    if (win) win.opener = null;
    setBusy(true);
    try {
      const url = await resolveDocumentUrl(value);
      if (!url) throw new Error('Document introuvable');
      if (win) win.location.href = url;
      else window.open(url, '_blank', 'noopener');
    } catch (e) {
      if (win) win.close();
      toast.error(e.message || 'Document inaccessible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={open}
      disabled={busy}
      className={`inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline disabled:opacity-60 dark:text-primary-400 ${className}`}
    >
      <ArrowTopRightOnSquareIcon className="h-4 w-4" />
      {busy ? 'Ouverture…' : label}
    </button>
  );
};

/** Vignette d'un document image (chargée via URL signée), cliquable. */
export const DocumentPreview = ({ value, title }) => {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setFailed(false);
    if (!value) return undefined;
    resolveDocumentUrl(value)
      .then((u) => alive && setUrl(u))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [value]);

  return (
    <figure className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/40">
      <div className="flex h-40 items-center justify-center">
        {!value && <span className="text-sm text-gray-400">{tr("Non fourni")}</span>}
        {value && failed && <span className="px-3 text-center text-sm text-red-600">{tr("Document inaccessible")}</span>}
        {value && !failed && !url && <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />}
        {url && isImagePath(value) && (
          <a href={url} target="_blank" rel="noreferrer" className="block h-full w-full">
            <img src={url} alt={title} className="h-full w-full object-cover" />
          </a>
        )}
        {url && !isImagePath(value) && (
          <a href={url} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 text-sm text-primary-600">
            <DocumentIcon className="h-10 w-10" /> {tr("Ouvrir")}
          </a>
        )}
      </div>
      <figcaption className="border-t border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 dark:border-gray-700 dark:text-gray-300">
        {title}
      </figcaption>
    </figure>
  );
};

export default DocumentLink;

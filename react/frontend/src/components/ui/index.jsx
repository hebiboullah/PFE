import React from 'react';
import { tr } from '../../i18n/tr';

const TONES = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300',
  info: 'bg-primary-50 text-primary-700 ring-primary-600/20 dark:bg-primary-500/10 dark:text-primary-300',
  neutral: 'bg-gray-100 text-gray-600 ring-gray-500/20 dark:bg-gray-700 dark:text-gray-300',
};

export const Badge = ({ tone = 'neutral', children }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone] || TONES.neutral}`}>
    {typeof children === 'string' ? tr(children) : children}
  </span>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const Card = ({ title, actions, children, className = '', padded = true }) => (
  <section className={`rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 ${className}`}>
    {(title || actions) && (
      <header className="flex items-center justify-between border-b border-gray-100 px-5 py-3 dark:border-gray-700">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{typeof title === 'string' ? tr(title) : title}</h2>
        {actions}
      </header>
    )}
    <div className={padded ? 'p-5' : ''}>{children}</div>
  </section>
);

export const StatCard = ({ label, value, hint, icon: Icon, accent = 'primary' }) => {
  const accents = {
    primary: 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300',
    accent: 'bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-300',
    success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
    danger: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300',
  };
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
          {hint && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
        </div>
        {Icon && (
          <span className={`rounded-lg p-2 ${accents[accent] || accents.primary}`}>
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
    </div>
  );
};

export const Spinner = ({ label = 'Chargement…' }) => (
  <div className="flex h-64 flex-col items-center justify-center gap-3 text-sm text-gray-500">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />
    {tr(label)}
  </div>
);

export const EmptyState = ({ title = 'Aucun résultat', text }) => (
  <div className="py-16 text-center">
    <p className="text-sm font-semibold text-gray-900 dark:text-white">{tr(title)}</p>
    {text && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{tr(text)}</p>}
  </div>
);

export const ErrorState = ({ error, onRetry }) => (
  <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
    <p className="font-semibold">{tr("Impossible de charger les données.")}</p>
    <p className="mt-1">{error?.message || String(error)}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="btn-secondary mt-3">
        {tr("Réessayer")}
      </button>
    )}
  </div>
);

export const Th = ({ children, className = '' }) => (
  <th className={`px-4 py-3 text-start text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 ${className}`}>
    {typeof children === 'string' ? tr(children) : children}
  </th>
);

export const Td = ({ children, className = '' }) => (
  <td className={`whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300 ${className}`}>{children}</td>
);

export const Table = ({ head, children }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
      <thead className="bg-gray-50 dark:bg-gray-900/40">
        <tr>{head}</tr>
      </thead>
      <tbody className="divide-y divide-gray-100 dark:divide-gray-700">{children}</tbody>
    </table>
  </div>
);

export const Select = ({ label, value, onChange, options }) => (
  <label className="block">
    <span className="form-label">{tr(label)}</span>
    <select className="form-input" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {tr(l)}
        </option>
      ))}
    </select>
  </label>
);

export const SearchInput = ({ value, onChange, placeholder = 'Rechercher…' }) => (
  <label className="block">
    <span className="form-label">{tr("Recherche")}</span>
    <input type="search" className="form-input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  </label>
);

/** Petite fenêtre modale accessible (Échap / clic extérieur pour fermer). */
export const Modal = ({ open, title, onClose, children, footer }) => {
  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl dark:bg-gray-800"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="border-b border-gray-100 px-5 py-4 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
        </header>
        <div className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-gray-100 px-5 py-3 dark:border-gray-700">{footer}</footer>}
      </div>
    </div>
  );
};

/**
 * Hook de chargement générique : { data, loading, error, reload }.
 * reload({ silent: true }) recharge sans afficher l'écran de chargement
 * (utilisé par le temps réel).
 */
export const useAsync = (fn, deps = []) => {
  const [state, setState] = React.useState({ data: null, loading: true, error: null });
  const run = React.useCallback(async (opts) => {
    const silent = Boolean(opts && opts.silent);
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fn();
      setState({ data, loading: false, error: null });
    } catch (error) {
      if (silent) return; // on garde les données affichées
      setState({ data: null, loading: false, error });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  React.useEffect(() => {
    run();
  }, [run]);
  return { ...state, reload: run };
};

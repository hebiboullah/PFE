import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BanknotesIcon, CheckIcon, ExclamationTriangleIcon, WifiIcon, WrenchScrewdriverIcon, XMarkIcon,
} from '@heroicons/react/24/outline';
import { formatDate } from '../../utils/format';
import { tr } from '../../i18n/tr';

const ICONS = {
  demande: [WifiIcon, 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300'],
  paiement: [BanknotesIcon, 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'],
  incident: [ExclamationTriangleIcon, 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300'],
  service: [WrenchScrewdriverIcon, 'bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-300'],
};

const NotificationsPanel = ({ isOpen, togglePanel, notifications, markAsRead, markAllAsRead }) => {
  const navigate = useNavigate();

  const open = (n) => {
    markAsRead(n.id);
    togglePanel();
    if (n.link) navigate(n.link);
  };

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-30 bg-gray-900/20" onClick={togglePanel} aria-hidden="true" />}
      <aside
        aria-label={tr("Notifications")}
        className={`fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col bg-white shadow-xl transition-transform duration-300 ease-in-out dark:bg-gray-800 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between border-b border-gray-200 px-4 py-4 dark:border-gray-700">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">{tr("Notifications")}</h2>
            <p className="text-xs text-gray-500">{tr("14 derniers jours")}</p>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={markAllAsRead} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700" title={tr("Tout marquer comme lu")} aria-label={tr("Tout marquer comme lu")}>
              <CheckIcon className="h-5 w-5" />
            </button>
            <button type="button" onClick={togglePanel} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700" aria-label={tr("Fermer")}>
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="p-8 text-center text-sm text-gray-500">{tr("Rien de nouveau.")}</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {notifications.map((n) => {
                const [Icon, cls] = ICONS[n.type] || ICONS.demande;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => open(n)}
                      className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 ${n.read ? 'opacity-60' : ''}`}
                    >
                      <span className={`mt-0.5 h-fit rounded-lg p-2 ${cls}`}><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-gray-900 dark:text-white">{n.title}</span>
                          {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-accent-500" />}
                        </span>
                        <span className="block truncate text-sm text-gray-600 dark:text-gray-400">{n.message}</span>
                        <span className="block text-xs text-gray-400">{formatDate(n.date, true)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
};

export default NotificationsPanel;

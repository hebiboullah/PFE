import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import {
  ArrowsRightLeftIcon,
  BanknotesIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  DocumentChartBarIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  MapPinIcon,
  UsersIcon,
  WifiIcon,
  WrenchScrewdriverIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const STAFF = ['staff', 'admin'];
const ADMIN = ['admin'];

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = user?.role;

  const sections = [
    {
      title: null,
      items: [{ name: t('sidebar.dashboard', 'Tableau de bord'), path: '/', icon: HomeIcon, end: true }],
    },
    {
      title: t('sidebar.sectionOperations', 'Opérations'),
      roles: STAFF,
      items: [
        { name: t('sidebar.demandes', 'Abonnements'), path: '/demandes', icon: WifiIcon },
        { name: t('sidebar.services', 'Services supplémentaires'), path: '/services', icon: WrenchScrewdriverIcon },
        { name: t('sidebar.speedChanges', 'Changements de débit'), path: '/speed-changes', icon: ArrowsRightLeftIcon },
        { name: t('sidebar.incidents', 'Dérangements'), path: '/incidents', icon: ExclamationTriangleIcon },
      ],
    },
    {
      title: t('sidebar.sectionFinance', 'Finance'),
      roles: STAFF,
      items: [
        { name: t('sidebar.paiements', 'Paiements'), path: '/paiements', icon: BanknotesIcon },
        { name: t('sidebar.factures', 'Factures'), path: '/factures', icon: DocumentTextIcon },
        { name: t('sidebar.rapports', 'Rapports'), path: '/rapports', icon: DocumentChartBarIcon },
      ],
    },
    {
      title: t('sidebar.sectionAdmin', 'Administration'),
      roles: ADMIN,
      items: [
        { name: t('sidebar.users', 'Utilisateurs'), path: '/utilisateurs', icon: UsersIcon },
        { name: t('sidebar.coverage', 'Couverture'), path: '/admin/coverage', icon: MapPinIcon },
      ],
    },
    {
      title: null,
      items: [{ name: t('sidebar.parametres', 'Paramètres'), path: '/parametres', icon: Cog6ToothIcon }],
    },
  ].filter((s) => !s.roles || s.roles.includes(role));

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-20 bg-gray-900/40 md:hidden" onClick={toggleSidebar} aria-hidden="true" />}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-primary-900 text-primary-100 transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-white/10 px-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white">
              <img src={`${process.env.PUBLIC_URL}/moov.png`} alt="" className="h-7 w-7 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-white">Moov Mauritel</p>
              <p className="text-xs text-accent-300">FTTH · Backoffice</p>
            </div>
          </div>
          <button type="button" onClick={toggleSidebar} className="rounded p-1 text-primary-200 hover:bg-white/10 md:hidden" aria-label="Fermer le menu">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {sections.map((section, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={i}>
              {section.title && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-primary-300/80">{section.title}</p>
              )}
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.end}
                      onClick={() => window.innerWidth < 768 && isOpen && toggleSidebar()}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive ? 'bg-white/10 text-white shadow-[inset_3px_0_0_theme(colors.accent.500)]' : 'text-primary-100 hover:bg-white/5 hover:text-white'
                        }`
                      }
                    >
                      <item.icon className="h-5 w-5 shrink-0 opacity-80 group-hover:opacity-100" />
                      <span>{item.name}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-2 border-t border-white/10 px-5 py-3 text-xs text-primary-300">
          <ChartBarIcon className="h-4 w-4" />
          <span>© {new Date().getFullYear()} Moov Mauritel</span>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

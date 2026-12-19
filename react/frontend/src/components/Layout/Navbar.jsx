import React, { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, Transition } from '@headlessui/react';
import {
  Bars3Icon, BellIcon, ChevronDownIcon, MoonIcon, SunIcon,
} from '@heroicons/react/24/outline';
import { ROLE_LABELS } from '../../utils/format';
import { tr } from '../../i18n/tr';

const menuItemClass = (active) =>
  `block w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 ${active ? 'bg-gray-100 dark:bg-gray-700' : ''}`;

const Navbar = ({
  toggleSidebar, toggleTheme, theme, changeLanguage, toggleNotifications, unreadCount, showNotifications = true, user, logout,
}) => {
  const { t, i18n } = useTranslation();
  const initials = (user?.email || '?').slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-gray-700 dark:bg-gray-800/90">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={toggleSidebar}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 md:hidden"
          aria-label={tr("Ouvrir le menu")}
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
        <div className="hidden md:block" />

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
            aria-label={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
          >
            {theme === 'dark' ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
          </button>

          <Menu as="div" className="relative">
            <Menu.Button className="flex items-center rounded-lg px-2 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
              <span className="uppercase">{(i18n.language || 'fr').slice(0, 2)}</span>
              <ChevronDownIcon className="ml-1 h-4 w-4" />
            </Menu.Button>
            <Transition as={Fragment} enter="transition ease-out duration-100" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="transition ease-in duration-75" leaveFrom="opacity-100" leaveTo="opacity-0">
              <Menu.Items className="absolute right-0 z-20 mt-2 w-40 origin-top-right rounded-lg bg-white py-1 shadow-lg ring-1 ring-black/5 focus:outline-none dark:bg-gray-800">
                {[['fr', 'Français'], ['ar', 'العربية']].map(([code, label]) => (
                  <Menu.Item key={code}>
                    {({ active }) => (
                      <button type="button" onClick={() => changeLanguage(code)} className={`${menuItemClass(active)} ${i18n.language === code ? 'font-semibold' : ''}`}>
                        {label}
                      </button>
                    )}
                  </Menu.Item>
                ))}
              </Menu.Items>
            </Transition>
          </Menu>

          {showNotifications && (
            <button
              type="button"
              onClick={toggleNotifications}
              className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
              aria-label={`Notifications${unreadCount ? ` (${unreadCount} non lues)` : ''}`}
            >
              <BellIcon className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          <Menu as="div" className="relative ml-1">
            <Menu.Button className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-gray-100 dark:hover:bg-gray-700">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">{initials}</span>
              <span className="hidden text-left leading-tight md:block">
                <span className="block max-w-[12rem] truncate text-sm font-medium text-gray-800 dark:text-gray-100">{user?.email || 'Utilisateur'}</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">{tr(ROLE_LABELS[user?.role] || '')}</span>
              </span>
              <ChevronDownIcon className="h-4 w-4 text-gray-400" />
            </Menu.Button>
            <Transition as={Fragment} enter="transition ease-out duration-100" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="transition ease-in duration-75" leaveFrom="opacity-100" leaveTo="opacity-0">
              <Menu.Items className="absolute right-0 z-20 mt-2 w-48 origin-top-right rounded-lg bg-white py-1 shadow-lg ring-1 ring-black/5 focus:outline-none dark:bg-gray-800">
                <Menu.Item>
                  {({ active }) => (
                    <Link to="/parametres" className={menuItemClass(active)}>
                      {t('sidebar.parametres', 'Paramètres')}
                    </Link>
                  )}
                </Menu.Item>
                <Menu.Item>
                  {({ active }) => (
                    <button type="button" onClick={logout} className={`${menuItemClass(active)} text-red-600 dark:text-red-400`}>
                      {t('auth.logout', 'Déconnexion')}
                    </button>
                  )}
                </Menu.Item>
              </Menu.Items>
            </Transition>
          </Menu>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

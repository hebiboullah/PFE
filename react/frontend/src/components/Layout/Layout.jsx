import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import NotificationsPanel from './NotificationsPanel';
import { fetchNotifications, getReadIds, saveReadIds } from '../../services/notificationService';
import { LIVE_TABLES, startRealtime, stopRealtime, useLiveReload } from '../../services/realtimeService';

const REFRESH_MS = 5 * 60_000; // filet de sécurité : le temps réel fait le reste

const Layout = ({ children, toggleTheme, theme, changeLanguage }) => {
  const { user, logout } = useAuth();
  const isStaff = user?.role === 'staff' || user?.role === 'admin';

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState(() => getReadIds(user?.id));

  const load = useCallback(async () => {
    if (!isStaff) return;
    try {
      setItems(await fetchNotifications());
    } catch {
      // Les notifications ne doivent jamais bloquer l'interface.
    }
  }, [isStaff]);

  useEffect(() => {
    setReadIds(getReadIds(user?.id));
  }, [user?.id]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  // Temps réel : notifications et listes mises à jour dès qu'un client agit.
  useEffect(() => {
    if (!isStaff) return undefined;
    startRealtime();
    return stopRealtime;
  }, [isStaff]);
  useLiveReload(LIVE_TABLES, load);

  const updateRead = (next) => {
    setReadIds(next);
    saveReadIds(user?.id, next);
  };

  const notifications = items.map((n) => ({ ...n, read: readIds.has(n.id) }));
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((v) => !v)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar
          toggleSidebar={() => setIsSidebarOpen((v) => !v)}
          toggleTheme={toggleTheme}
          theme={theme}
          changeLanguage={changeLanguage}
          toggleNotifications={() => setIsNotificationOpen((v) => !v)}
          unreadCount={unreadCount}
          showNotifications={isStaff}
          user={user}
          logout={logout}
        />

        <NotificationsPanel
          isOpen={isNotificationOpen}
          togglePanel={() => setIsNotificationOpen((v) => !v)}
          notifications={notifications}
          markAsRead={(id) => updateRead(new Set([...readIds, id]))}
          markAllAsRead={() => updateRead(new Set([...readIds, ...items.map((n) => n.id)]))}
        />

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default Layout;

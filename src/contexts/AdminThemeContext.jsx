import React, { createContext, useContext, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const THEME_STORAGE_KEY = 'readynest-admin-theme';
const AdminThemeContext = createContext(null);

export function AdminThemeProvider({ children }) {
  const { pathname } = useLocation();
  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const isAdminDashboard = /^\/admin-dashboard(?:\/|$)/i.test(pathname);

  useLayoutEffect(() => {
    if (!isAdminDashboard || !isDark) return;
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');
    root.classList.add('dark', 'admin-dark');
    return () => {
      root.classList.remove('admin-dark');
      if (!wasDark) root.classList.remove('dark');
    };
  }, [isAdminDashboard, isDark]);

  const toggleTheme = () => {
    const nextIsDark = !isDark;
    setIsDark(nextIsDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextIsDark ? 'dark' : 'light');
    } catch {
      // The current tab can still switch themes when storage is unavailable.
    }
  };

  return <AdminThemeContext.Provider value={{ isDark, toggleTheme }}>{children}</AdminThemeContext.Provider>;
}

export function useAdminTheme() {
  return useContext(AdminThemeContext);
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AdminAuthContext = createContext(null);
const ADMIN_TOKEN_KEY = 'fs_admin_token';

export function AdminAuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    api
      .adminMe(token)
      .then((res) => setAdmin(res.admin))
      .catch(() => {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        setToken('');
        setAdmin(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const loginAdmin = useCallback((newToken, adminProfile) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, newToken);
    setToken(newToken);
    setAdmin(adminProfile);
  }, []);

  const logoutAdmin = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken('');
    setAdmin(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        token,
        admin,
        loading,
        isAdminAuthenticated: Boolean(admin),
        loginAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}

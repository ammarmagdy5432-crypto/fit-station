import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);
const TOKEN_KEY = 'fs_customer_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [subState, setSubState] = useState({
    activeSubscription: null,
    daysRemaining: 0,
    subscriptions: [],
    paymentRequests: [],
    creditTransactions: [],
    notifications: [],
  });
  const [loading, setLoading] = useState(Boolean(token));

  const refreshCustomer = useCallback(async (activeToken = token) => {
    if (!activeToken) {
      setUser(null);
      setSubState({
        activeSubscription: null,
        daysRemaining: 0,
        subscriptions: [],
        paymentRequests: [],
        creditTransactions: [],
        notifications: [],
      });
      setLoading(false);
      return;
    }
    try {
      const [meRes, subRes] = await Promise.all([
        api.getMe(activeToken),
        api.getMySubscriptions(activeToken),
      ]);
      setUser(meRes.user);
      setSubState(subRes);
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshCustomer();
  }, [refreshCustomer]);

  // Keep notifications & credits fresh when returning to the tab or every 30s
  useEffect(() => {
    if (!token) return;
    const onFocus = () => refreshCustomer(token);
    window.addEventListener('focus', onFocus);
    const interval = setInterval(() => refreshCustomer(token), 30000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
    };
  }, [token, refreshCustomer]);

  const markAllNotificationsRead = useCallback(async () => {
    if (!token) return;
    // Instant optimistic clear
    setSubState((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((n) => ({ ...n, isRead: true })),
    }));
    try {
      await api.markNotificationsRead(token);
    } catch {
      // ignore
    }
  }, [token]);

  const unreadNotificationsCount = (subState.notifications || []).filter((n) => !n.isRead).length;

  const loginWithToken = useCallback((newToken, newUser) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setLoading(false);
    // Subscriptions & profile details sync automatically in background via useEffect(refreshCustomer)
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setSubState({
      activeSubscription: null,
      daysRemaining: 0,
      subscriptions: [],
      paymentRequests: [],
      creditTransactions: [],
      notifications: [],
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(user),
        ...subState,
        unreadNotificationsCount,
        markAllNotificationsRead,
        loginWithToken,
        logout,
        refreshCustomer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

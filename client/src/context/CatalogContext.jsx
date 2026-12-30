import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const CatalogContext = createContext(null);
const CACHE_KEY = 'fs_catalog_cache_v16';

function readInitialCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.products) && Array.isArray(parsed?.categories)) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function CatalogProvider({ children }) {
  const cached = readInitialCache();
  const [categories, setCategories] = useState(cached?.categories || []);
  const [products, setProducts] = useState(cached?.products || []);
  const [pricingList, setPricingList] = useState(cached?.pricing || []);
  const [plans, setPlans] = useState(cached?.plans || []);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState('');

  const refreshCatalog = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      setCategories(data.categories || []);
      setProducts(data.products || []);
      setPricingList(data.pricing || []);
      setPlans(data.plans || []);
      setError('');
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
      } catch {
        // ignore quota errors
      }
    } catch (err) {
      if (!cached) setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  return (
    <CatalogContext.Provider
      value={{
        categories,
        products,
        pricingList,
        plans,
        loading,
        error,
        refreshCatalog,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within CatalogProvider');
  return ctx;
}

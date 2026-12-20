const store = new Map();
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes (refreshed for standalone air-fried fries items)

export async function getOrSetCache(key, fetcher, ttlMs = DEFAULT_TTL_MS) {
  const entry = store.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.value;
  }
  const value = await fetcher();
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

export function invalidateCatalogCache() {
  store.clear();
}

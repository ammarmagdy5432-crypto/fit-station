const DEFAULT_PROD_API = 'https://fit-station-api.vercel.app/api';
const rawApiBase = (
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? DEFAULT_PROD_API : '/api')
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE =
  rawApiBase === '/api' || rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`;

export const STOREFRONT_ORIGIN = (
  import.meta.env.VITE_STOREFRONT_URL || 'https://fit-station-iota.vercel.app'
).replace(/\/+$/, '');

export function resolveMealImage(url) {
  if (!url) return `${STOREFRONT_ORIGIN}/assets/fit-station-meals-final/grilled-chicken-breast.jpg`;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  if (url.startsWith('/uploads/')) return `${API_BASE.replace(/\/api$/, '')}${url}`;
  return `${STOREFRONT_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

async function request(path, { method = 'GET', body, token, isFormData = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isFormData && body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error('تعذر الاتصال بالسيرفر، حاول مرة أخرى.');
    err.status = 0;
    throw err;
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      (typeof data === 'object' && (data.error || data.message)) ||
      `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Catalog
  getCategories: () => request('/catalog/categories'),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalog/products${qs ? `?${qs}` : ''}`);
  },
  getCustomizationPricing: () => request('/catalog/customization-pricing'),

  // Admin Auth
  adminLogin: (body) => request('/admin/auth/login', { method: 'POST', body }),
  adminMe: (token) => request('/admin/auth/me', { token }),

  // Admin Console
  adminOverview: (token) => request('/admin/overview', { token }),
  adminPayments: (token, status = 'ALL') => request(`/admin/payments?status=${status}`, { token }),
  adminConfirmPayment: (token, id) => request(`/admin/payments/${id}/confirm`, { method: 'POST', token }),
  adminRejectPayment: (token, id, reason) =>
    request(`/admin/payments/${id}/reject`, { method: 'POST', token, body: { reason } }),
  adminCustomers: (token, search = '') =>
    request(`/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`, { token }),
  adminCustomerDetail: (token, id) => request(`/admin/customers/${id}`, { token }),
  adminSubscriptions: (token) => request('/admin/subscriptions', { token }),
  adminAdjustCredits: (token, body) =>
    request('/admin/subscriptions/adjust-credits', { method: 'POST', token, body }),
  adminExtendSub: (token, id, body) =>
    request(`/admin/subscriptions/${id}/extend`, { method: 'POST', token, body }),
  adminOrders: (token, status = 'ALL') => request(`/admin/orders?status=${status}`, { token }),
  adminUpdateOrderStatus: (token, id, status) =>
    request(`/admin/orders/${id}/status`, { method: 'PATCH', token, body: { status } }),
  adminCreateProduct: (token, body) => request('/admin/products', { method: 'POST', token, body }),
  adminUpdateProduct: (token, id, body) => request(`/admin/products/${id}`, { method: 'PATCH', token, body }),
  adminDeleteProduct: (token, id) => request(`/admin/products/${id}`, { method: 'DELETE', token }),
  adminUploadProductImage: (token, formData) =>
    request('/admin/products/upload-image', { method: 'POST', token, body: formData, isFormData: true }),
  adminUpdateCustomizationPricing: (token, id, pricePer100g) =>
    request(`/admin/customization-pricing/${id}`, { method: 'PATCH', token, body: { pricePer100g } }),
  adminPlans: (token) => request('/admin/plans', { token }),
  adminCreatePlan: (token, body) => request('/admin/plans', { method: 'POST', token, body }),
  adminUpdatePlan: (token, id, body) => request(`/admin/plans/${id}`, { method: 'PATCH', token, body }),
  adminDeletePlan: (token, id) => request(`/admin/plans/${id}`, { method: 'DELETE', token }),
  adminAuditLogs: (token) => request('/admin/audit-logs', { token }),

  fetchProtectedImageBlob: async (token, filePath) => {
    if (filePath.startsWith('data:')) return filePath;
    const url = filePath.startsWith('http')
      ? filePath
      : `${API_BASE.replace(/\/api$/, '')}${filePath}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('Unable to load payment proof');
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },
};

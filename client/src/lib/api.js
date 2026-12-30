const rawApiBase = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE =
  rawApiBase === '/api' || rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`;

export const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '201147179049';
export const INSTAPAY_NUMBER = import.meta.env.VITE_INSTAPAY_NUMBER || '01020865939';
export const INSTAPAY_NAME =
  import.meta.env.VITE_INSTAPAY_NAME || 'MAHMOUD H****** M****** S****';
export const INSTAGRAM_URL =
  import.meta.env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/fit_station_healthy_meal/?hl=en';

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
    const err = new Error('تعذر الاتصال بالخادم، يُرجى التأكد من تشغيله والمحاولة مرة أخرى.');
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
    err.errorCode = typeof data === 'object' ? data.errorCode : undefined;
    err.details = data?.details;
    throw err;
  }
  return data;
}

export const api = {
  // Catalog
  getBootstrap: () => request('/catalog/bootstrap'),
  getCategories: () => request('/catalog/categories'),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalog/products${qs ? `?${qs}` : ''}`);
  },
  getProduct: (idOrSlug) => request(`/catalog/products/${idOrSlug}`),
  getCustomizationPricing: () => request('/catalog/customization-pricing'),
  getPlans: () => request('/subscriptions/plans'),

  // Customer Auth
  signup: (body) => request('/auth/signup', { method: 'POST', body }),
  signin: (body) => request('/auth/signin', { method: 'POST', body }),
  googleConfig: () => request('/auth/google-config'),
  googleAuth: (body) => request('/auth/google', { method: 'POST', body }),
  getMe: (token) => request('/auth/me', { token }),
  updateProfile: (token, body) => request('/auth/profile', { method: 'PATCH', token, body }),
  forgotPassword: (body) => request('/auth/forgot-password', { method: 'POST', body }),
  resetPassword: (body) => request('/auth/reset-password', { method: 'POST', body }),

  // Customer Orders & Subscriptions
  createOrder: (body, token) => request('/orders', { method: 'POST', body, token }),
  getMyOrders: (token) => request('/orders/my', { token }),
  trackOrder: (orderNumber) => request(`/orders/track/${orderNumber}`),
  getMySubscriptions: (token) => request('/subscriptions/my', { token }),
  submitInstaPay: (token, formData) =>
    request('/subscriptions/instapay-request', { method: 'POST', body: formData, token, isFormData: true }),
  markNotificationsRead: (token) =>
    request('/subscriptions/notifications/read-all', { method: 'PATCH', token }),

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

  // Fetch protected payment screenshot as blob URL
  fetchProtectedImageBlob: async (token, filePath) => {
    const url = filePath.startsWith('http')
      ? filePath
      : `${API_BASE.replace(/\/api$/, '')}${filePath}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('Unable to load payment proof');
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },
};

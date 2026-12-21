const API_BASE_URL = (process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const TOKEN_KEY = 'taxora_access_token';

export const tokenStorage = {
  get: () => {
    try { return window.localStorage.getItem(TOKEN_KEY); } catch (_) { return null; }
  },
  set: token => {
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch (_) { /* Storage may be unavailable in private browser contexts. */ }
  },
  clear: () => {
    try { window.localStorage.removeItem(TOKEN_KEY); } catch (_) { /* Ignore unavailable storage. */ }
  }
};

async function request(path, options = {}) {
  const token = tokenStorage.get();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = { ...(isFormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include'
    });
  } catch (_) {
    throw new Error(`Cannot reach TAXORA API at ${API_BASE_URL}. Make sure the backend is running.`);
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : await response.text().catch(() => '');

  if (!response.ok) {
    const message = typeof payload === 'string'
      ? payload
      : payload.message || payload.error || `API request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    if (response.status === 401) {
      tokenStorage.clear();
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('taxora:unauthorized'));
    }
    throw error;
  }

  if (response.status === 204) return null;
  return payload;
}

const query = (params = {}) => {
  const search = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  return search ? `?${search}` : '';
};

export const api = {
  get: path => request(path),
  post: (path, body) => request(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: path => request(path, { method: 'DELETE' }),
  download: async path => {
    const token = tokenStorage.get();
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include'
    });
    if (!response.ok) throw new Error('Download failed');
    return response.blob();
  }
};

export const endpoints = {
  dashboard: () => api.get('/dashboard'),
  income: params => api.get(`/income${query(params)}`),
  createIncome: payload => api.post('/income', payload),
  withholding: params => api.get(`/withholding${query(params)}`),
  createWithholding: payload => api.post('/withholding', payload),
  expenses: params => api.get(`/expenses${query(params)}`),
  createExpense: payload => api.post('/expenses', payload),
  taxEstimate: payload => api.post('/tax/calculate-demo', payload),
  documents: () => api.get('/documents'),
  uploadDocument: file => { const body = new FormData(); body.append('file', file); return api.post('/documents/upload', body); },
  reports: () => api.get('/reports/summary'),
  notifications: () => api.get('/notifications'),
  profile: () => api.get('/auth/me'),
  updateProfile: payload => api.put('/profile', payload),
  login: payload => api.post('/auth/login', payload),
  signup: payload => api.post('/auth/register', payload),
  verifyEmail: token => api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`),
  logout: () => api.post('/auth/logout', {}),
  adminOverview: () => api.get('/admin/overview'),
  adminUsers: () => api.get('/admin/users'),
  adminTaxRules: () => api.get('/admin/tax-rules')
};

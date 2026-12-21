import { api } from './apiClient';
const qs = filters => { const value = new URLSearchParams(filters).toString(); return value ? `?${value}` : ''; };
export const incomeService = {
  list: filters => api.get(`/income${qs(filters || {})}`),
  get: id => api.get(`/income/${encodeURIComponent(id)}`),
  create: payload => api.post('/income', payload),
  update: (id, payload) => api.put(`/income/${encodeURIComponent(id)}`, payload),
  remove: id => api.delete(`/income/${encodeURIComponent(id)}`),
};

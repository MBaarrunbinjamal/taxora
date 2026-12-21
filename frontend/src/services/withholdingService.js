import { api } from './apiClient';
const qs = filters => { const value = new URLSearchParams(filters).toString(); return value ? `?${value}` : ''; };
export const withholdingService = {
  list: filters => api.get(`/withholding${qs(filters || {})}`),
  create: payload => api.post('/withholding', payload),
  update: (id, payload) => api.put(`/withholding/${encodeURIComponent(id)}`, payload),
  remove: id => api.delete(`/withholding/${encodeURIComponent(id)}`),
};

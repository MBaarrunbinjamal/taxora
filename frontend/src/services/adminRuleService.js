import { api } from './apiClient';
export const adminRuleService = {
  list: () => api.get('/admin/tax-rules'),
  get: id => api.get(`/admin/tax-rules/${encodeURIComponent(id)}`),
  createDraft: payload => api.post('/admin/tax-rules', payload),
  updateDraft: (id, payload) => api.put(`/admin/tax-rules/${encodeURIComponent(id)}`, payload),
  submitForReview: id => api.post(`/admin/tax-rules/${encodeURIComponent(id)}/submit-review`, {}),
  approve: (id, payload = {}) => api.patch(`/admin/tax-rules/${encodeURIComponent(id)}/review`, { ...payload, decision: 'approved' }),
  publish: id => api.post(`/admin/tax-rules/${encodeURIComponent(id)}/publish`, {}),
};

import { api } from '../lib/api.js';

const toQs = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '';
};

export const financesApi = {
  getSummary: (params) => api.get(`/finances/summary${toQs(params)}`),
  listExpenses: (params) => api.get(`/finances/expenses${toQs(params)}`),
  createExpense: (payload) => api.post('/finances/expenses', payload),
  updateExpense: (id, payload) => api.patch(`/finances/expenses/${id}`, payload),
  deleteExpense: (id) => api.delete(`/finances/expenses/${id}`),
  listRevenues: (params) => api.get(`/finances/revenues${toQs(params)}`),
  createRevenue: (payload) => api.post('/finances/revenues', payload),
  deleteRevenue: (id) => api.delete(`/finances/revenues/${id}`),
  syncDeals: () => api.post('/finances/revenues/sync-deals'),
};

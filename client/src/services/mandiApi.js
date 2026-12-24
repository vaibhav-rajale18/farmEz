import { api } from '../lib/api.js';

const toQs = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '';
};

export const mandiApi = {
  getCrops: () => api.get('/mandi/crops', { skipAuth: true }),
  getPrices: (params) => api.get(`/mandi/prices${toQs(params)}`, { skipAuth: true }),
  getTrends: (params) => api.get(`/mandi/trends${toQs(params)}`, { skipAuth: true }),
  compareMarkets: (cropName) =>
    api.get(`/mandi/compare${toQs({ cropName })}`, { skipAuth: true }),
};

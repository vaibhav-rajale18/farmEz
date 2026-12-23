import { api } from '../lib/api.js';

const toQueryString = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
};

export const offersApi = {
  createOffer: (payload) => api.post('/offers', payload),
  listOffers: (params) => api.get(`/offers${toQueryString(params)}`),
  respond: (id, payload) => api.patch(`/offers/${id}/respond`, payload),
  listDeals: () => api.get('/deals'),
  getDealById: (id) => api.get(`/deals/${id}`),
};

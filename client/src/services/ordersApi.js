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

export const ordersApi = {
  createOrder: (payload) => api.post('/orders', payload),
  listOrders: (params) => api.get(`/orders${toQueryString(params)}`),
  getOrderById: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, payload) => api.patch(`/orders/${id}/status`, payload),
};

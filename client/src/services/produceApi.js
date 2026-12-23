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

export const produceApi = {
  listProduce: (params) => {
    const isMine = params?.mine === true || params?.mine === 'true';
    return api.get(`/produce${toQueryString(params)}`, { skipAuth: !isMine });
  },
  getProduceById: (id) => api.get(`/produce/${id}`, { skipAuth: true }),
  createProduce: (payload) => api.post('/produce', payload),
  updateProduce: (id, payload) => api.patch(`/produce/${id}`, payload),
  deleteProduce: (id) => api.delete(`/produce/${id}`),
};

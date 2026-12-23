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

export const productsApi = {
  getCategories: () => api.get('/categories', { skipAuth: true }),
  getProducts: (params) =>
    api.get(`/products${toQueryString(params)}`, { skipAuth: true }),
  getProductBySlug: (slug) =>
    api.get(`/products/${encodeURIComponent(slug)}`, { skipAuth: true }),
  getReviews: (productId, params) =>
    api.get(`/products/${productId}/reviews${toQueryString(params)}`, {
      skipAuth: true,
    }),
  submitReview: (productId, payload) =>
    api.post(`/products/${productId}/reviews`, payload),
};

import { api } from '../lib/api.js';

export const aiApi = {
  getStatus: () => api.get('/ai/status'),
  listSessions: () => api.get('/ai/sessions'),
  createSession: (payload = {}) => api.post('/ai/sessions', payload),
  getSession: (id, page = 1, limit = 100) =>
    api.get(`/ai/sessions/${id}?page=${page}&limit=${limit}`),
  updateSession: (id, payload) => api.patch(`/ai/sessions/${id}`, payload),
  deleteSession: (id) => api.delete(`/ai/sessions/${id}`),
  sendMessage: (id, payload) => api.post(`/ai/sessions/${id}/messages`, payload),
  setFeedback: (messageId, feedback) =>
    api.patch(`/ai/messages/${messageId}/feedback`, { feedback }),
};

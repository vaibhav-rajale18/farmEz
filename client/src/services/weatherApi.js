import { api } from '../lib/api.js';

export const weatherApi = {
  getWeather: (district) =>
    api.get(`/weather?district=${encodeURIComponent(district || 'Nashik')}`, {
      skipAuth: true,
    }),
};

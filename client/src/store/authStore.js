import { create } from 'zustand';
import { api, configureApiAuth } from '../lib/api.js';

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isBootstrapping: true,
  isAuthenticated: false,

  setSession: ({ user, accessToken }) => {
    set({
      user,
      accessToken,
      isAuthenticated: Boolean(user && accessToken),
      isBootstrapping: false,
    });
  },

  clearSession: () => {
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isBootstrapping: false,
    });
  },

  refreshSession: async () => {
    try {
      const response = await api.post('/auth/refresh', undefined, { skipAuth: true });
      const { user, accessToken } = response.data;
      set({
        user,
        accessToken,
        isAuthenticated: true,
        isBootstrapping: false,
      });
      return accessToken;
    } catch {
      get().clearSession();
      return null;
    }
  },

  bootstrap: async () => {
    if (!get().isBootstrapping) return;
    await get().refreshSession();
  },

  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials, { skipAuth: true });
    const { user, accessToken } = response.data;
    get().setSession({ user, accessToken });
    return user;
  },

  register: async (payload) => {
    const response = await api.post('/auth/register', payload, { skipAuth: true });
    const { user, accessToken } = response.data;
    get().setSession({ user, accessToken });
    return user;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout', undefined, { skipAuth: true });
    } catch {
      // Clear local auth state even if network logout fails.
    } finally {
      get().clearSession();
    }
  },

  updateProfile: async (payload) => {
    const response = await api.patch('/users/me', payload);
    const { user } = response.data;
    set({ user });
    return user;
  },
}));

configureApiAuth({
  getToken: () => useAuthStore.getState().accessToken,
  onRefresh: () => useAuthStore.getState().refreshSession(),
  onLogout: () => useAuthStore.getState().clearSession(),
});

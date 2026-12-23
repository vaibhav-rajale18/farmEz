import { create } from 'zustand';
import { cartApi } from '../services/cartApi.js';

const EMPTY_CART = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  deliveryFee: 0,
  total: 0,
  freeDeliveryThreshold: 999,
  hasStockIssues: false,
};

export const useCartStore = create((set) => ({
  cart: EMPTY_CART,
  isOpen: false,
  isLoading: false,
  mutatingId: null,
  error: '',

  openDrawer: () => set({ isOpen: true, error: '' }),
  closeDrawer: () => set({ isOpen: false }),
  resetLocal: () => set({ cart: EMPTY_CART, isOpen: false, error: '' }),

  fetchCart: async () => {
    set({ isLoading: true, error: '' });
    try {
      const res = await cartApi.getCart();
      set({ cart: res.data.cart });
    } catch (err) {
      set({ error: err.message || 'Unable to load cart' });
    } finally {
      set({ isLoading: false });
    }
  },

  addItem: async (productId, quantity = 1, openOnSuccess = true) => {
    set({ mutatingId: productId, error: '' });
    try {
      const res = await cartApi.addItem(productId, quantity);
      set({ cart: res.data.cart, isOpen: openOnSuccess });
      return { ok: true };
    } catch (err) {
      set({ error: err.message || 'Unable to add item' });
      return { ok: false, message: err.message };
    } finally {
      set({ mutatingId: null });
    }
  },

  updateItem: async (productId, quantity) => {
    set({ mutatingId: productId, error: '' });
    try {
      const res = await cartApi.updateItem(productId, quantity);
      set({ cart: res.data.cart });
      return { ok: true };
    } catch (err) {
      set({ error: err.message || 'Unable to update quantity' });
      return { ok: false, message: err.message };
    } finally {
      set({ mutatingId: null });
    }
  },

  removeItem: async (productId) => {
    set({ mutatingId: productId, error: '' });
    try {
      const res = await cartApi.removeItem(productId);
      set({ cart: res.data.cart });
    } catch (err) {
      set({ error: err.message || 'Unable to remove item' });
    } finally {
      set({ mutatingId: null });
    }
  },

  clearCart: async () => {
    set({ isLoading: true, error: '' });
    try {
      const res = await cartApi.clearCart();
      set({ cart: res.data.cart });
    } catch (err) {
      set({ error: err.message || 'Unable to clear cart' });
    } finally {
      set({ isLoading: false });
    }
  },
}));

import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { formatINR } from '../../lib/format.js';
import { useCartStore } from '../../store/cartStore.js';
import { Button, EmptyState, SkeletonRow } from '../ui/index.js';
import { CategoryVisual } from './CategoryVisual.jsx';

export function CartDrawer() {
  const {
    cart,
    isOpen,
    isLoading,
    mutatingId,
    error,
    closeDrawer,
    updateItem,
    removeItem,
    clearCart,
  } = useCartStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeDrawer]);

  if (!isOpen) return null;

  const remainingForFree = Math.max(0, (cart.freeDeliveryThreshold || 999) - cart.subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-sm"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-elevated animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-50 text-forest-800">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">Your Cart</h2>
              <p className="text-xs text-stone-500">
                {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free delivery nudge */}
        {cart.items.length > 0 ? (
          <div className="border-b border-forest-100 bg-forest-50/80 px-5 py-2.5 text-xs font-medium text-forest-900">
            {remainingForFree === 0
              ? 'You unlocked FREE delivery on this order!'
              : `Add ${formatINR(remainingForFree)} more for FREE delivery.`}
          </div>
        ) : null}

        {error ? (
          <div className="mx-5 mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {isLoading ? (
            <>
              <SkeletonRow />
              <SkeletonRow />
            </>
          ) : cart.items.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="Your cart is empty"
              description="Browse seeds, fertilizers, micronutrients, and farm tools to add items."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    closeDrawer();
                    navigate('/marketplace');
                  }}
                >
                  Browse Marketplace
                </Button>
              }
            />
          ) : (
            cart.items.map((entry) => {
              const p = entry.product;
              const busy = mutatingId === p.id;
              return (
                <div
                  key={p.id}
                  className="flex gap-3 rounded-xl border border-stone-200 bg-white p-3"
                >
                  <CategoryVisual slug={p.category?.slug} size="sm" className="shrink-0" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/marketplace/${p.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-2 text-sm font-semibold text-stone-900 hover:text-forest-800"
                      >
                        {p.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(p.id)}
                        disabled={busy}
                        aria-label={`Remove ${p.title}`}
                        className="text-stone-400 hover:text-red-600 p-1 disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="text-xs text-stone-500 mt-0.5">
                      {formatINR(p.price)} / {p.unit}
                    </p>

                    {!entry.inStock ? (
                      <p className="text-xs font-semibold text-red-600 mt-1">
                        Only {p.stock} left in stock
                      </p>
                    ) : null}

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50">
                        <button
                          type="button"
                          disabled={busy || entry.quantity <= 1}
                          onClick={() => updateItem(p.id, entry.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-stone-600 hover:text-stone-900 disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[28px] text-center text-xs font-bold text-stone-900">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={busy || entry.quantity >= p.stock}
                          onClick={() => updateItem(p.id, entry.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-stone-600 hover:text-stone-900 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-stone-900">
                        {formatINR(entry.lineSubtotal)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.items.length > 0 ? (
          <div className="border-t border-stone-200 bg-stone-50 px-5 py-4 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-semibold text-stone-900">{formatINR(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Delivery</span>
                <span className="font-semibold text-stone-900">
                  {cart.deliveryFee === 0 ? 'FREE' : formatINR(cart.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-extrabold text-stone-900">
                <span>Total</span>
                <span>{formatINR(cart.total)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={clearCart}>
                Clear
              </Button>
              <Button
                fullWidth
                rightIcon={ArrowRight}
                disabled={cart.hasStockIssues}
                onClick={() => {
                  closeDrawer();
                  navigate('/checkout');
                }}
              >
                Proceed to Checkout
              </Button>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  SkeletonCard,
} from '../components/ui/index.js';
import {
  ORDER_STATUS_META,
  formatDateTime,
  formatINR,
} from '../lib/format.js';
import { ordersApi } from '../services/ordersApi.js';
import { useAuthStore } from '../store/authStore.js';

export function OrdersPage() {
  const role = useAuthStore((s) => s.user?.role);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    ordersApi
      .listOrders({ page: 1, limit: 25 })
      .then((res) => {
        if (active) setOrders(res.data.orders || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
          {role === 'admin' ? 'All Platform Orders' : 'My Orders'}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Track agri-input shipments, invoices, and delivery timelines.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="Once you place an order from the Agri-Inputs Store, it will appear here."
          action={
            <Link to="/marketplace">
              <Button>Shop Agri-Inputs</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.placed;
            return (
              <Card key={order.id} hover className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-stone-900">
                        {order.orderNumber}
                      </span>
                      <Badge variant={meta.variant} dot>
                        {meta.label}
                      </Badge>
                      <Badge variant={order.paymentStatus === 'paid' ? 'success' : 'neutral'}>
                        {order.paymentMethod.toUpperCase()} · {order.paymentStatus}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-500">
                      Placed {formatDateTime(order.createdAt)} · {order.items.length}{' '}
                      {order.items.length === 1 ? 'item' : 'items'}
                      {role === 'admin' && order.user ? ` · ${order.user.name}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-stone-500">Total</p>
                      <p className="text-lg font-extrabold text-stone-900">
                        {formatINR(order.total)}
                      </p>
                    </div>
                    <Link to={`/orders/${order.id}`}>
                      <Button variant="secondary" size="sm" rightIcon={ArrowRight}>
                        Invoice
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

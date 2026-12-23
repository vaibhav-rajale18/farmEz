import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Printer,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Select,
  SkeletonCard,
} from '../components/ui/index.js';
import {
  ORDER_STATUS_META,
  formatDateTime,
  formatINR,
} from '../lib/format.js';
import { ordersApi } from '../services/ordersApi.js';
import { useAuthStore } from '../store/authStore.js';

const ADMIN_STATUS_OPTIONS = [
  { value: 'placed', label: 'Placed' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    ordersApi
      .getOrderById(id)
      .then((res) => {
        if (!active) return;
        setOrder(res.data.order);
        setNextStatus(res.data.order.orderStatus);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load order.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusUpdate = async () => {
    setUpdatingStatus(true);
    setError('');
    try {
      const res = await ordersApi.updateStatus(order.id, {
        status: nextStatus,
        note: `Updated by admin to ${nextStatus}`,
      });
      setOrder((prev) => ({
        ...prev,
        orderStatus: res.data.order.orderStatus,
        paymentStatus: res.data.order.paymentStatus,
        statusHistory: res.data.order.statusHistory,
      }));
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (error && !order) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Order not found"
        description={error}
        action={
          <Link to="/orders">
            <Button variant="secondary" leftIcon={ArrowLeft}>
              Back to Orders
            </Button>
          </Link>
        }
      />
    );
  }

  const meta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.placed;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>
        <Button
          variant="outline"
          size="sm"
          leftIcon={Printer}
          onClick={() => window.print()}
        >
          Print Invoice
        </Button>
      </div>

      {location.state?.justPlaced ? (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-900">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold text-sm">Order confirmed!</p>
            <p className="text-xs text-emerald-800">
              Your order {order.orderNumber} has been placed and inventory reserved.
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-stone-100 pb-4">
            <div>
              <CardTitle className="font-mono">{order.orderNumber}</CardTitle>
              <p className="text-xs text-stone-500 mt-1">
                Placed on {formatDateTime(order.createdAt)}
              </p>
            </div>
            <div className="flex gap-2">
              <Badge variant={meta.variant} dot>
                {meta.label}
              </Badge>
              <Badge variant={order.paymentStatus === 'paid' ? 'success' : 'neutral'}>
                {order.paymentMethod.toUpperCase()} · {order.paymentStatus}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-left text-xs font-bold uppercase text-stone-500">
                    <th className="py-2 pr-3">Item</th>
                    <th className="py-2 px-3 text-right">Price</th>
                    <th className="py-2 px-3 text-center">Qty</th>
                    <th className="py-2 pl-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.product}-${idx}`}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-stone-900">{item.title}</p>
                        <p className="text-xs text-stone-500">{item.unit}</p>
                      </td>
                      <td className="py-3 px-3 text-right text-stone-700">
                        {formatINR(item.price)}
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-stone-800">
                        {item.quantity}
                      </td>
                      <td className="py-3 pl-3 text-right font-bold text-stone-900">
                        {formatINR(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-stone-200 pt-4 ml-auto max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-semibold">{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Delivery</span>
                <span className="font-semibold">
                  {order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-extrabold text-stone-900">
                <span>Total</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-forest-700" />
                Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-stone-600 space-y-1">
              <p className="font-bold text-stone-900">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.addressLine}</p>
              <p>
                {order.shippingAddress.district}, {order.shippingAddress.state} —{' '}
                {order.shippingAddress.pincode}
              </p>
              <p className="text-xs pt-1">Phone: {order.shippingAddress.phone}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="space-y-3 border-l-2 border-forest-200 pl-4">
                {(order.statusHistory || []).map((step, i) => {
                  const sMeta = ORDER_STATUS_META[step.status] || ORDER_STATUS_META.placed;
                  return (
                    <li key={i} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-forest-700 ring-4 ring-white" />
                      <div className="flex items-center gap-2">
                        <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                      </div>
                      {step.note ? (
                        <p className="text-xs text-stone-600 mt-1">{step.note}</p>
                      ) : null}
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        {formatDateTime(step.updatedAt)}
                      </p>
                    </li>
                  );
                })}
              </ol>

              {isAdmin && order.orderStatus !== 'cancelled' ? (
                <div className="border-t border-stone-100 pt-4 space-y-2">
                  <Select
                    label="Admin status update"
                    options={ADMIN_STATUS_OPTIONS}
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                  />
                  <Button
                    size="sm"
                    fullWidth
                    loading={updatingStatus}
                    disabled={nextStatus === order.orderStatus}
                    onClick={handleStatusUpdate}
                  >
                    Update status
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

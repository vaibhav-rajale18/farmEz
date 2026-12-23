import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
} from '../components/ui/index.js';
import { INDIAN_STATES } from '../lib/constants.js';
import { formatINR } from '../lib/format.js';
import { extractFieldErrors } from '../schemas/auth.schema.js';
import { checkoutSchema } from '../schemas/sprint2.schema.js';
import { ordersApi } from '../services/ordersApi.js';
import { useAuthStore } from '../store/authStore.js';
import { useCartStore } from '../store/cartStore.js';

export function CheckoutPage() {
  const user = useAuthStore((s) => s.user);
  const cart = useCartStore((s) => s.cart);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    addressLine: '',
    district: '',
    state: 'Maharashtra',
    pincode: '',
    paymentMethod: 'cod',
    upiId: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name || '',
      phone: prev.phone || user.phone || '',
      district: prev.district || user.location?.district || '',
      state: prev.state || user.location?.state || 'Maharashtra',
    }));
  }, [user]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    if (parsed.data.paymentMethod === 'upi' && !parsed.data.upiId?.includes('@')) {
      setFieldErrors({ upiId: 'Enter a valid Mock UPI ID (e.g. farmer@upi)' });
      return;
    }

    setFieldErrors({});
    setPlacing(true);

    try {
      const res = await ordersApi.createOrder({
        shippingAddress: {
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          addressLine: parsed.data.addressLine,
          district: parsed.data.district,
          state: parsed.data.state,
          pincode: parsed.data.pincode,
        },
        paymentMethod: parsed.data.paymentMethod,
        upiId: parsed.data.paymentMethod === 'upi' ? parsed.data.upiId : undefined,
      });

      await fetchCart();
      navigate(`/orders/${res.data.order.id}`, {
        replace: true,
        state: { justPlaced: true },
      });
    } catch (err) {
      setServerError(err.message || 'Unable to place order. Please try again.');
      await fetchCart();
    } finally {
      setPlacing(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Nothing to check out"
        description="Add agri-inputs to your cart before proceeding to checkout."
        action={
          <Link to="/marketplace">
            <Button>Browse Agri-Inputs Store</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Confirm delivery address and payment method. Stock is reserved atomically on confirmation.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Shipping Address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full name"
                  value={form.fullName}
                  onChange={handleChange('fullName')}
                  error={fieldErrors.fullName}
                  required
                />
                <Input
                  label="Phone number"
                  value={form.phone}
                  onChange={handleChange('phone')}
                  error={fieldErrors.phone}
                  required
                />
              </div>

              <Input
                label="Village / Street / Landmark"
                placeholder="Near APMC Yard, Gat No. 142"
                value={form.addressLine}
                onChange={handleChange('addressLine')}
                error={fieldErrors.addressLine}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="District"
                  value={form.district}
                  onChange={handleChange('district')}
                  error={fieldErrors.district}
                  required
                />
                <Select
                  label="State"
                  options={INDIAN_STATES}
                  value={form.state}
                  onChange={handleChange('state')}
                  error={fieldErrors.state}
                  required
                />
                <Input
                  label="Pincode"
                  placeholder="422001"
                  maxLength={6}
                  value={form.pincode}
                  onChange={handleChange('pincode')}
                  error={fieldErrors.pincode}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <label
                className={[
                  'flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-colors',
                  form.paymentMethod === 'cod'
                    ? 'border-forest-700 bg-forest-50/50'
                    : 'border-stone-200 hover:bg-stone-50',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={form.paymentMethod === 'cod'}
                  onChange={handleChange('paymentMethod')}
                  className="mt-1 accent-forest-800"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-stone-900 text-sm">
                    <Banknote className="h-4 w-4 text-forest-700" />
                    Cash on Delivery (COD)
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Pay in cash or UPI upon delivery at your farm gate.
                  </p>
                </div>
              </label>

              <label
                className={[
                  'flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-colors',
                  form.paymentMethod === 'upi'
                    ? 'border-forest-700 bg-forest-50/50'
                    : 'border-stone-200 hover:bg-stone-50',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="upi"
                  checked={form.paymentMethod === 'upi'}
                  onChange={handleChange('paymentMethod')}
                  className="mt-1 accent-forest-800"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-stone-900 text-sm">
                    <CreditCard className="h-4 w-4 text-harvest-600" />
                    Mock UPI (Instant Demo Payment)
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Marks payment immediately as paid without charging a real bank account.
                  </p>
                  {form.paymentMethod === 'upi' ? (
                    <div className="mt-3 max-w-xs">
                      <Input
                        placeholder="ramesh@farmezupi"
                        value={form.upiId}
                        onChange={handleChange('upiId')}
                        error={fieldErrors.upiId}
                      />
                    </div>
                  ) : null}
                </div>
              </label>
            </CardContent>
          </Card>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Order Summary ({cart.itemCount} items)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto pr-1">
                {cart.items.map((entry) => (
                  <div key={entry.product.id} className="py-2.5 flex justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-800 truncate">
                        {entry.product.title}
                      </p>
                      <p className="text-xs text-stone-500">
                        {entry.quantity} × {formatINR(entry.product.price)}
                      </p>
                    </div>
                    <span className="font-bold text-stone-900 shrink-0">
                      {formatINR(entry.lineSubtotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-stone-200 pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-stone-900">
                    {formatINR(cart.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Delivery fee</span>
                  <span className="font-semibold text-stone-900">
                    {cart.deliveryFee === 0 ? 'FREE' : formatINR(cart.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-stone-200 pt-2.5 text-lg font-extrabold text-stone-900">
                  <span>Total Payable</span>
                  <span>{formatINR(cart.total)}</span>
                </div>
              </div>

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={placing}
                disabled={cart.hasStockIssues}
                leftIcon={CheckCircle2}
              >
                Place Order · {formatINR(cart.total)}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-xs text-stone-500">
                <ShieldCheck className="h-3.5 w-3.5 text-forest-700" />
                Atomic inventory reservation protected
              </p>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}

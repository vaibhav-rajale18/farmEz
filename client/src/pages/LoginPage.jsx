import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Button, Input } from '../components/ui/index.js';
import { extractFieldErrors, loginSchema } from '../schemas/auth.schema.js';
import { useAuthStore } from '../store/authStore.js';

const DEMO_ACCOUNTS = [
  { label: 'Farmer', email: 'farmer@farmez.demo', password: 'Farmer@1234' },
  { label: 'Buyer', email: 'buyer@farmez.demo', password: 'Buyer@1234' },
  { label: 'Admin', email: 'admin@farmez.demo', password: 'Admin@1234' },
];

export function LoginPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);
  const login = useAuthStore((s) => s.login);

  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = location.state?.from?.pathname;
  const redirectTo =
    typeof rawFrom === 'string' && rawFrom.startsWith('/') && !rawFrom.startsWith('//')
      ? rawFrom
      : '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await login(parsed.data);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setServerError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setFieldErrors({});
    setServerError('');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your FarmEZ workspace."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        ) : null}

        <Input
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          leftIcon={Mail}
          value={form.email}
          onChange={handleChange('email')}
          error={fieldErrors.email}
          required
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          leftIcon={Lock}
          value={form.password}
          onChange={handleChange('password')}
          error={fieldErrors.password}
          required
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="rounded-md p-1 text-stone-400 hover:text-stone-700"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={submitting}
          className="mt-2"
        >
          Sign in
        </Button>

        {import.meta.env.DEV ? (
          <div className="pt-4 border-t border-stone-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2.5">
              Quick fill seeded demo accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.label}
                  type="button"
                  onClick={() => fillDemo(account)}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-forest-300 hover:bg-forest-50 hover:text-forest-800"
                >
                  {account.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="pt-2 text-center text-sm text-stone-600">
          New to FarmEZ?{' '}
          <Link
            to="/register"
            className="font-semibold text-forest-800 hover:text-forest-900 underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

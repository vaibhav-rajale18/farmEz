import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sprout,
  User,
} from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Button, Input, Select } from '../components/ui/index.js';
import {
  INDIAN_STATES,
  LANGUAGE_OPTIONS,
  ROLE_OPTIONS,
} from '../lib/constants.js';
import { extractFieldErrors, registerSchema } from '../schemas/auth.schema.js';
import { useAuthStore } from '../store/authStore.js';

export function RegisterPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'farmer',
    district: '',
    state: 'Maharashtra',
    landSizeAcres: '0',
    preferredLanguage: 'en',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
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

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const { name, email, phone, password, role, district, state, landSizeAcres, preferredLanguage } =
        parsed.data;

      await register({
        name,
        email,
        phone,
        password,
        role,
        location: { district, state },
        landSizeAcres: role === 'farmer' ? landSizeAcres : 0,
        preferredLanguage,
      });

      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(error.message || 'Could not create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join FarmEZ as a farmer or buyer in under a minute."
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

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1">
          {ROLE_OPTIONS.map((opt) => {
            const active = form.role === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, role: opt.value }))}
                className={[
                  'rounded-lg py-2 text-sm font-semibold transition-all',
                  active
                    ? 'bg-white text-forest-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900',
                ].join(' ')}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="e.g. Ramesh Patil"
          leftIcon={User}
          value={form.name}
          onChange={handleChange('name')}
          error={fieldErrors.name}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            label="Phone number"
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="9876543210"
            leftIcon={Phone}
            value={form.phone}
            onChange={handleChange('phone')}
            error={fieldErrors.phone}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="District"
            name="district"
            placeholder="e.g. Nashik"
            leftIcon={MapPin}
            value={form.district}
            onChange={handleChange('district')}
            error={fieldErrors.district}
            required
          />

          <Select
            label="State"
            name="state"
            options={INDIAN_STATES}
            value={form.state}
            onChange={handleChange('state')}
            error={fieldErrors.state}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Preferred language"
            name="preferredLanguage"
            options={LANGUAGE_OPTIONS}
            value={form.preferredLanguage}
            onChange={handleChange('preferredLanguage')}
            error={fieldErrors.preferredLanguage}
            required
          />

          {form.role === 'farmer' ? (
            <Input
              label="Land size (acres)"
              type="number"
              name="landSizeAcres"
              min="0"
              step="0.1"
              placeholder="e.g. 5.5"
              leftIcon={Sprout}
              value={form.landSizeAcres}
              onChange={handleChange('landSizeAcres')}
              error={fieldErrors.landSizeAcres}
            />
          ) : (
            <div className="hidden sm:flex items-end pb-2.5 text-xs text-stone-500">
              Buyer accounts do not require landholding details.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            placeholder="Min 8 chars, letter + digit"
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

          <Input
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Repeat password"
            leftIcon={Lock}
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            error={fieldErrors.confirmPassword}
            required
          />
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={submitting}
          className="mt-2"
        >
          Create account
        </Button>

        <p className="pt-2 text-center text-sm text-stone-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-forest-800 hover:text-forest-900 underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

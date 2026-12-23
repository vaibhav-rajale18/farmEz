import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Save,
  Sprout,
  User,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../components/ui/index.js';
import {
  INDIAN_STATES,
  LANGUAGE_OPTIONS,
  ROLE_META,
} from '../lib/constants.js';
import {
  extractFieldErrors,
  updateProfileSchema,
} from '../schemas/auth.schema.js';
import { useAuthStore } from '../store/authStore.js';

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    district: '',
    state: 'Maharashtra',
    landSizeAcres: '0',
    preferredLanguage: 'en',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      phone: user.phone || '',
      district: user.location?.district || '',
      state: user.location?.state || 'Maharashtra',
      landSizeAcres: String(user.landSizeAcres ?? 0),
      preferredLanguage: user.preferredLanguage || 'en',
    });
  }, [user]);

  const roleInfo = ROLE_META[user?.role] || ROLE_META.farmer;

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setServerError('');
    setSuccessMessage('');
  };

  const handleReset = () => {
    if (!user) return;
    setForm({
      name: user.name || '',
      phone: user.phone || '',
      district: user.location?.district || '',
      state: user.location?.state || 'Maharashtra',
      landSizeAcres: String(user.landSizeAcres ?? 0),
      preferredLanguage: user.preferredLanguage || 'en',
    });
    setFieldErrors({});
    setServerError('');
    setSuccessMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setSuccessMessage('');

    const parsed = updateProfileSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSaving(true);

    try {
      await updateProfile({
        name: parsed.data.name,
        phone: parsed.data.phone,
        location: {
          district: parsed.data.district,
          state: parsed.data.state,
        },
        landSizeAcres: parsed.data.landSizeAcres,
        preferredLanguage: parsed.data.preferredLanguage,
      });
      setSuccessMessage('Your profile changes have been saved.');
    } catch (error) {
      setServerError(error.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
          Account Profile
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Keep your location, farm size, and language preference up to date.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} noValidate>
          <CardHeader className="border-b border-stone-100 pb-5">
            <div>
              <CardTitle>{user?.name}</CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                <Mail className="h-3.5 w-3.5 text-stone-400" />
                <span>{user?.email}</span>
              </CardDescription>
            </div>
            <Badge variant={roleInfo.badgeVariant} dot>
              {roleInfo.label}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            {serverError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{serverError}</span>
              </div>
            ) : null}

            {successMessage ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{successMessage}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full name"
                name="name"
                leftIcon={User}
                value={form.name}
                onChange={handleChange('name')}
                error={fieldErrors.name}
                required
              />

              <Input
                label="Phone number"
                name="phone"
                type="tel"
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
                hint="Controls default language across future AI & advisory modules."
                required
              />

              <Input
                label="Land size (acres)"
                name="landSizeAcres"
                type="number"
                min="0"
                step="0.1"
                leftIcon={Sprout}
                value={form.landSizeAcres}
                onChange={handleChange('landSizeAcres')}
                error={fieldErrors.landSizeAcres}
                hint={
                  user?.role === 'farmer'
                    ? 'Total cultivable land registered on FarmEZ.'
                    : 'Leave 0 if not managing farmland.'
                }
              />
            </div>
          </CardContent>

          <CardFooter>
            <Button variant="outline" onClick={handleReset} disabled={saving}>
              Reset
            </Button>
            <Button type="submit" loading={saving} leftIcon={Save}>
              Save changes
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

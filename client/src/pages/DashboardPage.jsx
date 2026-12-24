import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Globe2,
  MapPin,
  Shield,
  ShoppingBasket,
  Sprout,
  UserCircle2,
} from 'lucide-react';
import { WeatherWidget } from '../components/dashboard/WeatherWidget.jsx';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '../components/ui/index.js';
import { api } from '../lib/api.js';
import { LANGUAGE_LABEL, ROLE_META } from '../lib/constants.js';
import { useAuthStore } from '../store/authStore.js';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);

  const roleInfo = ROLE_META[user?.role] || ROLE_META.farmer;

  useEffect(() => {
    let active = true;
    api
      .get('/health', { skipAuth: true })
      .then((res) => {
        if (active) setHealth(res.data);
      })
      .catch(() => {
        if (active) setHealth({ status: 'unreachable', database: 'unknown' });
      })
      .finally(() => {
        if (active) setHealthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const isHealthy = health?.status === 'ok';

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-forest-900 p-6 sm:p-8 text-white shadow-soft">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-harvest-500/20 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning" dot>
                {roleInfo.label} Workspace
              </Badge>
              <span className="text-xs font-medium text-forest-200">
                Foundation v1.0
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Hello, {user?.name}
            </h1>
            <p className="text-sm text-forest-100/85 leading-relaxed">
              {roleInfo.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/profile">
              <Button variant="accent" rightIcon={ArrowRight}>
                Manage Profile
              </Button>
            </Link>
            {user?.role === 'admin' ? (
              <Link to="/admin">
                <Button
                  variant="outline"
                  className="bg-forest-800/70 text-white border-forest-700 hover:bg-forest-800"
                  leftIcon={Shield}
                >
                  Admin Console
                </Button>
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* Key Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card hover>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Location
              </p>
              <p className="mt-1.5 text-lg font-bold text-stone-900">
                {user?.location?.district}
              </p>
              <p className="text-xs text-stone-500">{user?.location?.state}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
              <MapPin className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Landholding
              </p>
              <p className="mt-1.5 text-lg font-bold text-stone-900">
                {user?.landSizeAcres ?? 0} acres
              </p>
              <p className="text-xs text-stone-500">
                {user?.role === 'farmer' ? 'Registered area' : 'Not applicable'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-harvest-50 text-harvest-700">
              <Sprout className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Language
              </p>
              <p className="mt-1.5 text-lg font-bold text-stone-900">
                {LANGUAGE_LABEL[user?.preferredLanguage] || 'English'}
              </p>
              <p className="text-xs text-stone-500 uppercase">
                Code: {user?.preferredLanguage || 'en'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
              <Globe2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                API Health
              </p>
              {healthLoading ? (
                <Skeleton className="mt-2 h-6 w-24" />
              ) : (
                <>
                  <div className="mt-1.5">
                    <Badge variant={isHealthy ? 'success' : 'danger'} dot>
                      {isHealthy ? 'Operational' : 'Degraded'}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-stone-500 capitalize">
                    DB: {health?.database || 'unknown'}
                  </p>
                </>
              )}
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Activity className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Navigation + Foundation Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Ready for Next Modules</CardTitle>
              <CardDescription>
                Your authentication, RBAC, and profile layer are wired end to end.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              to="/profile"
              className="group rounded-xl border border-stone-200 p-4 transition-all hover:border-forest-300 hover:bg-forest-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-forest-800">
                  <UserCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900 group-hover:text-forest-900">
                    Profile & Preferences
                  </p>
                  <p className="text-xs text-stone-500">
                    Update location, acreage, and language
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/marketplace"
              className="group rounded-xl border border-stone-200 p-4 transition-all hover:border-forest-300 hover:bg-forest-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-forest-800">
                  <ShoppingBasket className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900 group-hover:text-forest-900">
                    Agri-Inputs Store
                  </p>
                  <p className="text-xs text-stone-500">
                    Seeds, fertilizers, micronutrients & tools
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/exchange"
              className="group rounded-xl border border-stone-200 p-4 transition-all hover:border-harvest-300 hover:bg-harvest-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-harvest-100 text-harvest-800">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900 group-hover:text-harvest-800">
                    Direct Harvest Exchange
                  </p>
                  <p className="text-xs text-stone-500">
                    Browse crops or negotiate direct offers
                  </p>
                </div>
              </div>
            </Link>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <WeatherWidget district={user?.location?.district || 'Nashik'} />

          <Card>
            <CardHeader>
              <div>
                <CardTitle>System Check</CardTitle>
                <CardDescription>Live response from GET /api/health</CardDescription>
              </div>
            </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {healthLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-stone-500">Service</span>
                  <span className="font-semibold text-stone-800">
                    {health?.service || 'farmez-api'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-stone-500">Environment</span>
                  <span className="font-semibold capitalize text-stone-800">
                    {health?.environment || 'unknown'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-stone-500">AI Endpoint</span>
                  <Badge variant={health?.aiServiceConfigured ? 'success' : 'neutral'}>
                    {health?.aiServiceConfigured ? 'Configured' : 'Unset'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-500">Uptime</span>
                  <span className="font-mono text-xs font-semibold text-stone-700">
                    {health?.uptimeSeconds ?? 0}s
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { AlertCircle, ShieldCheck, ShoppingBag, Sprout, Users } from 'lucide-react';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SkeletonCard,
} from '../components/ui/index.js';
import { api } from '../lib/api.js';

export function AdminPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/users/stats')
      .then((res) => {
        if (active) setStats(res.data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load admin stats.');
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Protected by <code className="font-mono text-xs bg-stone-200/70 px-1.5 py-0.5 rounded">requireRole('admin')</code> on both client and server.
          </p>
        </div>
        <Badge variant="info" dot>
          Admin Access Verified
        </Badge>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Total Users
                </p>
                <p className="mt-1 text-3xl font-extrabold text-stone-900">
                  {stats.totalUsers}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                <Users className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Farmers
                </p>
                <p className="mt-1 text-3xl font-extrabold text-forest-800">
                  {stats.byRole?.farmer ?? 0}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                <Sprout className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Buyers
                </p>
                <p className="mt-1 text-3xl font-extrabold text-harvest-700">
                  {stats.byRole?.buyer ?? 0}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-harvest-50 text-harvest-700">
                <ShoppingBag className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Admins
                </p>
                <p className="mt-1 text-3xl font-extrabold text-sky-800">
                  {stats.byRole?.admin ?? 0}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Role-Based Access Control Active</CardTitle>
            <CardDescription>
              Non-admin tokens attempting GET /api/users/stats receive HTTP 403 with code FORBIDDEN.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="text-sm text-stone-600">
          Future moderation queues, KYC verification, and regional crop analytics can be plugged into this route cleanly.
        </CardContent>
      </Card>
    </div>
  );
}

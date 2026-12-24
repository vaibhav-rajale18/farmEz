import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  BarChart3,
  MapPin,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  SkeletonCard,
} from '../components/ui/index.js';
import { formatDate, formatINR } from '../lib/format.js';
import { mandiApi } from '../services/mandiApi.js';

const PERIODS = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
];

export function MandiPage() {
  const [crops, setCrops] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [cropName, setCropName] = useState('Onion');
  const [district, setDistrict] = useState('');
  const [period, setPeriod] = useState('30d');

  const [trends, setTrends] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    mandiApi
      .getCrops()
      .then((res) => {
        const list = res.data.crops || [];
        setCrops(list);
        setDistricts(res.data.districts || []);
        if (list.length > 0 && !list.includes('Onion')) {
          setCropName(list[0]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!cropName) return;
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      mandiApi.getTrends({ cropName, district: district || undefined, period }),
      mandiApi.compareMarkets(cropName),
    ])
      .then(([trendRes, compRes]) => {
        if (!active) return;
        setTrends(trendRes.data);
        setComparison(compRes.data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load mandi analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cropName, district, period]);

  const changePct = trends?.summary?.changePct ?? 0;
  const isUp = changePct >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="primary" dot className="mb-2">
            Market Intelligence
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Mandi Price Analytics
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Track modal price trends, volatility spreads, and highest-paying Maharashtra APMCs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-36">
            <Select
              aria-label="Select crop"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              options={crops.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div className="w-40">
            <Select
              aria-label="Select district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              options={[
                { value: '', label: 'All Districts' },
                ...districts.map((d) => ({ value: d, label: d })),
              ]}
            />
          </div>
          <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={[
                  'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                  period === p.id
                    ? 'bg-forest-800 text-white'
                    : 'text-stone-600 hover:text-stone-900',
                ].join(' ')}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Avg Modal Price
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-stone-900">
                  {formatINR(trends?.summary?.avgModalPrice || 0)}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">per {trends?.unit || 'quintal'}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Highest Market
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-forest-800">
                  {comparison?.highestMarket
                    ? formatINR(comparison.highestMarket.modalPrice)
                    : '—'}
                </p>
                <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1 truncate">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {comparison?.highestMarket?.marketName || 'No data'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  {period.toUpperCase()} Trend
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className={`text-2xl font-extrabold ${isUp ? 'text-emerald-700' : 'text-red-700'}`}
                  >
                    {isUp ? '+' : ''}
                    {changePct}%
                  </span>
                  {isUp ? (
                    <TrendingUp className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-red-600" />
                  )}
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Across {trends?.summary?.dataPoints || 0} points
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Price Spread
                </p>
                <p className="mt-1.5 text-xl font-extrabold text-harvest-700">
                  {formatINR(trends?.summary?.lowestPrice || 0)} –{' '}
                  {formatINR(trends?.summary?.highestPrice || 0)}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">Period Min–Max band</p>
              </CardContent>
            </Card>
          </div>

          {/* Trend Area Chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>
                  {cropName} Modal Price Trend ({period.toUpperCase()})
                </CardTitle>
                <CardDescription>
                  Daily average modal price with min/max market spread ({district || 'All districts'})
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends?.series || []} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="farmezModalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B4332" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1B4332" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D8" />
                  <XAxis
                    dataKey="bucket"
                    tick={{ fontSize: 11, fill: '#78716C' }}
                    tickFormatter={(v) => String(v).slice(5)}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#78716C' }}
                    domain={['auto', 'auto']}
                    width={58}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val, name) => [formatINR(val), name]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E7E2D8',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="maxPrice"
                    name="Max Price"
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    fill="transparent"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="avgModalPrice"
                    name="Avg Modal"
                    stroke="#1B4332"
                    strokeWidth={2.5}
                    fill="url(#farmezModalGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="minPrice"
                    name="Min Price"
                    stroke="#78716C"
                    strokeDasharray="4 4"
                    fill="transparent"
                    strokeWidth={1.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Market Comparison Chart + Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6">
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-forest-700" />
                    District / Market Comparison
                  </CardTitle>
                  <CardDescription>Latest modal price for {cropName}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparison?.markets || []}
                    margin={{ top: 8, right: 12, left: 0, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D8" />
                    <XAxis
                      dataKey="marketName"
                      tick={{ fontSize: 10, fill: '#57534E' }}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#78716C' }}
                      width={58}
                      tickFormatter={(v) => `₹${v}`}
                    />
                    <Tooltip
                      formatter={(val) => [formatINR(val), 'Modal Price']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E7E2D8',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="modalPrice" fill="#2D6A4F" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Latest APMC Rates</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 text-left text-xs font-bold uppercase text-stone-500">
                      <th className="py-2 pr-3">Market</th>
                      <th className="py-2 px-2 text-right">Min</th>
                      <th className="py-2 px-2 text-right">Max</th>
                      <th className="py-2 pl-2 text-right">Modal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {(comparison?.markets || []).map((m, idx) => (
                      <tr key={`${m.marketName}-${m.district}`}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                            {m.marketName}
                            {idx === 0 ? <Badge variant="success">Best</Badge> : null}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {m.district} · {m.variety} · {formatDate(m.priceDate)}
                          </p>
                        </td>
                        <td className="py-2.5 px-2 text-right text-stone-600">
                          {formatINR(m.minPrice)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-stone-600">
                          {formatINR(m.maxPrice)}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-extrabold text-forest-900">
                          {formatINR(m.modalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

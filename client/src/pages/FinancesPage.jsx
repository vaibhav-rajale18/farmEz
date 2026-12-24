import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Plus,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
  SkeletonCard,
} from '../components/ui/index.js';
import { formatDate, formatINR } from '../lib/format.js';
import { financesApi } from '../services/financesApi.js';

const EXPENSE_CATEGORIES = [
  { value: 'seeds', label: 'Seeds' },
  { value: 'fertilizer', label: 'Fertilizer' },
  { value: 'pesticide', label: 'Pesticide' },
  { value: 'labor', label: 'Labor' },
  { value: 'irrigation', label: 'Irrigation' },
  { value: 'machinery', label: 'Machinery' },
  { value: 'transport', label: 'Transport' },
  { value: 'other', label: 'Other' },
];

const PIE_COLORS = [
  '#1B4332',
  '#2D6A4F',
  '#D97706',
  '#F59E0B',
  '#40916C',
  '#78716C',
  '#92400E',
  '#A8A29E',
];

export function FinancesPage() {
  const [season, setSeason] = useState('');
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [revenues, setRevenues] = useState([]);
  const [ledgerTab, setLedgerTab] = useState('expenses');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [syncing, setSyncing] = useState(false);

  const [expModalOpen, setExpModalOpen] = useState(false);
  const [revModalOpen, setRevModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [expForm, setExpForm] = useState({
    season: 'Kharif 2026',
    cropName: 'Onion',
    category: 'fertilizer',
    amount: '',
    date: today,
    notes: '',
  });
  const [revForm, setRevForm] = useState({
    season: 'Kharif 2026',
    cropName: 'Onion',
    quantity: '',
    unit: 'quintal',
    pricePerUnit: '',
    buyerName: '',
    date: today,
  });

  const loadAll = async (selectedSeason = season) => {
    setLoading(true);
    setError('');
    try {
      const params = selectedSeason ? { season: selectedSeason } : {};
      const [sumRes, expRes, revRes] = await Promise.all([
        financesApi.getSummary(params),
        financesApi.listExpenses(params),
        financesApi.listRevenues(params),
      ]);
      setSummary(sumRes.data);
      setExpenses(expRes.data.expenses || []);
      setRevenues(revRes.data.revenues || []);
    } catch (err) {
      setError(err.message || 'Unable to load farm finances.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(season);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season]);

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await financesApi.createExpense({
        ...expForm,
        amount: Number(expForm.amount),
      });
      setExpModalOpen(false);
      setExpForm((p) => ({ ...p, amount: '', notes: '' }));
      setNotice('Expense recorded successfully.');
      await loadAll(season);
    } catch (err) {
      setError(err.message || 'Failed to add expense.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRevenue = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await financesApi.createRevenue({
        ...revForm,
        quantity: Number(revForm.quantity),
        pricePerUnit: Number(revForm.pricePerUnit),
      });
      setRevModalOpen(false);
      setRevForm((p) => ({ ...p, quantity: '', pricePerUnit: '', buyerName: '' }));
      setNotice('Revenue recorded successfully.');
      await loadAll(season);
    } catch (err) {
      setError(err.message || 'Failed to add revenue.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncDeals = async () => {
    setSyncing(true);
    setNotice('');
    setError('');
    try {
      const res = await financesApi.syncDeals();
      const count = res.data.syncedCount || 0;
      setNotice(
        count > 0
          ? `Synced ${count} confirmed Direct Harvest Exchange deal(s) into revenue.`
          : 'All confirmed deals are already synced.'
      );
      await loadAll(season);
    } catch (err) {
      setError(err.message || 'Could not sync deals.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await financesApi.deleteExpense(id);
      await loadAll(season);
    } catch (err) {
      setError(err.message || 'Could not delete expense.');
    }
  };

  const handleDeleteRevenue = async (id) => {
    try {
      await financesApi.deleteRevenue(id);
      await loadAll(season);
    } catch (err) {
      setError(err.message || 'Could not delete revenue.');
    }
  };

  const csvCell = (value) => {
    const str = String(value ?? '');
    // Prefix spreadsheet formula triggers to mitigate CSV formula injection.
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    const rows = [
      ['Type', 'Date', 'Season', 'Crop', 'Category/Buyer', 'Amount (INR)', 'Notes/Source'],
      ...expenses.map((e) => [
        'Expense',
        formatDate(e.date),
        e.season,
        e.cropName,
        e.category,
        -e.amount,
        e.notes || '',
      ]),
      ...revenues.map((r) => [
        'Revenue',
        formatDate(r.date),
        r.season,
        r.cropName,
        r.buyerName || '',
        r.totalAmount,
        r.source,
      ]),
    ];

    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `farmez-pnl-${season || 'all'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const netPositive = (summary?.netProfitLoss ?? 0) >= 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Badge variant="primary" dot className="mb-2">
            Farm Ledger & P&L
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Expense & Profit Dashboard
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Track season costs, crop revenue, net margins, and sync Direct Harvest deals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select
              aria-label="Filter season"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              options={[
                { value: '', label: 'All Seasons' },
                ...(summary?.seasons || []).map((s) => ({ value: s, label: s })),
              ]}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            leftIcon={RefreshCw}
            loading={syncing}
            onClick={handleSyncDeals}
          >
            Sync Deals
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={Download}
            onClick={handleExportCsv}
          >
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={Plus}
            onClick={() => setExpModalOpen(true)}
          >
            Add Expense
          </Button>
          <Button size="sm" leftIcon={Plus} onClick={() => setRevModalOpen(true)}>
            Add Revenue
          </Button>
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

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
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Total Revenue
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-forest-800">
                  {formatINR(summary?.totalRevenue || 0)}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">{revenues.length} sale entries</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Total Expenses
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-harvest-700">
                  {formatINR(summary?.totalExpenses || 0)}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">{expenses.length} cost entries</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Net Profit / Loss
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className={`text-2xl font-extrabold ${netPositive ? 'text-emerald-700' : 'text-red-700'}`}
                  >
                    {formatINR(summary?.netProfitLoss || 0)}
                  </span>
                  {netPositive ? (
                    <TrendingUp className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-red-600" />
                  )}
                </div>
                <p className="text-xs text-stone-500 mt-0.5">Revenue − Expenses</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Profit Margin
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-stone-900">
                  {summary?.profitMarginPct ?? 0}%
                </p>
                <p className="text-xs text-stone-500 mt-0.5">Net return on sales</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7">
              <CardHeader>
                <div>
                  <CardTitle>Monthly Income vs. Expense</CardTitle>
                  <CardDescription>Cashflow comparison across recorded months</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary?.monthlyCashflow || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D8" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#78716C' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#78716C' }}
                      width={60}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val) => formatINR(val)}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E7E2D8',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="revenue" name="Revenue" fill="#1B4332" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#D97706" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <div>
                  <CardTitle>Expense Breakdown</CardTitle>
                  <CardDescription>Share by cost category</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary?.categoryBreakdown || []}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {(summary?.categoryBreakdown || []).map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Legend wrapperStyle={{ fontSize: '11px', textTransform: 'capitalize' }} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Crop-wise P&L Table */}
          <Card>
            <CardHeader>
              <CardTitle>Crop-Wise Profit & Loss</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-left text-xs font-bold uppercase text-stone-500">
                    <th className="py-2 pr-3">Crop</th>
                    <th className="py-2 px-3 text-right">Revenue</th>
                    <th className="py-2 px-3 text-right">Expenses</th>
                    <th className="py-2 px-3 text-right">Net P&L</th>
                    <th className="py-2 pl-3 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {(summary?.cropWisePnL || []).map((row) => (
                    <tr key={row.cropName}>
                      <td className="py-2.5 pr-3 font-bold text-stone-900">{row.cropName}</td>
                      <td className="py-2.5 px-3 text-right text-forest-800 font-semibold">
                        {formatINR(row.revenue)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-harvest-700 font-semibold">
                        {formatINR(row.expenses)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-extrabold ${row.net >= 0 ? 'text-emerald-700' : 'text-red-700'}`}
                      >
                        {formatINR(row.net)}
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <Badge variant={row.net >= 0 ? 'success' : 'danger'}>
                          {row.marginPct}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Ledger Tabs */}
          <Card>
            <CardHeader className="border-b border-stone-100 pb-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLedgerTab('expenses')}
                  className={[
                    'rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors',
                    ledgerTab === 'expenses'
                      ? 'bg-forest-800 text-white'
                      : 'text-stone-600 hover:bg-stone-100',
                  ].join(' ')}
                >
                  Expenses ({expenses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerTab('revenues')}
                  className={[
                    'rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors',
                    ledgerTab === 'revenues'
                      ? 'bg-forest-800 text-white'
                      : 'text-stone-600 hover:bg-stone-100',
                  ].join(' ')}
                >
                  Revenues ({revenues.length})
                </button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {ledgerTab === 'expenses' ? (
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-stone-100">
                    {expenses.map((exp) => (
                      <tr key={exp.id}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-stone-900">
                            {exp.cropName} ·{' '}
                            <span className="capitalize text-stone-600">{exp.category}</span>
                          </p>
                          <p className="text-xs text-stone-500">
                            {formatDate(exp.date)} · {exp.season}
                            {exp.notes ? ` · ${exp.notes}` : ''}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-harvest-700 whitespace-nowrap">
                          -{formatINR(exp.amount)}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id)}
                            aria-label="Delete expense"
                            className="p-1.5 text-stone-400 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-stone-100">
                    {revenues.map((rev) => (
                      <tr key={rev.id}>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-stone-900">{rev.cropName}</p>
                            <Badge variant={rev.source === 'deal' ? 'info' : 'neutral'}>
                              {rev.source}
                            </Badge>
                          </div>
                          <p className="text-xs text-stone-500">
                            {formatDate(rev.date)} · {rev.quantity} {rev.unit} ×{' '}
                            {formatINR(rev.pricePerUnit)}
                            {rev.buyerName ? ` · ${rev.buyerName}` : ''}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                          +{formatINR(rev.totalAmount)}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRevenue(rev.id)}
                            aria-label="Delete revenue"
                            className="p-1.5 text-stone-400 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Add Expense Modal */}
      <Modal
        open={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title="Add Farm Expense"
      >
        <form onSubmit={handleCreateExpense} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Crop name"
              required
              value={expForm.cropName}
              onChange={(e) => setExpForm((p) => ({ ...p, cropName: e.target.value }))}
            />
            <Select
              label="Category"
              options={EXPENSE_CATEGORIES}
              value={expForm.category}
              onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Amount (₹)"
              type="number"
              min="1"
              required
              value={expForm.amount}
              onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))}
            />
            <Input
              label="Date"
              type="date"
              required
              value={expForm.date}
              onChange={(e) => setExpForm((p) => ({ ...p, date: e.target.value }))}
            />
          </div>
          <Input
            label="Season"
            value={expForm.season}
            onChange={(e) => setExpForm((p) => ({ ...p, season: e.target.value }))}
          />
          <Input
            label="Notes (optional)"
            placeholder="e.g. Basal DAP application"
            value={expForm.notes}
            onChange={(e) => setExpForm((p) => ({ ...p, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setExpModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Expense
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Revenue Modal */}
      <Modal
        open={revModalOpen}
        onClose={() => setRevModalOpen(false)}
        title="Add Farm Revenue"
      >
        <form onSubmit={handleCreateRevenue} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Crop name"
              required
              value={revForm.cropName}
              onChange={(e) => setRevForm((p) => ({ ...p, cropName: e.target.value }))}
            />
            <Input
              label="Season"
              value={revForm.season}
              onChange={(e) => setRevForm((p) => ({ ...p, season: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Quantity"
              type="number"
              min="0.1"
              step="0.1"
              required
              value={revForm.quantity}
              onChange={(e) => setRevForm((p) => ({ ...p, quantity: e.target.value }))}
            />
            <Input
              label="Unit"
              value={revForm.unit}
              onChange={(e) => setRevForm((p) => ({ ...p, unit: e.target.value }))}
            />
            <Input
              label="Price / unit (₹)"
              type="number"
              min="1"
              required
              value={revForm.pricePerUnit}
              onChange={(e) => setRevForm((p) => ({ ...p, pricePerUnit: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Buyer name"
              value={revForm.buyerName}
              onChange={(e) => setRevForm((p) => ({ ...p, buyerName: e.target.value }))}
            />
            <Input
              label="Date"
              type="date"
              required
              value={revForm.date}
              onChange={(e) => setRevForm((p) => ({ ...p, date: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRevModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Revenue
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
